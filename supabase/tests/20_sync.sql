\set QUIET on
-- Profiles -------------------------------------------------------------------------------
select t.is(t.run('a', format('insert into public.profiles (user_id, alias) values (%L, ''Player A'')', t.v('a')))->>'n', '1', 'create own profile');
select t.is(t.run('b', format('insert into public.profiles (user_id, alias) values (%L, ''Player B'')', t.v('b')))->>'n', '1', 'second player creates profile');
select t.is(t.run('out', format('insert into public.profiles (user_id, alias, share_scores) values (%L, ''Outsider'', true)', t.v('out')))->>'n', '1', 'outsider creates profile');
select t.is(t.val('a', 'select share_scores::text from public.profiles'), 'false', 'sharing is off by default');
select t.is(t.run('a', format('insert into public.profiles (user_id, alias, settings) values (%L, ''Player A2'', ''{"theme":"dark"}'') on conflict (user_id) do update set user_id = excluded.user_id, alias = excluded.alias, settings = excluded.settings', t.v('a')))->>'n', '1', 'supabase-js style upsert works');
select t.is(t.val('a', 'select alias from public.profiles'), 'Player A2', 'upsert applied');
select t.denied('a', format('update public.profiles set user_id = %L', t.v('blank')), 'cannot reassign own profile to another user');
select t.denied('a', 'update public.profiles set created_at = now()', 'cannot write server timestamps');
select t.fails('a', format('update public.profiles set alias = %L', x), 'profiles_alias_ok', 'bad alias rejected: ' || l)
from (values ('x', 'too short'), (repeat('x', 25), 'too long'), (' ab', 'padding'), ('a@b.example', 'email'), ('<b>x', 'markup'), (E'a\u202Eb', 'bidi'), (E'a\u200Bb', 'zero width'), (E'a\nb', 'newline'), ('a/b', 'link')) v(x, l);
select t.is(t.run('a', 'update public.profiles set alias = ''José Ñ. O''''K-9''')->>'state', '00000', 'accented alias accepted');
select t.fails('a', format('update public.profiles set settings = jsonb_build_object(''x'', repeat(''y'', 9000))'), 'profiles_settings_ok', 'oversized settings rejected');
select t.fails('a', 'update public.profiles set settings = ''[]''', 'profiles_settings_ok', 'non-object settings rejected');

-- Events and awards ----------------------------------------------------------------------
select t.set('e1', gen_random_uuid()::text);
create temp table r as select t.push('a', t.ev('lesson_completed', 'lesson-1', '1 minute', t.v('e1')::uuid)) j;
select t.is(j->'accepted'->>0, t.v('e1'), 'event accepted') from r;
select t.is(j#>>'{awards,0,xp}', '40', 'server sets the XP') from r;
select t.is(j#>>'{awards,0,award_key}', 'lesson_completed:lesson-1', 'server derives the award key') from r;
truncate r; insert into r select t.push('a', t.ev('lesson_completed', 'lesson-other', '1 minute', t.v('e1')::uuid));
select t.is(j->'duplicates'->>0, t.v('e1'), 'repeated event id reported as duplicate') from r;
select t.is(j->'accepted'->>0, t.v('e1'), 'repeated event id still clears the queue') from r;
select t.is(jsonb_array_length(j->'awards')::text, '0', 'repeated event id earns nothing') from r;
select t.is(t.val('a', 'select subject from public.events'), 'lesson-1', 'original event is not altered');
truncate r; insert into r select t.push('a', t.ev('lesson_completed', 'lesson-1'));
select t.is(jsonb_array_length(j->'accepted') || '/' || jsonb_array_length(j->'awards'), '1/0', 'same lesson under a new id is stored but earns nothing') from r;
truncate r; insert into r select t.push('a', e, e) from t.ev('attempt_recorded', null) e;
select t.is(jsonb_array_length(j->'accepted') || '/' || jsonb_array_length(j->'duplicates') || '/' || jsonb_array_length(j->'awards'), '2/1/0', 'duplicate within one batch; zero-XP type earns nothing') from r;

select t.set('xp_before', t.val('b', 'select coalesce(sum(xp), 0)::text from public.awards'));
truncate r; insert into r select t.rpc('b', format('public.push_events(%L)', jsonb_agg(t.ev('lesson_completed', 'cap-' || i, '10 days')))) from generate_series(1, 8) i;
select t.is(jsonb_array_length(j->'accepted') || '/' || jsonb_array_length(j->'awards'), '8/5', 'daily cap: 8 lessons stored, 5 earn') from r;
truncate r; insert into r select t.push('b', t.ev('lesson_completed', 'cap-late', '10 days'), t.ev('challenge_passed', 'cap-late', '10 days'), t.ev('lesson_completed', 'cap-nextday', '9 days'));
select t.is((select string_agg(x->>'award_key', ',' order by x->>'award_key') from r, jsonb_array_elements(j->'awards') x), 'challenge_passed:cap-late,lesson_completed:cap-nextday', 'cap holds across batches, is per type and per day');
truncate r; insert into r select t.push('b', t.ev('review_completed', 'quick', '9 days'), t.ev('review_completed', 'quick', '9 days'), t.ev('review_completed', 'quick', '8 days'));
select t.is(jsonb_array_length(j->'awards')::text, '2', 'same review earns once per day') from r;
truncate r; insert into r select t.push('b', t.ev('assessment_completed', 'old', '91 days'));
select t.is(jsonb_array_length(j->'accepted') || '/' || jsonb_array_length(j->'awards'), '1/0', 'event older than 90 days stored without XP') from r;
select t.is(t.val('b', 'select sum(xp)::text from public.awards'), (6 * 40 + 60 + 2 * 20)::text, 'XP total matches an independent sum');

-- Bad events are reported one by one and never block good ones.
create temp table bad(label text, ev jsonb, reason text);
insert into bad
select l, t.ev('lesson_completed', 'x') || p::jsonb, reason from (values
  ('non-Saturday week', '{"week_key":"2026-01-01"}', 'invalid_week_key'),
  ('impossible date', '{"week_key":"2026-02-31"}', 'invalid_week_key'),
  ('ISO week format', '{"week_key":"2026-W05"}', 'invalid_week_key'),
  ('special date word', '{"week_key":"infinity"}', 'invalid_week_key'),
  ('null week', '{"week_key":null}', 'invalid_week_key'),
  ('Saturday of another week', jsonb_build_object('week_key', t.week(now() - interval '21 days'))::text, 'invalid_week_key'),
  ('next week', jsonb_build_object('week_key', t.week(now() + interval '14 days'))::text, 'invalid_week_key'),
  ('future time', jsonb_build_object('occurred_at', to_char((now() + interval '1 hour') at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'))::text, 'occurred_in_future'),
  ('no zone', '{"occurred_at":"2026-01-03T10:00:00"}', 'invalid_occurred_at'),
  ('time keyword', '{"occurred_at":"now"}', 'invalid_occurred_at'),
  ('impossible time', '{"occurred_at":"2026-13-40T99:00:00Z"}', 'invalid_occurred_at'),
  ('unknown type', '{"type":"xp_gift"}', 'unknown_type'),
  ('null type', '{"type":null}', 'unknown_type'),
  ('missing subject', '{"subject":null}', 'invalid_subject'),
  ('uppercase subject', '{"subject":"Lesson-1"}', 'invalid_subject'),
  ('bad id', '{"event_id":"nope"}', 'invalid_event_id'),
  ('payload not object', '{"payload":[1]}', 'invalid_payload'),
  ('payload too big', jsonb_build_object('payload', jsonb_build_object('x', repeat('y', 3000)))::text, 'invalid_payload')) v(l, p, reason);
insert into bad values ('not an object', '7', 'invalid_event');
select t.is(t.push('out', ev)#>>'{rejected,0,reason}', reason, 'event rejected: ' || label) from bad;
truncate r; insert into r select t.push('out', '7'::jsonb, t.ev('attempt_recorded', null), t.ev('lesson_completed', 'x') || '{"xp":9999,"award_key":"forged"}');
select t.is(jsonb_array_length(j->'accepted') || '/' || jsonb_array_length(j->'rejected') || '/' || (j#>>'{awards,0,xp}') || '/' || (j#>>'{awards,0,award_key}'), '2/1/40/lesson_completed:x', 'mixed batch keeps the good events and ignores client XP') from r;
select t.fails('a', format('select public.push_events(%L)', (select jsonb_agg(7) from generate_series(1, 201))), 'max_200', '201 events refused');
select t.fails('a', 'select public.push_events(''{}'')', 'max_200', 'non-array refused');

-- Week window edges, including a DST change week (2026-03-07, 2026-10-31) and extreme zones.
select t.is(diq_private.week_contains(w::date, at::timestamptz)::text, want, 'week window: ' || l) from (values
  ('2026-03-07', '2026-03-07T13:00:00Z', 'true', 'Saturday 08:00 Toronto, winter time'),
  ('2026-03-07', '2026-03-14T11:59:00Z', 'true', 'Saturday 07:59 Toronto after spring change'),
  ('2026-10-31', '2026-10-31T12:00:00Z', 'true', 'Saturday 08:00 Toronto, summer time'),
  ('2026-10-31', '2026-11-07T12:59:00Z', 'true', 'Saturday 07:59 Toronto after autumn change'),
  ('2026-03-07', '2026-03-06T10:00:00Z', 'true', 'earliest zone'),
  ('2026-03-07', '2026-03-06T09:59:00Z', 'false', 'before any zone starts'),
  ('2026-03-07', '2026-03-15T12:00:00Z', 'false', 'after every zone ends')) v(w, at, want, l);

-- Direct writes to server-owned tables ----------------------------------------------------
select t.denied('a', format('insert into public.awards (user_id, award_key, event_id, type, week_key, award_day, xp) values (%L, ''forged'', %L, ''lesson_completed'', %L, current_date, 500)', t.v('a'), t.v('e1'), t.week()), 'direct award insert denied');
select t.denied('a', 'update public.awards set xp = 500', 'direct award update denied');
select t.denied('a', 'delete from public.awards', 'direct award delete denied');
select t.denied('a', format('insert into public.events (user_id, event_id, type, occurred_at, week_key) values (%L, gen_random_uuid(), ''attempt_recorded'', now(), %L)', t.v('a'), t.week()), 'direct event insert denied');
select t.denied('a', 'update public.events set type = ''challenge_passed''', 'events cannot be edited');
select t.denied('a', 'delete from public.events', 'events cannot be deleted one by one');
select t.denied('a', 'update public.event_types set xp = 500', 'XP table cannot be edited');
do $$ begin
  update public.events set subject = 'x'; perform t.ok(false, 'event trigger blocks privileged edits');
exception when insufficient_privilege then perform t.ok(true, 'event trigger blocks privileged edits'); end $$;

-- Snapshots ------------------------------------------------------------------------------
select t.is(t.rpc('a', 'public.save_snapshot(''mastery'', 0, ''{"v":1}'')') - 'updated_at' #>> '{}', '{"ok": true, "revision": 1}', 'first snapshot is revision 1');
select t.is(t.rpc('a', 'public.save_snapshot(''mastery'', 1, ''{"v":2}'')')->>'revision', '2', 'matching revision advances');
select t.is(t.rpc('a', 'public.save_snapshot(''mastery'', 1, ''{"v":"stale"}'')') - 'updated_at' #>> '{}', '{"ok": false, "body": {"v": 2}, "error": "stale_revision", "revision": 2}', 'stale revision rejected with the current body');
select t.is(t.rpc('a', 'public.save_snapshot(''mastery'', 0, ''{"v":"stale"}'')')->>'error', 'stale_revision', 'second device creating the same key is stale');
select t.is(t.rpc('a', 'public.save_snapshot(''mastery'', 7, ''{"v":"ahead"}'')')->>'error', 'stale_revision', 'future revision rejected');
select t.is(t.rpc('a', 'public.save_snapshot(''missing'', 3, ''{}'')')->>'error', 'stale_revision', 'revision of a missing key rejected');
select t.is(t.rpc('a', 'public.save_snapshot(''mastery'', 1, ''{"v":2}'')')->>'revision', '2', 'retry of a saved body is harmless');
select t.is(t.val('a', 'select body->>''v'' || revision from public.snapshots'), '22', 'stored body and revision unchanged by rejected saves');
select t.fails('a', 'select public.save_snapshot(''mastery'', 2, jsonb_build_object(''x'', repeat(''y'', 530000)))', 'invalid_body', 'oversized snapshot rejected');
select t.fails('a', 'select public.save_snapshot(''Bad Key'', 0, ''{}'')', 'invalid_key', 'bad snapshot key rejected');
select t.is(t.rpc('b', 'public.save_snapshot(''mastery'', 0, ''{"secret":"b"}'')')->>'revision', '1', 'same key is independent per player');
select t.rpc('out', format('public.save_snapshot(''k%s'', 0, ''{}'')', i)) from generate_series(1, 16) i;
select t.fails('out', 'select public.save_snapshot(''k17'', 0, ''{}'')', 'too_many_snapshots', 'snapshot count is capped');
