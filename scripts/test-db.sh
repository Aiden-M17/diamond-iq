#!/usr/bin/env bash
# Runs the migration and its security tests on a throwaway local PostgreSQL cluster.
# No network, no Supabase project, no effect on any other cluster.
#   scripts/test-db.sh                    run everything
#   scripts/test-db.sh --mutate file.sql  apply extra SQL after the migration (negative control)
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
if [ -z "${PG_BIN:-}" ]; then
  for v in 17 16 15; do [ -x "/usr/lib/postgresql/$v/bin/initdb" ] && PG_BIN="/usr/lib/postgresql/$v/bin" && break; done
fi
[ -x "${PG_BIN:-}/initdb" ] || { echo "PostgreSQL server binaries not found. Set PG_BIN." >&2; exit 2; }
MUTATE=""
if [ "${1:-}" = "--mutate" ]; then MUTATE="$(cat "${2:?--mutate needs a file}")"; fi

# initdb refuses root, so everything on the server side runs as an unprivileged user.
if [ "$(id -u)" = 0 ]; then
  RUN_AS="${PG_TEST_USER:-postgres}"
  as_pg() { runuser -u "$RUN_AS" -- "$@"; }
else
  as_pg() { "$@"; }
fi

WORK="$(as_pg mktemp -d /tmp/diq-db-test.XXXXXX)"
cleanup() {
  as_pg "$PG_BIN/pg_ctl" -D "$WORK/data" -m immediate -w stop >/dev/null 2>&1 || true
  case "$WORK" in /tmp/diq-db-test.*) rm -rf -- "$WORK" ;; esac
}
trap cleanup EXIT INT TERM
cd /tmp

as_pg "$PG_BIN/initdb" -D "$WORK/data" -U supabase_admin -A trust -E UTF8 --locale=C.UTF-8 --no-sync >"$WORK/initdb.log" 2>&1 \
  || { cat "$WORK/initdb.log" >&2; exit 1; }
# Socket only inside the private directory: no TCP port, so no clash with another server.
as_pg "$PG_BIN/pg_ctl" -D "$WORK/data" -l "$WORK/server.log" -w \
  -o "-c listen_addresses='' -c unix_socket_directories='$WORK' -c fsync=off -c deadlock_timeout=200ms -c statement_timeout=20s" start >/dev/null \
  || { cat "$WORK/server.log" >&2; exit 1; }

sql() { local u="$1"; shift; as_pg "$PG_BIN/psql" -X -q -v ON_ERROR_STOP=1 -h "$WORK" -U "$u" -d diq "$@"; }
admin() { sql supabase_admin "$@"; }
value() { admin -At -c "$1"; }
check() { # condition-sql label
  admin -o /dev/null -c "select t.ok(($1), \$l\$$2\$l\$)"
}
wait_for() { # sql returning t, up to 5 seconds
  for _ in $(seq 100); do [ "$(value "$1")" = t ] && return 0; sleep 0.05; done; return 1
}
# One real client connection: log in as authenticator, switch role, set claims, like PostgREST.
client() { # app-name user-id sql
  local app="$1" uid="$2"; shift 2
  { echo "set application_name = '$app'; set role authenticated;"
    echo "select set_config('request.jwt.claims', '{\"role\":\"authenticated\",\"sub\":\"$uid\"}', false) \\g /dev/null"
    echo "$1"; } | sql authenticator -At
}

as_pg "$PG_BIN/createdb" -h "$WORK" -U supabase_admin diq
echo "PostgreSQL $(value 'show server_version')"
admin < "$ROOT/supabase/tests/00_shim.sql"
export PGOPTIONS="-c client_min_messages=warning"
sql postgres < "$ROOT/supabase/migrations/0001_init.sql"
sql postgres < "$ROOT/supabase/migrations/0001_init.sql" # must be safe to repeat
[ -z "$MUTATE" ] || { echo "NEGATIVE CONTROL: applying mutation"; printf '%s\n' "$MUTATE" | sql postgres; }
admin -o /dev/null < "$ROOT/supabase/tests/01_helpers.sql"
for f in 10_structure 20_sync 30_groups; do
  echo "-- $f"; admin -o /dev/null < "$ROOT/supabase/tests/$f.sql"
done

echo "-- concurrency (separate connections)"
F() { value "select t.v('$1')"; }
G="$(F g)"; F1="$(F f1)"; F5="$(F f5)"; F6="$(F f6)"; F7="$(F f7)"; F8="$(F f8)"
blocked() { wait_for "select exists (select 1 from pg_stat_activity where application_name = '$1' and wait_event_type = 'Lock')"; }

# 1. Same token: the first client holds its transaction open while the second waits on the lock.
TOK="$(F race1)"
client race_first "$F5" "begin; select public.redeem_invite('$TOK'); select pg_sleep(1.5) \\g /dev/null
commit;" >"$WORK/r1" & P1=$!
wait_for "select exists (select 1 from pg_stat_activity where application_name = 'race_first' and query like '%pg_sleep%')" || true
client race_second "$F6" "select public.redeem_invite('$TOK');" >"$WORK/r2" & P2=$!
if blocked race_second; then check true "second redemption really waited on the first"; else check false "second redemption really waited on the first"; fi
wait "$P1"; wait "$P2"
check "\$j\$$(cat "$WORK/r1")\$j\$::jsonb->>'ok' = 'true'" "concurrent redemption: first joins"
check "\$j\$$(cat "$WORK/r2")\$j\$::jsonb = '{\"ok\":false,\"error\":\"invalid_invite\"}'" "concurrent redemption: second gets the generic error"
check "(select count(*) from public.group_members where group_id = '$G' and user_id in ('$F5','$F6')) = 1" "concurrent redemption: exactly one member"

# 2. Two different valid tokens racing for the sixth and last place.
C1="$(F cap1)"; C2="$(F cap2)"
client cap_a "$F7" "select public.redeem_invite('$C1');" >"$WORK/c1" & P1=$!
client cap_b "$F8" "select public.redeem_invite('$C2');" >"$WORK/c2" & P2=$!
wait "$P1"; wait "$P2"
check "(select count(*) from public.group_members where group_id = '$G') = 6" "group never exceeds six"
check "(select count(*) from (values (\$j\$$(cat "$WORK/c1")\$j\$::jsonb), (\$j\$$(cat "$WORK/c2")\$j\$::jsonb)) v(j) where j->>'error' = 'group_full') = 1" "the loser is told the group is full"

# 3. Unscripted races: eight rounds of one token and two clients started together.
for i in $(seq 8); do
  admin -o /dev/null -c "select t.set('rg', t.rpc('f9', 'public.create_group(''Loop'')')->>'group_id');
    select t.set('rt', t.rpc('f9', format('public.create_invite(%L, 1)', t.v('rg')))->>'token'); delete from public.invite_attempts;"
  T="$(F rt)"
  client loop_a "$F5" "select public.redeem_invite('$T');" >/dev/null & P1=$!
  client loop_b "$F6" "select public.redeem_invite('$T');" >/dev/null & P2=$!
  wait "$P1"; wait "$P2"
  check "(select count(*) from public.group_members where group_id = t.v('rg')::uuid) = 2" "race round $i: owner plus exactly one"
  admin -o /dev/null -c "select t.rpc('f9', format('public.delete_group(%L)', t.v('rg')))"
done

# 4. Two devices upload overlapping batches and save the same snapshot revision at once.
BATCH="$(value "select jsonb_agg(t.ev('lesson_completed', 'race-' || i)) from generate_series(1, 9) i")"
BATCH2="$(value "select jsonb_agg(t.ev('lesson_completed', 'race-' || i)) from generate_series(5, 14) i")"
client push_a "$F8" "begin; select public.push_events('$BATCH') \\g /dev/null
select pg_sleep(0.7) \\g /dev/null
commit;" & P1=$!
wait_for "select exists (select 1 from pg_stat_activity where application_name = 'push_a' and query like '%pg_sleep%')" || true
client push_b "$F8" "select public.push_events('$BATCH');
select public.push_events('$BATCH2') \\g /dev/null" >"$WORK/p2" & P2=$!
wait "$P1"; wait "$P2"
check "jsonb_array_length(\$j\$$(cat "$WORK/p2")\$j\$::jsonb->'duplicates') = 9" "simultaneous upload: second device sees duplicates"
check "(select count(*) from public.events where user_id = '$F8') = 19" "simultaneous upload: each event stored once"
check "(select sum(xp) from public.awards where user_id = '$F8') = 200" "simultaneous upload: daily cap still five lessons"
client snap_a "$F8" "select public.save_snapshot('state', 0, '{\"d\":1}');" >"$WORK/s1" & P1=$!
client snap_b "$F8" "select public.save_snapshot('state', 0, '{\"d\":2}');" >"$WORK/s2" & P2=$!
wait "$P1"; wait "$P2"
check "(select count(*) from (values (\$j\$$(cat "$WORK/s1")\$j\$::jsonb), (\$j\$$(cat "$WORK/s2")\$j\$::jsonb)) v(j) where j->>'ok' = 'true') = 1" "simultaneous snapshot saves: one wins, one is stale"

PASS="$(value 'select count(*) from t.results where ok')"; FAIL="$(value 'select count(*) from t.results where not ok')"
echo
echo "Database tests: $PASS passed, $FAIL failed"
[ "$FAIL" = 0 ] && [ "$PASS" -gt 0 ]
