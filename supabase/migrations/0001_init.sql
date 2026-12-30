-- Diamond IQ: optional sync and private groups.
-- Run as the project's `postgres` role (Supabase SQL Editor default). One transaction: it
-- applies fully or not at all. Re-running it is safe and never drops player data.
-- Client writes go through the functions below; only `profiles` is directly writable.
begin;

do $$
begin
  if not exists (select 1 from pg_catalog.pg_roles
                 where rolname = current_user and (rolbypassrls or rolsuper)) then
    raise exception 'Run this as the postgres role: % cannot own row-security functions', current_user;
  end if;
end $$;

-- Supabase grants new public objects to anon/authenticated by default. Turn that off for
-- anything this role creates later, so a forgotten grant fails closed.
alter default privileges in schema public revoke all on tables from public, anon, authenticated;
alter default privileges in schema public revoke all on sequences from public, anon, authenticated;
alter default privileges in schema public revoke all on functions from anon, authenticated;
-- PUBLIC's built-in execute right can only be withdrawn without a schema qualifier.
alter default privileges revoke execute on functions from public;

-- Internal helpers. Not in the API's exposed schemas and not usable by client roles.
create schema if not exists diq_private;
revoke all on schema diq_private from public, anon, authenticated;

------------------------------------------------------------------------------- tables

create table if not exists public.profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  alias text not null,
  share_scores boolean not null default false,
  settings jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- No control, invisible or direction-changing characters, markup, addresses or links.
  constraint profiles_alias_ok check (
    char_length(alias) between 2 and 24 and alias = btrim(alias)
    and alias !~ '[[:cntrl:]<>@/\\\u00AD\u200B-\u200F\u2028-\u202E\u2060-\u206F\uFEFF]'),
  constraint profiles_settings_ok check (
    jsonb_typeof(settings) = 'object' and octet_length(settings::text) <= 8192)
);

create table if not exists public.event_types (
  type text primary key check (type ~ '^[a-z]+(_[a-z]+)*$'),
  xp integer not null check (xp between 0 and 500),
  daily_cap integer not null check (daily_cap between 0 and 50),
  repeat_daily boolean not null default false -- true: the same subject may earn again on another day
);

insert into public.event_types (type, xp, daily_cap, repeat_daily) values
  ('lesson_completed', 40, 5, false),
  ('review_completed', 20, 2, true),
  ('challenge_passed', 60, 3, false),
  ('assessment_completed', 100, 1, false),
  ('attempt_recorded', 0, 0, false),
  ('lesson_skipped', 0, 0, false),
  ('lesson_abandoned', 0, 0, false)
on conflict (type) do nothing;

create table if not exists public.events (
  user_id uuid not null references auth.users (id) on delete cascade,
  event_id uuid not null,
  type text not null references public.event_types (type),
  subject text check (char_length(subject) <= 80 and subject ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  occurred_at timestamptz not null,
  week_key date not null check (coalesce(extract(isodow from week_key) = 6, false)),
  payload jsonb not null default '{}'::jsonb
    check (jsonb_typeof(payload) = 'object' and octet_length(payload::text) <= 2048),
  received_at timestamptz not null default now(),
  primary key (user_id, event_id)
);

create table if not exists public.snapshots (
  user_id uuid not null references auth.users (id) on delete cascade,
  key text not null check (char_length(key) <= 64 and key ~ '^[a-z0-9]+([-_][a-z0-9]+)*$'),
  revision integer not null check (revision > 0),
  body jsonb not null check (octet_length(body::text) <= 524288),
  updated_at timestamptz not null default now(),
  primary key (user_id, key)
);

create table if not exists public.awards (
  user_id uuid not null references auth.users (id) on delete cascade,
  award_key text not null,
  event_id uuid not null,
  type text not null references public.event_types (type),
  week_key date not null check (coalesce(extract(isodow from week_key) = 6, false)),
  award_day date not null,
  xp integer not null check (xp between 1 and 500),
  awarded_at timestamptz not null default now(),
  primary key (user_id, award_key),
  foreign key (user_id, event_id) references public.events (user_id, event_id) on delete cascade
);
create index if not exists awards_user_week on public.awards (user_id, week_key);
create index if not exists awards_user_day on public.awards (user_id, award_day, type);
create index if not exists awards_event on public.awards (user_id, event_id);

create table if not exists public.groups (
  id uuid primary key default gen_random_uuid(),
  name text not null check (
    char_length(name) between 2 and 40 and name = btrim(name)
    and name !~ '[[:cntrl:]<>@/\\\u00AD\u200B-\u200F\u2028-\u202E\u2060-\u206F\uFEFF]'),
  created_at timestamptz not null default now()
);

create table if not exists public.group_members (
  id uuid not null unique default gen_random_uuid(), -- opaque handle, different in every group
  group_id uuid not null references public.groups (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null check (role in ('owner', 'member')),
  joined_at timestamptz not null default now(),
  primary key (group_id, user_id)
);
create unique index if not exists group_members_one_owner on public.group_members (group_id) where role = 'owner';
create index if not exists group_members_user on public.group_members (user_id);

create table if not exists public.group_invites (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups (id) on delete cascade,
  created_by uuid not null references auth.users (id) on delete cascade,
  token_hash bytea not null unique check (octet_length(token_hash) = 32),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  revoked_at timestamptz,
  used_at timestamptz,
  used_by uuid references auth.users (id) on delete set null,
  check (expires_at > created_at and expires_at <= created_at + interval '168 hours')
);
create index if not exists group_invites_group on public.group_invites (group_id);
create index if not exists group_invites_creator on public.group_invites (created_by);
create index if not exists group_invites_used_by on public.group_invites (used_by);

create table if not exists public.invite_attempts (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  attempted_at timestamptz not null default now()
);
create index if not exists invite_attempts_user on public.invite_attempts (user_id, attempted_at);

create table if not exists public.group_challenges (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups (id) on delete cascade,
  week_key date not null check (coalesce(extract(isodow from week_key) = 6, false)),
  pool_ids text[] not null check (cardinality(pool_ids) between 1 and 20),
  created_at timestamptz not null default now(),
  unique (group_id, week_key),
  unique (id, group_id)
);

create table if not exists public.challenge_results (
  challenge_id uuid not null,
  group_id uuid not null,
  user_id uuid not null references auth.users (id) on delete cascade,
  score integer not null check (score between 0 and 100),
  submitted_at timestamptz not null default now(),
  primary key (challenge_id, user_id),
  foreign key (challenge_id, group_id) references public.group_challenges (id, group_id) on delete cascade,
  foreign key (group_id, user_id) references public.group_members (group_id, user_id) on delete cascade
);
create index if not exists challenge_results_member on public.challenge_results (group_id, user_id);
create index if not exists challenge_results_user on public.challenge_results (user_id);

---------------------------------------------------------------- row security and grants

do $$
declare t text;
begin
  foreach t in array array['profiles','event_types','events','snapshots','awards','groups','group_members',
                           'group_invites','invite_attempts','group_challenges','challenge_results'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('alter table public.%I force row level security', t);
    execute format('revoke all on table public.%I from public, anon, authenticated', t);
  end loop;
end $$;
revoke all on sequence public.invite_attempts_id_seq from public, anon, authenticated;

-- user_id is updatable only so that a normal upsert works; the policy pins it to the caller.
grant select, insert (user_id, alias, share_scores, settings), update (user_id, alias, share_scores, settings)
  on public.profiles to authenticated;
grant select on public.event_types, public.events, public.snapshots, public.awards, public.groups,
  public.group_members, public.group_challenges, public.challenge_results to authenticated;
-- token_hash and used_by are deliberately not readable.
grant select (id, group_id, created_by, created_at, expires_at, revoked_at, used_at)
  on public.group_invites to authenticated;
-- invite_attempts: no client access.

drop policy if exists profiles_select on public.profiles;
create policy profiles_select on public.profiles for select to authenticated
  using (user_id = (select auth.uid()));
drop policy if exists profiles_insert on public.profiles;
create policy profiles_insert on public.profiles for insert to authenticated
  with check (user_id = (select auth.uid()));
drop policy if exists profiles_update on public.profiles;
create policy profiles_update on public.profiles for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

drop policy if exists event_types_select on public.event_types;
create policy event_types_select on public.event_types for select to authenticated using (true);
drop policy if exists events_select on public.events;
create policy events_select on public.events for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists snapshots_select on public.snapshots;
create policy snapshots_select on public.snapshots for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists awards_select on public.awards;
create policy awards_select on public.awards for select to authenticated using (user_id = (select auth.uid()));

-- Own membership only. Because this policy never looks at another table, the group policies
-- below can read group_members without recursion.
drop policy if exists group_members_select on public.group_members;
create policy group_members_select on public.group_members for select to authenticated
  using (user_id = (select auth.uid()));
drop policy if exists groups_select on public.groups;
create policy groups_select on public.groups for select to authenticated
  using (id in (select m.group_id from public.group_members m where m.user_id = (select auth.uid())));
drop policy if exists group_challenges_select on public.group_challenges;
create policy group_challenges_select on public.group_challenges for select to authenticated
  using (group_id in (select m.group_id from public.group_members m where m.user_id = (select auth.uid())));
drop policy if exists group_invites_select on public.group_invites;
create policy group_invites_select on public.group_invites for select to authenticated
  using (created_by = (select auth.uid()));
drop policy if exists challenge_results_select on public.challenge_results;
create policy challenge_results_select on public.challenge_results for select to authenticated
  using (user_id = (select auth.uid()));

--------------------------------------------------------------------- internal helpers
-- Lock order everywhere: caller (advisory) -> group row -> anything inside the group.

create or replace function diq_private.require_user(p_lock boolean default false) returns uuid
language plpgsql set search_path = '' as $$
declare uid uuid := auth.uid();
begin
  if uid is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  if p_lock then
    perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('diamond-iq:' || uid::text, 0));
  end if;
  return uid;
end $$;

-- A week key is the ISO date of the Saturday that starts the week. NULL when invalid.
create or replace function diq_private.parse_week(p text) returns date
language plpgsql immutable set search_path = '' as $$
declare d date;
begin
  if p is null or p !~ '^20[0-9]{2}-[0-9]{2}-[0-9]{2}$' then return null; end if;
  d := pg_catalog.make_date(substr(p, 1, 4)::int, substr(p, 6, 2)::int, substr(p, 9, 2)::int);
  if extract(isodow from d) <> 6 then return null; end if;
  return d;
exception when data_exception then
  return null;
end $$;

-- Players choose their own zone and Saturday start time, so a week may start anywhere from
-- Saturday 00:00 at UTC+14 to Saturday 24:00 at UTC-12, and lasts seven days.
create or replace function diq_private.week_contains(p_week date, p_at timestamptz) returns boolean
language sql immutable set search_path = '' as $$
  select p_at >= (p_week::timestamp at time zone 'UTC') - interval '14 hours'
     and p_at <  (p_week::timestamp at time zone 'UTC') + interval '7 days 36 hours'
$$;

-- Locks the group and confirms the caller's role. Missing group and non-member look the same.
create or replace function diq_private.lock_group(p_uid uuid, p_group uuid, p_owner boolean) returns void
language plpgsql set search_path = '' as $$
declare r text;
begin
  perform 1 from public.groups g where g.id = p_group for update;
  select m.role into r from public.group_members m where m.group_id = p_group and m.user_id = p_uid;
  if r is null then
    raise exception 'group_not_found' using errcode = '42501';
  end if;
  if p_owner and r <> 'owner' then
    raise exception 'owner_only' using errcode = '42501';
  end if;
end $$;

-- However a membership ends (leave, removal, account deletion in the dashboard), withdraw that
-- person's invites, pass ownership to the longest-standing member, or delete the empty group.
create or replace function diq_private.after_member_delete() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.groups g where g.id = old.group_id) then
    return null; -- the whole group is being deleted
  end if;
  delete from public.group_invites i where i.group_id = old.group_id and i.created_by = old.user_id;
  if old.role = 'owner' then
    update public.group_members m set role = 'owner'
     where m.id = (select x.id from public.group_members x where x.group_id = old.group_id
                   order by x.joined_at, x.id limit 1);
    if not found then
      delete from public.groups g where g.id = old.group_id;
    end if;
  end if;
  return null;
end $$;
drop trigger if exists group_members_after_delete on public.group_members;
create trigger group_members_after_delete after delete on public.group_members
  for each row execute function diq_private.after_member_delete();

create or replace function diq_private.reject_change() returns trigger
language plpgsql set search_path = '' as $$
begin
  raise exception 'events_are_immutable' using errcode = '42501';
end $$;
drop trigger if exists events_immutable on public.events;
create trigger events_immutable before update on public.events
  for each row execute function diq_private.reject_change();

create or replace function diq_private.touch() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;
drop trigger if exists profiles_touch on public.profiles;
create trigger profiles_touch before update on public.profiles
  for each row execute function diq_private.touch();

-------------------------------------------------------------------------- sync functions

create or replace function public.push_events(p_events jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := diq_private.require_user(true);
  item jsonb; idx integer := -1; stored bigint; reason text;
  v_id uuid; v_type public.event_types; v_subject text; v_at timestamptz; v_week date; v_payload jsonb;
  v_key text; v_day date;
  accepted jsonb := '[]'; duplicates jsonb := '[]'; rejected jsonb := '[]'; awarded jsonb := '[]';
begin
  if p_events is null or jsonb_typeof(p_events) <> 'array' or jsonb_array_length(p_events) > 200 then
    raise exception 'events_must_be_array_max_200' using errcode = '22023';
  end if;
  select count(*) into stored from public.events e where e.user_id = uid;

  for item in select value from jsonb_array_elements(p_events) loop
    idx := idx + 1;
    reason := null; v_type := null; v_at := null; v_id := null;
    if jsonb_typeof(item) <> 'object' then
      reason := 'invalid_event';
    elsif coalesce(item->>'event_id', '') !~ '^[0-9A-Fa-f]{8}(-[0-9A-Fa-f]{4}){3}-[0-9A-Fa-f]{12}$' then
      reason := 'invalid_event_id';
    else
      v_id := (item->>'event_id')::uuid;
      v_subject := item->>'subject';
      v_payload := coalesce(nullif(item->'payload', 'null'::jsonb), '{}'::jsonb);
      v_week := diq_private.parse_week(item->>'week_key');
      select * into v_type from public.event_types t where t.type = item->>'type';
      begin
        if item->>'occurred_at' ~ '^20[0-9]{2}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}(\.[0-9]{1,6})?(Z|[+-][0-9]{2}:[0-9]{2})$' then
          v_at := (item->>'occurred_at')::timestamptz;
        end if;
      exception when data_exception then v_at := null;
      end;
      if exists (select 1 from public.events e where e.user_id = uid and e.event_id = v_id) then
        -- First write wins. Reported as accepted so the client can clear its queue.
        accepted := accepted || to_jsonb(v_id);
        duplicates := duplicates || to_jsonb(v_id);
        continue;
      end if;
      reason := case
        when v_type.type is null then 'unknown_type'
        when v_subject is null and v_type.xp > 0 then 'invalid_subject'
        when char_length(v_subject) > 80 or v_subject !~ '^[a-z0-9]+(-[a-z0-9]+)*$' then 'invalid_subject'
        when v_at is null then 'invalid_occurred_at'
        when v_at > now() + interval '10 minutes' then 'occurred_in_future'
        when v_week is null or not diq_private.week_contains(v_week, v_at) then 'invalid_week_key'
        when jsonb_typeof(v_payload) <> 'object' or octet_length(v_payload::text) > 2048 then 'invalid_payload'
        when stored >= 40000 then 'quota_exceeded'
      end;
    end if;
    if reason is not null then
      rejected := rejected || jsonb_build_object('index', idx, 'event_id', v_id, 'reason', reason);
      continue;
    end if;

    insert into public.events (user_id, event_id, type, subject, occurred_at, week_key, payload)
    values (uid, v_id, v_type.type, v_subject, v_at, v_week, v_payload);
    stored := stored + 1;
    accepted := accepted || to_jsonb(v_id);

    -- XP comes only from event_types. Late uploads count for up to 90 days.
    v_day := (v_at at time zone 'UTC')::date;
    if v_type.xp > 0 and v_at > now() - interval '90 days'
       and (select count(*) from public.awards a
            where a.user_id = uid and a.type = v_type.type and a.award_day = v_day) < v_type.daily_cap then
      v_key := v_type.type || ':' || v_subject || case when v_type.repeat_daily then ':' || v_day::text else '' end;
      insert into public.awards (user_id, award_key, event_id, type, week_key, award_day, xp)
      values (uid, v_key, v_id, v_type.type, v_week, v_day, v_type.xp)
      on conflict (user_id, award_key) do nothing;
      if found then
        awarded := awarded || jsonb_build_object('award_key', v_key, 'event_id', v_id, 'type', v_type.type,
                                                 'week_key', v_week, 'xp', v_type.xp);
      end if;
    end if;
  end loop;
  return jsonb_build_object('accepted', accepted, 'duplicates', duplicates, 'rejected', rejected, 'awards', awarded);
end $$;

create or replace function public.save_snapshot(p_key text, p_expected_revision integer, p_body jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare uid uuid := diq_private.require_user(true); cur public.snapshots;
begin
  if p_key is null or char_length(p_key) > 64 or p_key !~ '^[a-z0-9]+([-_][a-z0-9]+)*$' then
    raise exception 'invalid_key' using errcode = '22023';
  end if;
  if p_expected_revision is null or p_expected_revision < 0 then
    raise exception 'invalid_revision' using errcode = '22023';
  end if;
  if p_body is null or octet_length(p_body::text) > 524288 then
    raise exception 'invalid_body' using errcode = '22023';
  end if;
  select * into cur from public.snapshots s where s.user_id = uid and s.key = p_key;
  if cur.revision is null and p_expected_revision = 0 then
    if (select count(*) from public.snapshots s where s.user_id = uid) >= 16 then
      raise exception 'too_many_snapshots' using errcode = '54000';
    end if;
    insert into public.snapshots (user_id, key, revision, body) values (uid, p_key, 1, p_body) returning * into cur;
  elsif cur.revision = p_expected_revision then
    update public.snapshots s set revision = s.revision + 1, body = p_body, updated_at = now()
     where s.user_id = uid and s.key = p_key returning * into cur;
  elsif cur.revision = p_expected_revision + 1 and cur.body = p_body then
    null; -- a retry of a save whose reply was lost
  else
    return jsonb_build_object('ok', false, 'error', 'stale_revision', 'revision', coalesce(cur.revision, 0),
                              'body', cur.body, 'updated_at', cur.updated_at);
  end if;
  return jsonb_build_object('ok', true, 'revision', cur.revision, 'updated_at', cur.updated_at);
end $$;

-------------------------------------------------------------------------- group functions

create or replace function public.create_group(p_name text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare uid uuid := diq_private.require_user(true); g uuid; m uuid;
begin
  if (select count(*) from public.group_members x where x.user_id = uid) >= 5 then
    raise exception 'too_many_groups' using errcode = '54000';
  end if;
  insert into public.groups (name) values (btrim(p_name)) returning id into g;
  insert into public.group_members (group_id, user_id, role) values (g, uid, 'owner') returning id into m;
  return jsonb_build_object('group_id', g, 'name', btrim(p_name), 'member_id', m, 'role', 'owner');
end $$;

create or replace function public.create_invite(p_group_id uuid, p_hours integer default 72) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare uid uuid := diq_private.require_user(); tok text; inv public.group_invites;
begin
  if p_hours is null or p_hours not between 1 and 168 then
    raise exception 'invalid_hours' using errcode = '22023';
  end if;
  perform diq_private.lock_group(uid, p_group_id, true);
  if (select count(*) from public.group_invites i where i.group_id = p_group_id
        and i.used_at is null and i.revoked_at is null and i.expires_at > now()) >= 10 then
    raise exception 'too_many_invites' using errcode = '54000';
  end if;
  delete from public.group_invites i where i.group_id = p_group_id and i.expires_at < now() - interval '30 days';
  -- 32 bytes hashed from 488 strong random bits (gen_random_uuid uses the server's CSPRNG).
  -- This avoids depending on where pgcrypto is installed.
  tok := rtrim(translate(encode(sha256(
           uuid_send(gen_random_uuid()) || uuid_send(gen_random_uuid()) ||
           uuid_send(gen_random_uuid()) || uuid_send(gen_random_uuid())), 'base64'), '+/', '-_'), '=');
  insert into public.group_invites (group_id, created_by, token_hash, expires_at)
  values (p_group_id, uid, sha256(convert_to(tok, 'UTF8')), now() + make_interval(hours => p_hours))
  returning * into inv;
  return jsonb_build_object('invite_id', inv.id, 'token', tok, 'expires_at', inv.expires_at);
end $$;

-- Failures are returned, not raised: an exception would roll back the attempt counter.
create or replace function public.redeem_invite(p_token text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := diq_private.require_user(true);
  h bytea; gid uuid; inv public.group_invites; mem public.group_members; gname text; joined boolean := false;
begin
  delete from public.invite_attempts a where a.user_id = uid and a.attempted_at < now() - interval '1 day';
  if (select count(*) from public.invite_attempts a
      where a.user_id = uid and a.attempted_at > now() - interval '15 minutes') >= 10 then
    return jsonb_build_object('ok', false, 'error', 'rate_limited');
  end if;
  insert into public.invite_attempts (user_id) values (uid);

  if p_token is null or p_token !~ '^[A-Za-z0-9_-]{43}$' then
    return jsonb_build_object('ok', false, 'error', 'invalid_invite');
  end if;
  h := sha256(convert_to(p_token, 'UTF8'));
  select i.group_id into gid from public.group_invites i where i.token_hash = h;
  select g.name into gname from public.groups g where g.id = gid for update;
  select * into inv from public.group_invites i where i.token_hash = h for update;
  select * into mem from public.group_members m where m.group_id = gid and m.user_id = uid;

  if inv.id is null
     or (inv.used_at is not null and (inv.used_by is distinct from uid or mem.id is null))
     or (inv.used_at is null and (inv.revoked_at is not null or inv.expires_at <= now())) then
    return jsonb_build_object('ok', false, 'error', 'invalid_invite');
  end if;
  if mem.id is null then
    if (select count(*) from public.group_members m where m.group_id = gid) >= 6 then
      return jsonb_build_object('ok', false, 'error', 'group_full');
    end if;
    if (select count(*) from public.group_members m where m.user_id = uid) >= 5 then
      return jsonb_build_object('ok', false, 'error', 'too_many_groups');
    end if;
    insert into public.group_members (group_id, user_id, role) values (gid, uid, 'member') returning * into mem;
    update public.group_invites i set used_at = now(), used_by = uid where i.id = inv.id;
    joined := true;
  end if;
  return jsonb_build_object('ok', true, 'group_id', gid, 'name', gname, 'member_id', mem.id,
                            'already_member', not joined);
end $$;

create or replace function public.revoke_invite(p_invite_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare uid uuid := diq_private.require_user(); gid uuid; n integer;
begin
  select i.group_id into gid from public.group_invites i where i.id = p_invite_id;
  perform diq_private.lock_group(uid, gid, true);
  update public.group_invites i set revoked_at = now()
   where i.id = p_invite_id and i.used_at is null and i.revoked_at is null;
  get diagnostics n = row_count;
  return jsonb_build_object('ok', true, 'revoked', n = 1);
end $$;

create or replace function public.leave_group(p_group_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare uid uuid := diq_private.require_user(true);
begin
  perform diq_private.lock_group(uid, p_group_id, false);
  delete from public.group_members m where m.group_id = p_group_id and m.user_id = uid;
  return jsonb_build_object('ok', true, 'group_deleted',
    not exists (select 1 from public.groups g where g.id = p_group_id));
end $$;

create or replace function public.remove_member(p_group_id uuid, p_member_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare uid uuid := diq_private.require_user(); n integer;
begin
  perform diq_private.lock_group(uid, p_group_id, true);
  delete from public.group_members m
   where m.group_id = p_group_id and m.id = p_member_id and m.user_id <> uid;
  get diagnostics n = row_count;
  if n = 0 then
    raise exception 'member_not_found' using errcode = '22023';
  end if;
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.delete_group(p_group_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare uid uuid := diq_private.require_user();
begin
  perform diq_private.lock_group(uid, p_group_id, true);
  delete from public.groups g where g.id = p_group_id;
  return jsonb_build_object('ok', true);
end $$;

-- Owner only, so that a member who does not share scores can still be removed. The alias of
-- such a member stays hidden.
create or replace function public.list_group_members(p_group_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare uid uuid := diq_private.require_user();
begin
  perform diq_private.lock_group(uid, p_group_id, true);
  return (
    select jsonb_agg(jsonb_build_object('member_id', m.id, 'is_self', m.user_id = uid, 'role', m.role,
             'alias', case when p.share_scores or m.user_id = uid then p.alias end, 'joined_at', m.joined_at)
           order by m.joined_at, m.id)
    from public.group_members m left join public.profiles p on p.user_id = m.user_id
    where m.group_id = p_group_id);
end $$;

create or replace function public.group_board(p_group_id uuid, p_week_key text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  uid uuid := diq_private.require_user(); wk date := diq_private.parse_week(p_week_key);
  my_role text; gname text; ch public.group_challenges;
begin
  select m.role, g.name into my_role, gname from public.group_members m
    join public.groups g on g.id = m.group_id where m.group_id = p_group_id and m.user_id = uid;
  if my_role is null then
    raise exception 'group_not_found' using errcode = '42501';
  end if;
  if wk is null then
    raise exception 'invalid_week_key' using errcode = '22023';
  end if;
  select * into ch from public.group_challenges c where c.group_id = p_group_id and c.week_key = wk;
  return jsonb_build_object(
    'group_id', p_group_id, 'name', gname, 'my_role', my_role, 'week_key', wk,
    'challenge', case when ch.id is not null then
      jsonb_build_object('challenge_id', ch.id, 'pool_ids', to_jsonb(ch.pool_ids)) end,
    'members', (
      select jsonb_agg(jsonb_build_object('member_id', r.id, 'is_self', r.is_self, 'alias', r.alias,
               'weekly_xp', r.weekly, 'all_time_xp', r.total, 'challenge_score', r.score)
             order by r.weekly desc, r.total desc, r.alias, r.id)
      from (
        select m.id, m.user_id = uid as is_self, p.alias, x.weekly, x.total,
          (select c.score from public.challenge_results c where c.challenge_id = ch.id and c.user_id = m.user_id) as score
        from public.group_members m
        left join public.profiles p on p.user_id = m.user_id
        cross join lateral (
          select coalesce(sum(a.xp) filter (where a.week_key = wk), 0) as weekly, coalesce(sum(a.xp), 0) as total
          from public.awards a where a.user_id = m.user_id) x
        where m.group_id = p_group_id and (m.user_id = uid or p.share_scores)) r));
end $$;

-- Any member can open the week's shared challenge. The first one wins and cannot be changed.
create or replace function public.open_group_challenge(p_group_id uuid, p_week_key text, p_pool_ids text[]) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := diq_private.require_user(); wk date := diq_private.parse_week(p_week_key);
  ch public.group_challenges; made boolean := false;
begin
  perform diq_private.lock_group(uid, p_group_id, false);
  if wk is null or not diq_private.week_contains(wk, now()) then
    raise exception 'invalid_week_key' using errcode = '22023';
  end if;
  select * into ch from public.group_challenges c where c.group_id = p_group_id and c.week_key = wk;
  if ch.id is null then
    if p_pool_ids is null or cardinality(p_pool_ids) not between 1 and 20
       or exists (select 1 from unnest(p_pool_ids) x
                  where x is null or char_length(x) > 80 or x !~ '^[a-z0-9]+(-[a-z0-9]+)*$')
       or (select count(distinct x) from unnest(p_pool_ids) x) <> cardinality(p_pool_ids) then
      raise exception 'invalid_pool' using errcode = '22023';
    end if;
    insert into public.group_challenges (group_id, week_key, pool_ids) values (p_group_id, wk, p_pool_ids)
    returning * into ch;
    made := true;
  end if;
  return jsonb_build_object('challenge_id', ch.id, 'week_key', ch.week_key, 'pool_ids', to_jsonb(ch.pool_ids),
                            'created', made);
end $$;

-- p_credits maps every pool id to 0, 0.5 or 1. The server computes the 0-100 score.
create or replace function public.submit_challenge_result(p_challenge_id uuid, p_credits jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := diq_private.require_user(); gid uuid; ch public.group_challenges;
  v_score integer; n integer; res public.challenge_results;
begin
  select c.group_id into gid from public.group_challenges c where c.id = p_challenge_id;
  perform diq_private.lock_group(uid, gid, false);
  select * into ch from public.group_challenges c where c.id = p_challenge_id;
  select * into res from public.challenge_results r where r.challenge_id = p_challenge_id and r.user_id = uid;
  if res.user_id is not null then
    return jsonb_build_object('ok', true, 'score', res.score, 'recorded', false);
  end if;
  if not diq_private.week_contains(ch.week_key, now()) then
    raise exception 'challenge_closed' using errcode = '22023';
  end if;
  if p_credits is null or jsonb_typeof(p_credits) <> 'object' then
    raise exception 'invalid_credits' using errcode = '22023';
  end if;
  select count(*) into n from jsonb_each(p_credits) e
   where e.key = any (ch.pool_ids) and e.value in ('0'::jsonb, '0.5'::jsonb, '1'::jsonb);
  if n <> cardinality(ch.pool_ids) or n <> (select count(*) from jsonb_object_keys(p_credits)) then
    raise exception 'invalid_credits' using errcode = '22023';
  end if;
  select round(100 * sum((e.value #>> '{}')::numeric) / n) into v_score from jsonb_each(p_credits) e;
  insert into public.challenge_results (challenge_id, group_id, user_id, score) values (p_challenge_id, gid, uid, v_score);
  return jsonb_build_object('ok', true, 'score', v_score, 'recorded', true);
end $$;

------------------------------------------------------------------------ export and delete

create or replace function public.export_my_data() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare uid uuid := diq_private.require_user();
begin
  return jsonb_build_object(
    'format', 'diamond-iq-cloud-export', 'version', 1, 'exported_at', now(),
    'profile', (select to_jsonb(p) - 'user_id' from public.profiles p where p.user_id = uid),
    'events', (select coalesce(jsonb_agg(to_jsonb(e) - 'user_id' order by e.occurred_at, e.event_id), '[]') from public.events e where e.user_id = uid),
    'snapshots', (select coalesce(jsonb_agg(to_jsonb(s) - 'user_id' order by s.key), '[]') from public.snapshots s where s.user_id = uid),
    'awards', (select coalesce(jsonb_agg(to_jsonb(a) - 'user_id' order by a.awarded_at, a.award_key), '[]') from public.awards a where a.user_id = uid),
    'groups', (select coalesce(jsonb_agg(jsonb_build_object('group_id', g.id, 'name', g.name, 'role', m.role, 'member_id', m.id, 'joined_at', m.joined_at) order by m.joined_at, g.id), '[]')
               from public.group_members m join public.groups g on g.id = m.group_id where m.user_id = uid),
    'challenge_results', (select coalesce(jsonb_agg(jsonb_build_object('challenge_id', r.challenge_id, 'group_id', r.group_id, 'week_key', c.week_key, 'score', r.score, 'submitted_at', r.submitted_at) order by r.submitted_at), '[]')
               from public.challenge_results r join public.group_challenges c on c.id = r.challenge_id where r.user_id = uid),
    'invites_created', (select coalesce(jsonb_agg(jsonb_build_object('invite_id', i.id, 'group_id', i.group_id, 'created_at', i.created_at, 'expires_at', i.expires_at, 'revoked_at', i.revoked_at, 'used_at', i.used_at) order by i.created_at), '[]')
               from public.group_invites i where i.created_by = uid),
    'invite_attempts', (select coalesce(jsonb_agg(a.attempted_at order by a.id), '[]') from public.invite_attempts a where a.user_id = uid));
end $$;

-- Removes every app row for the caller. The sign-in record in auth.users is separate.
create or replace function public.delete_my_account_data() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare uid uuid := diq_private.require_user(true); gid uuid; left_n integer := 0; gone_n integer := 0;
begin
  for gid in select m.group_id from public.group_members m where m.user_id = uid order by m.group_id loop
    perform 1 from public.groups g where g.id = gid for update;
    delete from public.group_members m where m.group_id = gid and m.user_id = uid;
    if exists (select 1 from public.groups g where g.id = gid) then left_n := left_n + 1; else gone_n := gone_n + 1; end if;
  end loop;
  update public.group_invites i set used_by = null where i.used_by = uid;
  delete from public.invite_attempts a where a.user_id = uid;
  delete from public.awards a where a.user_id = uid;
  delete from public.events e where e.user_id = uid;
  delete from public.snapshots s where s.user_id = uid;
  delete from public.profiles p where p.user_id = uid;
  return jsonb_build_object('ok', true, 'groups_left', left_n, 'groups_deleted', gone_n);
end $$;

------------------------------------------------------------------------- execute grants

do $$
declare f text;
begin
  foreach f in array array[
    'public.push_events(jsonb)', 'public.save_snapshot(text,integer,jsonb)', 'public.create_group(text)',
    'public.create_invite(uuid,integer)', 'public.redeem_invite(text)', 'public.revoke_invite(uuid)',
    'public.leave_group(uuid)', 'public.remove_member(uuid,uuid)', 'public.delete_group(uuid)',
    'public.list_group_members(uuid)', 'public.group_board(uuid,text)',
    'public.open_group_challenge(uuid,text,text[])', 'public.submit_challenge_result(uuid,jsonb)',
    'public.export_my_data()', 'public.delete_my_account_data()'] loop
    execute 'revoke all on function ' || f || ' from public, anon, authenticated';
    execute 'grant execute on function ' || f || ' to authenticated';
  end loop;
end $$;
revoke all on all functions in schema diq_private from public, anon, authenticated;

commit;
