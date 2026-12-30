#!/usr/bin/env bash
# Starts a throwaway PostgreSQL with the real migration, and a small stand-in for the Supabase REST API in front of it.
# It proves the app and the database rules work together. It does not prove a hosted Supabase project is set up correctly.
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
if [ -z "${PG_BIN:-}" ]; then for v in 17 16 15; do [ -x "/usr/lib/postgresql/$v/bin/initdb" ] && PG_BIN="/usr/lib/postgresql/$v/bin" && break; done; fi
if [ "$(id -u)" = 0 ]; then AS=(runuser -u postgres --); else AS=(); fi
WORK="$("${AS[@]}" mktemp -d /tmp/diq-lab.XXXXXX)"
cleanup() { "${AS[@]}" "$PG_BIN/pg_ctl" -D "$WORK/data" -m immediate -w stop >/dev/null 2>&1 || true; case "$WORK" in /tmp/diq-lab.*) rm -rf -- "$WORK" ;; esac; }
trap cleanup EXIT INT TERM
cd /tmp
"${AS[@]}" "$PG_BIN/initdb" -D "$WORK/data" -U supabase_admin -A trust -E UTF8 --locale=C.UTF-8 --no-sync >/dev/null
"${AS[@]}" "$PG_BIN/pg_ctl" -D "$WORK/data" -l "$WORK/log" -w -o "-c listen_addresses='' -c unix_socket_directories='$WORK' -c fsync=off" start >/dev/null
chmod 755 "$WORK"
"${AS[@]}" "$PG_BIN/createdb" -h "$WORK" -U supabase_admin diq
"$PG_BIN/psql" -Xqv ON_ERROR_STOP=1 -h "$WORK" -U supabase_admin -d diq < "$ROOT/supabase/tests/00_shim.sql"
PGOPTIONS="-c client_min_messages=warning" "$PG_BIN/psql" -Xqv ON_ERROR_STOP=1 -h "$WORK" -U postgres -d diq < "$ROOT/supabase/migrations/0001_init.sql"
cd "$ROOT"
PSQL="$PG_BIN/psql" PGHOST="$WORK" npx tsx e2e/cloud/rest.ts & SERVER=$!
trap 'kill $SERVER 2>/dev/null || true; cleanup' EXIT INT TERM
wait $SERVER
