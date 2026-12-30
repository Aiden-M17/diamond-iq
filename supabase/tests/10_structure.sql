-- Catalogue checks: catch a future table or function that forgets its protection.
\set QUIET on
select t.ok(relrowsecurity and relforcerowsecurity, 'RLS enabled and forced: ' || relname)
from pg_class where relnamespace = 'public'::regnamespace and relkind in ('r', 'p') order by relname;
select t.is(count(*)::text, '11', 'expected number of tables') from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r';
select t.ok(not exists (select 1 from pg_class where relnamespace = 'public'::regnamespace and relkind in ('v', 'm', 'f')), 'no views or foreign tables bypass RLS');

select t.ok(prosecdef and proconfig @> array['search_path=""'], 'definer with empty search_path: ' || proname)
from pg_proc where pronamespace = 'public'::regnamespace order by proname;
select t.ok(proconfig @> array['search_path=""'], 'private helper pins search_path: ' || proname)
from pg_proc where pronamespace = 'diq_private'::regnamespace order by proname;
select t.is(count(*)::text, '15', 'expected number of RPCs') from pg_proc where pronamespace = 'public'::regnamespace;

-- Exact client privileges, column by column. Anything extra fails.
select t.is(
  (select string_agg(distinct table_name || ':' || privilege_type, ' ' order by table_name || ':' || privilege_type)
   from information_schema.column_privileges where table_schema = 'public' and grantee in ('authenticated', 'PUBLIC')),
  'awards:SELECT challenge_results:SELECT event_types:SELECT events:SELECT group_challenges:SELECT group_invites:SELECT group_members:SELECT groups:SELECT profiles:INSERT profiles:SELECT profiles:UPDATE snapshots:SELECT',
  'authenticated has exactly the intended table privileges');
select t.ok(not exists (select 1 from information_schema.table_privileges where table_schema = 'public'
  and grantee in ('authenticated', 'PUBLIC') and privilege_type not in ('SELECT')), 'no table-wide write privileges');
select t.ok(not has_column_privilege('authenticated', 'public.group_invites', c, 'select'), 'invite column hidden: ' || c)
from unnest(array['token_hash', 'used_by']) c;

-- Anon: every table and operation, every function, by actually trying.
select t.denied('anon', format(q, relname), 'anon ' || split_part(q, ' ', 1) || ' denied: ' || relname)
from pg_class cross join unnest(array['select 1 from public.%I', 'insert into public.%I default values',
  'update public.%I set ctid = ctid', 'delete from public.%I', 'truncate public.%I']) q
where relnamespace = 'public'::regnamespace and relkind = 'r' and q not like 'update%' order by relname, q;
select t.denied('anon', format('update public.%I set %I = default', c.relname, a.attname), 'anon update denied: ' || c.relname)
from pg_class c join pg_attribute a on a.attrelid = c.oid and a.attnum = 1
where c.relnamespace = 'public'::regnamespace and c.relkind = 'r' order by c.relname;
create function t.call(f oid) returns text language sql as $$
  select format('select %I.%I(%s)', n.nspname, p.proname, (select string_agg('null::' || format_type(x, null), ',') from unnest(p.proargtypes) x))
  from pg_proc p join pg_namespace n on n.oid = p.pronamespace where p.oid = f $$;
select t.denied('anon', t.call(oid), 'anon execute denied: ' || proname) from pg_proc where pronamespace = 'public'::regnamespace order by proname;
select t.denied(who, t.call(p.oid), who || ' cannot reach private helper: ' || p.proname)
from pg_proc p cross join unnest(array['anon', 'a']) who
where p.pronamespace = 'diq_private'::regnamespace and p.prorettype <> 'trigger'::regtype order by p.proname, who;
select t.is(t.run('none', t.call(oid))->>'state', '28000', 'signed-in role without a user id rejected: ' || proname)
from pg_proc where pronamespace = 'public'::regnamespace order by proname;

-- Later objects created by the owner fail closed.
set role postgres;
create table public.zz_future (id int);
create function public.zz_future() returns int language sql as 'select 1';
reset role;
select t.denied(w, 'select * from public.zz_future', 'future table closed by default: ' || w) from unnest(array['anon', 'a']) w;
select t.denied(w, 'select public.zz_future()', 'future function closed by default: ' || w) from unnest(array['anon', 'a']) w;
set role postgres;
drop table public.zz_future; drop function public.zz_future();
reset role;
