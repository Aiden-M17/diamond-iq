# Database: optional sync and private groups

Solo mode never touches this. The database is for players who opt in to cross-device saves or a
private group. Everything is in `supabase/migrations/0001_init.sql`.

## Apply it

1. Open the Supabase project, then **SQL Editor → New query**.
2. Paste the whole of `supabase/migrations/0001_init.sql` and press **Run**. Keep the default
   `postgres` role. The editor may warn about destructive statements; those are the
   `drop policy if exists` / `drop trigger if exists` lines that make a second run safe.
3. Expect "Success. No rows returned". It is one transaction, so an error means nothing changed.
   Running it again is safe and keeps player data, but does not alter tables that already exist:
   later schema changes need a new numbered migration.
4. **Database → Advisors → Security** should list no table without row security. A notice that
   `invite_attempts` has RLS but no policy is intended (no client may read it). Notices that signed-in
   users can run the `security definer` functions are also intended.
5. In **Project Settings → API**, expose only `public` (never `diq_private`). In **Authentication**,
   leave anonymous sign-ins off.

The client needs only the project URL and publishable key. Never put the service-role key, which
bypasses every rule here, in the app or repository.

## Test it

    scripts/test-db.sh

Needs local PostgreSQL 15+ server binaries (`PG_BIN=/path/to/bin` if not under
`/usr/lib/postgresql`). It creates a private cluster with no network port, imitates Supabase's roles
and risky default grants, applies the migration twice, runs the tests, then removes only that cluster.
It exits non-zero on any failure. To prove the tests can fail, break something on purpose:

    echo "alter policy events_select on public.events using (true);" > /tmp/break.sql
    scripts/test-db.sh --mutate /tmp/break.sql   # must report failures

## Tables

Row security is enabled and forced on all of them. `anon` has no access to anything.

| Table | Contents | What a signed-in player can do directly |
| --- | --- | --- |
| `profiles` | alias (2–24), `share_scores` (default false), `settings` (object, 8 KB) | read, insert, update own row |
| `event_types` | XP amounts and daily caps | read |
| `events` | immutable history, 2 KB payload, 40,000 per player | read own |
| `snapshots` | client state with a revision, 512 KB each, 16 keys | read own |
| `awards` | XP ledger, one row per award key | read own |
| `groups` | id and name | read groups they belong to |
| `group_members` | role and an opaque `id` | read **own** membership only |
| `group_invites` | hash, expiry, status | read ones they created, without `token_hash` / `used_by` |
| `group_challenges` | one item pool per group per week | read for own groups |
| `challenge_results` | one 0–100 score per member per challenge | read own |
| `invite_attempts` | redemption rate limit | nothing |

Name the columns when reading `group_invites` (`id, group_id, created_by, created_at, expires_at,
revoked_at, used_at`); `select('*')` is refused. For the player's groups use
`from('group_members').select('id, role, joined_at, groups(id, name)')`.

An alias or group name may not contain `< > @ / \`, control characters or invisible characters, and
may not start or end with a space.

## Rules shared by client and server

**Week key.** The ISO date (`YYYY-MM-DD`) of the Saturday that starts the player's week, in their own
zone. Before the start time on a Saturday, it is the previous Saturday. The server requires a real
Saturday and an `occurred_at` that fits that week in some time zone.

**XP.** The server decides it. Anything XP-like in an event is ignored.

| Type | XP | Earning events per day | Award key |
| --- | --- | --- | --- |
| `lesson_completed` | 40 | 5 | `lesson_completed:<subject>`, once ever |
| `review_completed` | 20 | 2 | `review_completed:<subject>:<UTC date>`, once per day |
| `challenge_passed` | 60 | 3 | `challenge_passed:<subject>`, once ever |
| `assessment_completed` | 100 | 1 | `assessment_completed:<subject>`, once ever |
| `attempt_recorded`, `lesson_skipped`, `lesson_abandoned` | 0 | – | none |

Days are UTC days of `occurred_at`. Events up to 90 days old can still earn XP; older ones are stored
without it. An event over the cap is stored and earns nothing, even if uploaded again. Adding an event
type needs a new migration.

**This is friendly competition.** Lesson content and answers ship in the public site and are
inspectable. The server limits how much and how often XP is earned and rejects arbitrary numbers, but
it trusts the client that a lesson was completed or a challenge answer earned its credit. A player
with developer tools can claim capped XP. Do not attach prizes to it or present it as verified.

## Functions

All are `rpc(name, args)` calls that need a signed-in user. Times are ISO strings. The names below are
the exact argument names.

### Sync

`push_events(p_events jsonb)` – array of at most 200. Safe to repeat.

    // each event; subject is required for the four XP types, optional otherwise; payload is optional
    { event_id: uuid, type: string, subject: 'lower-case-slug', // max 80
      occurred_at: '2026-03-07T13:00:00.000Z',                  // zone required, max 6 decimals
      week_key: '2026-03-07', payload: {} }
    // returns
    { accepted: uuid[],    // stored now or earlier: remove from the local queue
      duplicates: uuid[],  // the subset already stored; the first version is kept
      rejected: [{ index, event_id: uuid | null, reason }],
      awards: [{ award_key, event_id, type, week_key, xp }] } // new awards only

Reasons: `invalid_event`, `invalid_event_id`, `unknown_type`, `invalid_subject`,
`invalid_occurred_at`, `occurred_in_future` (more than 10 minutes; the device clock is wrong, retry
later), `invalid_week_key`, `invalid_payload`, `quota_exceeded`. A bad event never blocks the others.

`save_snapshot(p_key text, p_expected_revision int, p_body jsonb)` – use revision 0 to create.

    { ok: true, revision, updated_at }
    { ok: false, error: 'stale_revision', revision, body, updated_at } // merge into body, retry with revision
    // revision 0 and body null here mean the key does not exist

### Groups

At most 6 members per group, 5 groups per player and 10 open invites per group.

| Call | Who | Returns |
| --- | --- | --- |
| `create_group(p_name text)` | anyone signed in | `{ group_id, name, member_id, role }` |
| `create_invite(p_group_id uuid, p_hours int = 72)` | owner, 1–168 h | `{ invite_id, token, expires_at }` |
| `redeem_invite(p_token text)` | anyone signed in | see below |
| `revoke_invite(p_invite_id uuid)` | owner | `{ ok, revoked }` (`false`: already used or revoked) |
| `list_group_members(p_group_id uuid)` | owner | `[{ member_id, is_self, role, alias \| null, joined_at }]` |
| `remove_member(p_group_id uuid, p_member_id uuid)` | owner, not self | `{ ok }` |
| `leave_group(p_group_id uuid)` | member | `{ ok, group_deleted }` |
| `delete_group(p_group_id uuid)` | owner | `{ ok }` |
| `group_board(p_group_id uuid, p_week_key text)` | member | see below |
| `open_group_challenge(p_group_id uuid, p_week_key text, p_pool_ids text[])` | member | `{ challenge_id, week_key, pool_ids, created }` |
| `submit_challenge_result(p_challenge_id uuid, p_credits jsonb)` | member | `{ ok, score, recorded }` |

- **Invites.** `token` is 43 URL-safe characters and is returned once; only its SHA-256 is stored. Put
  it in the URL fragment and remove it from the address bar on redemption.
- **`redeem_invite`** returns `{ ok: true, group_id, name, member_id, already_member }` or
  `{ ok: false, error }`. `invalid_invite` covers unknown, expired, revoked and used alike. The others
  are `group_full`, `too_many_groups` and `rate_limited` (10 attempts per 15 minutes). Failures are
  values, not errors, because an error would undo the attempt counter. No profile is needed first, so
  onboarding can finish afterwards.
- **`group_board`** returns the caller plus members who turned on `share_scores`, highest weekly XP
  first, then all-time XP, then alias. Members with equal XP should be shown as tied.

      { group_id, name, my_role, week_key, challenge: { challenge_id, pool_ids } | null,
        members: [{ member_id, is_self, alias, weekly_xp, all_time_xp, challenge_score | null }] }

  `alias` is null only for a caller with no profile yet. `member_id` differs in every group and is not
  the user id. All-time XP includes XP earned before joining.
- **`list_group_members`** exists so an owner can remove someone who does not share. That person's
  alias is null; show "Private member" and the join date.
- **Challenges.** The first member to open a week's challenge fixes its 1–20 item ids; later calls
  return the same pool. It accepts results only during that week. `p_credits` must map every pool id to
  `0`, `0.5` or `1`, and the server computes the score. The first result stands; a repeat returns it
  with `recorded: false`. Leaving a group removes the player's results there.
- **Owner leaves.** The longest-standing member becomes owner and the old owner's invites are
  withdrawn. If nobody is left, the group is deleted.

### Export and deletion

- `export_my_data()` → `{ format, version, exported_at, profile | null, events, snapshots, awards,
  groups, challenge_results, invites_created, invite_attempts }`, only the caller's own data and no
  tokens.
- `delete_my_account_data()` → `{ ok, groups_left, groups_deleted }`. Removes every app row for the
  caller. It does **not** remove the sign-in record: a publishable key cannot do that. Sign out
  straight afterwards. The project owner can remove the login under **Authentication → Users**, which
  also cleans up any app rows.

### Errors

Raised errors arrive as `error.message` with a stable code: `not_authenticated`, `group_not_found`
(also when the caller is not a member), `owner_only`, `member_not_found`, `invalid_hours`,
`too_many_invites`, `too_many_groups`, `invalid_key`, `invalid_revision`, `invalid_body`,
`too_many_snapshots`, `events_must_be_array_max_200`, `invalid_week_key`, `invalid_pool`,
`invalid_credits`, `challenge_closed`. A bad alias or group name arrives as a check-constraint error
(`error.code` 23514), so validate it in the form first.

## Not covered by the local tests

Check these on a real project, with synthetic accounts only: the SQL Editor run itself, OAuth sign-in
and tokens, PostgREST's error mapping and nested selects, API exposure settings, service time limits on
very large exports, and Free-plan pausing or storage limits. Until isolation has been checked there with two players and an
outsider, keep team features off in public production.
