-- Minimal assertions. Tests run as the superuser and drop to a client role per statement.
create schema t;
create table t.results (id serial primary key, ok boolean not null, label text not null, detail text);
create table t.vars (k text primary key, v text);
create function t.v(p text) returns text language sql as $$ select v from t.vars where k = p $$;
create function t.set(p text, p_v text) returns void language sql as $$
  insert into t.vars values (p, p_v) on conflict (k) do update set v = excluded.v $$;

create function t.ok(p boolean, p_label text, p_detail text default null) returns void language plpgsql as $$
begin
  insert into t.results (ok, label, detail) values (coalesce(p, false), p_label, p_detail);
  if not coalesce(p, false) then raise warning 'FAIL: % %', p_label, coalesce('-- ' || p_detail, ''); end if;
end $$;
create function t.is(p_got text, p_want text, p_label text) returns void language sql as $$
  select t.ok(p_got is not distinct from p_want, p_label, format('got %s, wanted %s', coalesce(left(p_got, 300), 'NULL'), coalesce(p_want, 'NULL'))) $$;

-- Run one statement as a client. who: 'anon', 'none' (signed in, no sub) or a t.vars key holding a user id.
-- Returns {state, msg, n, val}; val is the first column as text when p_value is true.
create function t.run(p_who text, p_sql text, p_value boolean default false) returns jsonb language plpgsql as $$
declare n bigint; val text; r jsonb;
begin
  begin
    perform set_config('request.jwt.claims', case p_who when 'anon' then '{"role":"anon"}'
      when 'none' then '{"role":"authenticated"}'
      else jsonb_build_object('role', 'authenticated', 'sub', t.v(p_who))::text end, true);
    perform set_config('role', case p_who when 'anon' then 'anon' else 'authenticated' end, true);
    if p_value then execute p_sql into val; else execute p_sql; end if;
    get diagnostics n = row_count;
    r := jsonb_build_object('state', '00000', 'n', n, 'val', val);
  exception when others then
    r := jsonb_build_object('state', sqlstate, 'msg', sqlerrm, 'n', 0);
  end;
  perform set_config('role', 'none', true);
  perform set_config('request.jwt.claims', '', true);
  return r;
end $$;
-- JSON result of an RPC expression; on error, {"_error": message}.
create function t.rpc(p_who text, p_expr text) returns jsonb language plpgsql as $$
declare r jsonb := t.run(p_who, 'select (' || p_expr || ')::text', true);
begin
  return case when r->>'state' = '00000' then (r->>'val')::jsonb else jsonb_build_object('_error', r->>'msg', '_state', r->>'state') end;
end $$;
create function t.val(p_who text, p_sql text) returns text language sql as $$
  select coalesce(r->>'val', 'ERR ' || (r->>'msg')) from t.run(p_who, p_sql, true) r $$;
create function t.denied(p_who text, p_sql text, p_label text) returns void language plpgsql as $$
declare r jsonb := t.run(p_who, p_sql);
begin perform t.ok(r->>'state' = '42501', p_label, r::text); end $$;
create function t.fails(p_who text, p_sql text, p_msg text, p_label text) returns void language plpgsql as $$
declare r jsonb := t.run(p_who, p_sql);
begin perform t.ok(r->>'state' <> '00000' and r->>'msg' like '%' || p_msg || '%', p_label, r::text); end $$;

-- Everything a user owns, as one comparable value.
create function t.fingerprint(p_user uuid) returns text language plpgsql as $$
declare c record; part text; acc text := '';
begin
  for c in select table_name from information_schema.columns where table_schema = 'public' and column_name = 'user_id' order by 1 loop
    execute format('select md5(coalesce(string_agg(x::text, ''|'' order by x::text), '''')) from public.%I x where user_id = $1', c.table_name) into part using p_user;
    acc := acc || part;
  end loop;
  return md5(acc);
end $$;

create function t.week(p timestamptz default now()) returns text language sql as $$
  select to_char(d - ((extract(isodow from d)::int + 1) % 7), 'YYYY-MM-DD') from (select (p at time zone 'UTC')::date) x(d) $$;
-- Event builder: days ago, valid week key, fresh id unless given.
create function t.ev(p_type text, p_subject text, p_ago interval default '1 minute', p_id uuid default gen_random_uuid()) returns jsonb language sql as $$
  select jsonb_build_object('event_id', p_id, 'type', p_type, 'subject', p_subject,
    'occurred_at', to_char((now() - p_ago) at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'),
    'week_key', t.week(now() - p_ago), 'payload', '{}'::jsonb) $$;
create function t.push(p_who text, variadic p_events jsonb[]) returns jsonb language sql as $$
  select t.rpc(p_who, format('public.push_events(%L::jsonb)', to_jsonb(p_events)::text)) $$;

insert into t.vars values
  ('a', '11111111-1111-4111-8111-111111111111'), ('b', '22222222-2222-4222-8222-222222222222'),
  ('out', '33333333-3333-4333-8333-333333333333'), ('blank', '44444444-4444-4444-8444-444444444444');
insert into auth.users (id) select v::uuid from t.vars;
insert into t.vars select 'f' || i, '55555555-5555-4555-8555-' || lpad(i::text, 12, '0') from generate_series(1, 12) i;
insert into auth.users (id) select v::uuid from t.vars where k like 'f%';
