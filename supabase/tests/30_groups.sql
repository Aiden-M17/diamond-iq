\set QUIET on
select t.set('g', t.rpc('a', 'public.create_group(''Test Team'')')->>'group_id');
select t.ok(t.v('g') is not null, 'group created');
select t.fails('a', 'select public.create_group(''x'')', 'check constraint', 'bad group name rejected');
select t.fails('a', format('select public.create_invite(%L, %s)', t.v('g'), h), 'invalid_hours', 'invite hours refused: ' || h) from unnest(array['0', '169', 'null']) h;
select t.denied('out', format('select public.create_invite(%L, 1)', t.v('g')), 'outsider cannot invite');
select t.denied('out', 'select public.create_invite(gen_random_uuid(), 1)', 'unknown group looks like a foreign group');
select t.is(t.run('out', format('select public.create_invite(%L, 1)', t.v('g')))->>'msg', t.run('out', 'select public.create_invite(gen_random_uuid(), 1)')->>'msg', 'no group existence oracle');

create temp table inv as select t.rpc('a', format('public.create_invite(%L, 24)', t.v('g'))) j;
select t.set('tok', j->>'token') from inv;
select t.set('inv', j->>'invite_id') from inv;
select t.ok(length(decode(translate(t.v('tok'), '-_', '+/') || '=', 'base64')) = 32, 'token is 32 bytes');
select t.ok(t.v('tok') <> t.rpc('a', format('public.create_invite(%L, 24)', t.v('g')))->>'token', 'tokens differ');
select t.ok(not exists (select 1 from public.group_invites i where i::text like '%' || t.v('tok') || '%'), 'token is not stored in clear');
select t.ok(exists (select 1 from public.group_invites where token_hash = sha256(t.v('tok')::bytea)), 'only its sha256 is stored');
select t.denied('a', 'select token_hash from public.group_invites', 'owner cannot read token hashes');
select t.is(t.val('a', 'select count(id)::text from public.group_invites'), '2', 'owner sees own invites');
select t.is(t.val('b', 'select count(id)::text from public.group_invites'), '0', 'others see no invites');

-- Redemption -----------------------------------------------------------------------------
create function t.redeem(p_who text, p_tok text) returns jsonb language sql as $$ select t.rpc(p_who, format('public.redeem_invite(%L)', p_tok)) $$;
create function t.invite(p_who text, p_group text) returns jsonb language sql as $$ select t.rpc(p_who, format('public.create_invite(%L, 24)', p_group)) $$;
select t.is(t.redeem('b', repeat('A', 43))::text, '{"ok": false, "error": "invalid_invite"}', 'unknown token: generic error');
select t.is(t.redeem('b', null)::text, '{"ok": false, "error": "invalid_invite"}', 'missing token: generic error');
select t.is(t.redeem('b', t.v('tok'))->>'already_member', 'false', 'valid token joins');
select t.is(t.redeem('b', t.v('tok'))->>'already_member', 'true', 'same player retrying is harmless');
select t.is(t.redeem('out', t.v('tok'))::text, '{"ok": false, "error": "invalid_invite"}', 'used token: generic error');
create temp table x1 as select t.invite('a', t.v('g')) j;
update public.group_invites set created_at = now() - interval '3 hours', expires_at = now() - interval '1 hour' where id = (select (j->>'invite_id')::uuid from x1);
select t.is(t.redeem('out', j->>'token')::text, '{"ok": false, "error": "invalid_invite"}', 'expired token: generic error') from x1;
truncate x1; insert into x1 select t.invite('a', t.v('g'));
select t.denied('b', format('select public.revoke_invite(%L)', j->>'invite_id'), 'member cannot revoke') from x1;
select t.denied('out', format('select public.revoke_invite(%L)', j->>'invite_id'), 'outsider cannot revoke') from x1;
select t.is(t.rpc('a', format('public.revoke_invite(%L)', j->>'invite_id'))->>'revoked', 'true', 'owner revokes') from x1;
select t.is(t.redeem('out', j->>'token')::text, '{"ok": false, "error": "invalid_invite"}', 'revoked token: generic error') from x1;
truncate x1; insert into x1 select t.invite('a', t.v('g'));
select t.is(t.redeem('a', j->>'token')->>'already_member', 'true', 'member redeeming a fresh invite') from x1;
select t.ok(used_at is null, 'does not consume it') from public.group_invites where id = (select (j->>'invite_id')::uuid from x1);
select t.redeem('blank', 'junk') from generate_series(1, 10);
select t.is(t.redeem('blank', j->>'token')->>'error', 'rate_limited', 'eleventh attempt is limited even with a valid token') from x1;
update public.invite_attempts set attempted_at = now() - interval '16 minutes' where user_id = t.v('blank')::uuid;
select t.is(t.redeem('blank', 'junk')->>'error', 'invalid_invite', 'limit lifts after 15 minutes');
select t.is(t.val('b', format('select public.create_invite(%L, 1)::text', t.v('g'))), 'ERR owner_only', 'member cannot invite');

-- Shared challenge -----------------------------------------------------------------------
create temp table ch as select t.rpc('b', format('public.open_group_challenge(%L, %L, ''{q-1,q-2,q-3,q-4}'')', t.v('g'), t.week())) j;
select t.set('ch', j->>'challenge_id') from ch;
select t.is(j->>'created', 'true', 'member opens the weekly challenge') from ch;
select t.is(t.rpc('a', format('public.open_group_challenge(%L, %L, ''{other}'')', t.v('g'), t.week()))->>'pool_ids', '["q-1", "q-2", "q-3", "q-4"]', 'second opener gets the same pool');
select t.fails('a', format('select public.open_group_challenge(%L, %L, ''{q-1}'')', t.v('g'), w), 'invalid_week_key', 'challenge week refused: ' || w)
from unnest(array[t.week(now() - interval '14 days'), t.week(now() + interval '14 days'), '2026-01-01', 'garbage']) w;
select t.denied('out', format('select public.open_group_challenge(%L, %L, ''{q-1}'')', t.v('g'), t.week()), 'outsider cannot open a challenge');
select t.denied('out', format('select public.submit_challenge_result(%L, ''{"q-1":1,"q-2":1,"q-3":1,"q-4":1}'')', t.v('ch')), 'outsider cannot submit');
select t.fails('b', format('select public.submit_challenge_result(%L, %L)', t.v('ch'), c), 'invalid_credits', 'credits refused: ' || c)
from unnest(array['{"q-1":1}', '{"q-1":1,"q-2":1,"q-3":1,"q-4":99}', '{"q-1":1,"q-2":1,"q-3":1,"q-4":1,"q-5":1}', '{"q-1":1,"q-2":1,"q-3":1,"zz":1}', '{"q-1":"1","q-2":1,"q-3":1,"q-4":1}', '[]', '100']) c;
select t.is(t.rpc('b', format('public.submit_challenge_result(%L, ''{"q-1":1,"q-2":0.5,"q-3":0,"q-4":1}'')', t.v('ch')))::text, '{"ok": true, "score": 63, "recorded": true}', 'server computes 62.5 rounded to 63');
select t.is(t.rpc('b', format('public.submit_challenge_result(%L, ''{"q-1":1,"q-2":1,"q-3":1,"q-4":1}'')', t.v('ch')))::text, '{"ok": true, "score": 63, "recorded": false}', 'one result per member per challenge');
select t.denied('b', format('insert into public.challenge_results (challenge_id, group_id, user_id, score) values (%L, %L, %L, 100)', t.v('ch'), t.v('g'), t.v('b')), 'direct result insert denied');
select t.denied('b', 'update public.challenge_results set score = 100', 'direct result update denied');

-- Board and opt-in -----------------------------------------------------------------------
create function t.board(p_who text, p_week text default t.week()) returns jsonb language sql as $$ select t.rpc(p_who, format('public.group_board(%L, %L)', t.v('g'), p_week)) $$;
create function t.aliases(p jsonb) returns text language sql as $$ select string_agg(m->>'alias', ',' order by m->>'alias') from jsonb_array_elements(p->'members') m $$;
select t.is(t.aliases(t.board('a')), 'José Ñ. O''K-9', 'nobody opted in: A sees only A');
select t.is(t.aliases(t.board('b')), 'Player B', 'nobody opted in: B sees only B');
select t.run('b', 'update public.profiles set share_scores = true');
select t.is(t.aliases(t.board('a')), 'José Ñ. O''K-9,Player B', 'B opts in: A sees B');
select t.is(t.aliases(t.board('b')), 'Player B', 'A still private: B does not see A');
select t.push('b', t.ev('lesson_completed', 'this-week'));
create temp table bd as select m from jsonb_array_elements(t.board('a')->'members') m where not (m->>'is_self')::boolean;
select t.is((select string_agg(k, ',' order by k) from bd, jsonb_object_keys(m) k), 'alias,all_time_xp,challenge_score,is_self,member_id,weekly_xp', 'board exposes exactly the agreed fields');
select t.is(concat_ws('/', m->>'weekly_xp', m->>'all_time_xp', m->>'challenge_score'),
  (select concat_ws('/', sum(xp) filter (where week_key::text = t.week()), sum(xp), 63) from public.awards where user_id = t.v('b')::uuid), 'board XP matches the awards') from bd;
select t.ok((m->>'weekly_xp')::int < (m->>'all_time_xp')::int, 'weekly and all-time differ in this fixture') from bd;
select t.ok(not exists (select 1 from t.vars v where v.k in ('a', 'b', 'out') and t.board('a')::text like '%' || v.v || '%'), 'board never contains a user id');
select t.set('mb', m->>'member_id') from bd;
select t.denied('out', format('select public.group_board(%L, %L)', t.v('g'), t.week()), 'outsider cannot read the board');
select t.fails('a', format('select public.group_board(%L, %L)', t.v('g'), w), 'invalid_week_key', 'board week refused: ' || w) from unnest(array['2026-01-01', 'infinity', '2026-02-31', '']) w;
select t.run('b', 'update public.profiles set share_scores = false');
select t.is(t.aliases(t.board('a')), 'José Ñ. O''K-9', 'B opts out: hidden again');
create temp table lm as select t.rpc('a', format('public.list_group_members(%L)', t.v('g'))) j;
select t.is((select string_agg(coalesce(m->>'alias', 'hidden'), ',' order by m->>'role' desc) from lm, jsonb_array_elements(j) m), 'José Ñ. O''K-9,hidden', 'owner list hides the alias of a private member');
select t.ok(not exists (select 1 from lm, t.vars v where v.k in ('a', 'b') and j::text like '%' || v.v || '%'), 'owner list never contains a user id');
select t.denied('b', format('select public.list_group_members(%L)', t.v('g')), 'member list is owner only');

-- Isolation, both ways, on every table --------------------------------------------------
-- Every per-user table must hold rows for both players, or the checks below prove nothing.
create temp table per_user as select c.table_name::text as tab from information_schema.columns c where c.table_schema = 'public' and c.column_name = 'user_id';
select t.rpc('a', format('public.submit_challenge_result(%L, ''{"q-1":1,"q-2":1,"q-3":1,"q-4":1}'')', t.v('ch')));
do $$ declare p record; n int; begin
  for p in select tab, w from per_user cross join unnest(array['a', 'b']) w loop
    execute format('select count(*) from public.%I where user_id = %L', p.tab, t.v(p.w)) into n;
    perform t.ok(n > 0, 'fixture present: ' || p.tab || '/' || p.w);
  end loop; end $$;
select t.set('fa', t.fingerprint(t.v('a')::uuid)), t.set('fb', t.fingerprint(t.v('b')::uuid));
do $$ declare p record; r jsonb; begin
  for p in select tab, who, victim from per_user cross join (values ('a', 'b'), ('b', 'a'), ('out', 'a'), ('out', 'b')) v(who, victim) order by 1, 2, 3 loop
    r := t.run(p.who, format('select 1 from public.%I where user_id = %L', p.tab, t.v(p.victim)));
    perform t.ok((r->>'n')::int = 0 and r->>'state' in ('00000', '42501'), format('%s cannot select %s of %s', p.who, p.tab, p.victim), r::text);
    r := t.run(p.who, format('update public.%I set user_id = user_id where user_id = %L', p.tab, t.v(p.victim)));
    perform t.ok((r->>'n')::int = 0 and r->>'state' in ('00000', '42501'), format('%s cannot update %s of %s', p.who, p.tab, p.victim), r::text);
    r := t.run(p.who, format('delete from public.%I where user_id = %L', p.tab, t.v(p.victim)));
    perform t.ok((r->>'n')::int = 0 and r->>'state' in ('00000', '42501'), format('%s cannot delete %s of %s', p.who, p.tab, p.victim), r::text);
    r := t.run(p.who, format('insert into public.%I (user_id) values (%L)', p.tab, t.v(p.victim)));
    perform t.ok(r->>'state' = '42501' or p.tab = 'profiles' and r->>'state' <> '00000', format('%s cannot insert into %s as %s', p.who, p.tab, p.victim), r::text);
  end loop; end $$;
select t.denied('b', format('insert into public.profiles (user_id, alias) values (%L, ''Forged'')', t.v('blank')), 'complete forged profile insert denied by policy');
select t.is(t.val('b', 'select string_agg(alias, '','') from public.profiles'), 'Player B', 'unfiltered profile read returns only self');
select t.is(t.val('out', format('select count(*)::text from public.%I', tab)), '0', 'outsider sees no ' || tab) from unnest(array['groups', 'group_members', 'group_challenges', 'challenge_results']) tab;
select t.is(t.val('b', 'select count(*)::text from public.groups'), '1', 'member sees the group without policy recursion');
select t.is(t.val('b', 'select count(*)::text from public.group_members'), '1', 'member sees only their own membership row');
select t.is(t.val('b', 'select count(*)::text from public.group_challenges'), '1', 'member sees the group challenge');
do $$ declare q text; begin
  foreach q in array array['insert into public.%I default values', 'delete from public.%I'] loop
    perform t.denied(w, format(q, tab), w || ' ' || split_part(q, ' ', 1) || ' denied: ' || tab)
    from unnest(array['groups', 'group_members', 'group_invites', 'group_challenges', 'challenge_results', 'event_types']) tab cross join unnest(array['a', 'b', 'out']) w;
  end loop; end $$;
select t.denied(w, q, w || ' denied: ' || q) from unnest(array['a', 'b', 'out']) w cross join unnest(array[
  'update public.groups set name = ''Taken''', 'update public.group_members set role = ''owner''',
  'update public.group_invites set revoked_at = null', 'update public.group_challenges set week_key = null']) q;
select t.is(t.fingerprint(t.v('a')::uuid) || t.fingerprint(t.v('b')::uuid), t.v('fa') || t.v('fb'), 'no attack changed either player''s rows');

-- Remove, leave, transfer, delete --------------------------------------------------------
select t.denied('b', format('select public.remove_member(%L, %L)', t.v('g'), t.v('mb')), 'member cannot remove');
select t.denied('b', format('select public.delete_group(%L)', t.v('g')), 'member cannot delete the group');
select t.denied('out', format('select public.leave_group(%L)', t.v('g')), 'outsider cannot leave');
select t.fails('a', format('select public.remove_member(%L, gen_random_uuid())', t.v('g')), 'member_not_found', 'unknown member id');
select t.fails('a', format('select public.remove_member(%L, %L)', t.v('g'), (select id from public.group_members where user_id = t.v('a')::uuid)), 'member_not_found', 'owner cannot remove self');
select t.is(t.rpc('a', format('public.remove_member(%L, %L)', t.v('g'), t.v('mb')))->>'ok', 'true', 'owner removes a member');
select t.denied('b', format('select public.group_board(%L, %L)', t.v('g'), t.week()), 'removed member loses the board');
select t.is(t.val('b', 'select count(*)::text from public.group_challenges'), '0', 'removed member loses the challenge');
select t.is(t.redeem('b', t.v('tok'))->>'error', 'invalid_invite', 'removed member cannot reuse the old token');
select t.ok(not exists (select 1 from public.challenge_results where user_id = t.v('b')::uuid), 'removal clears their result');
select t.ok(exists (select 1 from public.awards where user_id = t.v('b')::uuid), 'removal keeps their own progress');

create temp table j2 as select t.redeem('b', t.invite('a', t.v('g'))->>'token') j;
select t.is(j->>'ok', 'true', 'fresh invite lets them back') from j2;
select t.is(t.rpc('b', format('public.leave_group(%L)', t.v('g')))::text, '{"ok": true, "group_deleted": false}', 'member leaves');
select t.redeem('b', t.invite('a', t.v('g'))->>'token');
create temp table pend as select t.invite('a', t.v('g')) j;
select t.is(t.rpc('a', format('public.leave_group(%L)', t.v('g')))::text, '{"ok": true, "group_deleted": false}', 'owner leaves');
select t.is(t.val('b', 'select role from public.group_members'), 'owner', 'ownership passes on');
select t.is(t.redeem('out', j->>'token')->>'error', 'invalid_invite', 'departed owner''s pending invite dies') from pend;
select t.is(t.rpc('b', format('public.leave_group(%L)', t.v('g')))::text, '{"ok": true, "group_deleted": true}', 'last member leaving deletes the group');
select t.ok(not exists (select 1 from public.groups), 'no orphan group remains');

select t.set('g', t.rpc('a', 'public.create_group(''Second'')')->>'group_id');
select t.is(t.rpc('a', format('public.delete_group(%L)', t.v('g')))->>'ok', 'true', 'owner deletes a group');
select t.ok(not exists (select 1 from public.groups) and not exists (select 1 from public.group_members) and not exists (select 1 from public.group_invites), 'group delete cascades');

-- Export and account deletion ------------------------------------------------------------
select t.set('g', t.rpc('a', 'public.create_group(''Third'')')->>'group_id');
select t.is(t.redeem('b', t.invite('a', t.v('g'))->>'token')->>'ok', 'true', 'B joins the third group');
select t.rpc('b', format('public.submit_challenge_result(%L, ''{"q-1":1}'')', t.rpc('b', format('public.open_group_challenge(%L, %L, ''{q-1}'')', t.v('g'), t.week()))->>'challenge_id'));
create temp table ex as select t.rpc('b', 'public.export_my_data()') j;
select t.is((select string_agg(k, ',' order by k) from ex, jsonb_object_keys(j) k), 'awards,challenge_results,events,exported_at,format,groups,invite_attempts,invites_created,profile,snapshots,version', 'export sections');
select t.is(j#>>'{profile,alias}', 'Player B', 'export has the profile') from ex;
select t.is(jsonb_array_length(j->s)::text, n::text, 'export is complete: ' || s) from ex, lateral (values
  ('events', (select count(*) from public.events where user_id = t.v('b')::uuid)), ('awards', (select count(*) from public.awards where user_id = t.v('b')::uuid)),
  ('snapshots', 1), ('groups', 1), ('challenge_results', 1), ('invites_created', 0)) v(s, n);
select t.is(j#>>'{snapshots,0,body,secret}', 'b', 'export has snapshot bodies') from ex;
select t.ok(j::text not like '%José%' and j::text not like '%' || t.v('a') || '%', 'export contains nothing about A') from ex;
select t.ok(t.rpc('a', 'public.export_my_data()')::text not like '%token%', 'owner export has no token or hash');

select t.set('fb', t.fingerprint(t.v('b')::uuid));
select t.is(t.rpc('out', 'public.delete_my_account_data()')->>'ok', 'true', 'outsider deletes own data');
select t.is(t.fingerprint(t.v('b')::uuid), t.v('fb'), 'which leaves B untouched');
select t.is(t.rpc('a', 'public.delete_my_account_data()')::text, '{"ok": true, "groups_left": 1, "groups_deleted": 0}', 'owner deletes account data');
do $$ declare p record; n int; begin
  for p in select c.table_name, c.column_name from information_schema.columns c where c.table_schema = 'public' and c.column_name in ('user_id', 'created_by', 'used_by') loop
    execute format('select count(*) from public.%I where %I = %L', p.table_name, p.column_name, t.v('a')) into n;
    perform t.is(n::text, '0', format('nothing left in %s.%s', p.table_name, p.column_name));
  end loop; end $$;
select t.is(t.val('b', 'select role from public.group_members'), 'owner', 'group survives with a new owner');
select t.is(t.rpc('b', 'public.delete_my_account_data()')::text, '{"ok": true, "groups_left": 0, "groups_deleted": 1}', 'last member deletes account data and the group');
select t.is(t.rpc('b', 'public.delete_my_account_data()')->>'ok', 'true', 'deletion can be repeated');

-- Removing the sign-in itself, as the dashboard does, must also hand over or remove groups.
select t.set('g', t.rpc('a', 'public.create_group(''Fourth'')')->>'group_id');
select t.redeem('b', t.invite('a', t.v('g'))->>'token');
set role supabase_auth_admin; delete from auth.users where id = '11111111-1111-4111-8111-111111111111'; reset role;
select t.is(t.val('b', 'select role from public.group_members'), 'owner', 'dashboard user deletion passes ownership on');
set role supabase_auth_admin; delete from auth.users where id = '22222222-2222-4222-8222-222222222222'; reset role;
select t.ok(not exists (select 1 from public.groups), 'dashboard deletion of the last member removes the group');

-- Fixtures for the two-connection tests that follow: five members plus invites.
select t.set('g', t.rpc('f1', 'public.create_group(''Race'')')->>'group_id');
select t.redeem('f' || i, t.invite('f1', t.v('g'))->>'token') from generate_series(2, 4) i;
select t.set('race1', t.invite('f1', t.v('g'))->>'token');
select t.set('cap1', t.invite('f1', t.v('g'))->>'token'), t.set('cap2', t.invite('f1', t.v('g'))->>'token');
