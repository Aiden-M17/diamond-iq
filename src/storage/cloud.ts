import type { SupabaseClient } from '@supabase/supabase-js'
import type { AppEvent } from '../engine/types.ts'
import type { Plan } from '../engine/planner.ts'
import { SYNCED, type Key, type Values } from './keys.ts'
import type { Store } from './store.ts'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined, key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined
export const cloudConfigured = Boolean(url && key)
let client: Promise<SupabaseClient> | null = null
/** The library is downloaded only when cloud features are configured and used. */
export function cloud(): Promise<SupabaseClient> { if (!url || !key) throw new Error('Cloud features are not set up'); client ??= import('@supabase/supabase-js').then(m => m.createClient(url, key, { auth: { flowType: 'pkce', detectSessionInUrl: true, persistSession: true } })); return client }
/** The callback uses the query string, so it cannot collide with hash navigation. */
export const callbackUrl = () => `${location.origin}${import.meta.env.BASE_URL}`

const newest = <T extends { at: string }>(a: T | undefined, b: T | undefined) => (!a ? b : !b ? a : a.at >= b.at ? a : b)
const byId = <T,>(a: readonly T[], b: readonly T[], id: (x: T) => string) => [...new Map([...b, ...a].map(x => [id(x), x])).values()]
type Wrapped = { value: unknown; updatedAt: string }
/** Lists are joined. For single values the later edit wins. A finished or further-along assessment always wins over a shorter one. */
export function mergeValue(k: Key, mine: Wrapped, theirs: Wrapped): Wrapped {
  const later = mine.updatedAt >= theirs.updatedAt ? mine : theirs; const updatedAt = later.updatedAt; const m = mine.value as never, t = theirs.value as never; let value: unknown = later.value
  if (k === 'bookmarks') value = [...new Set([...(t as string[]), ...(m as string[])])]
  if (k === 'takeaways') value = byId<Values['takeaways'][number]>(m, t, x => x.id).sort((a, b) => a.at.localeCompare(b.at))
  if (k === 'history') value = byId<Values['history'][number]>(m, t, x => x.at).sort((a, b) => a.at.localeCompare(b.at)).slice(-104)
  if (k === 'drafts') { const a = m as Values['drafts'], b = t as Values['drafts']; value = Object.fromEntries([...new Set([...Object.keys(a), ...Object.keys(b)])].map(id => [id, newest(a[id], b[id])])) }
  if (k === 'plans') { const a = m as Record<string, Plan>, b = t as Record<string, Plan>; value = Object.fromEntries([...new Set([...Object.keys(a), ...Object.keys(b)])].sort().slice(-12).map(w => [w, !a[w] ? b[w] : !b[w] ? a[w] : a[w].createdAt >= b[w].createdAt ? a[w] : b[w]])) }
  if (k === 'assessment') { const a = m as Values['assessment'], b = t as Values['assessment']; const n = (s: typeof a) => s.entries.filter(e => e.state === 'answered').length; if (a.id === b.id && n(a) !== n(b)) value = n(a) > n(b) ? a : b }
  return { value, updatedAt }
}
const wait = (ms: number) => new Promise(r => setTimeout(r, ms))
async function retry<T>(job: () => Promise<T>): Promise<T> { for (let i = 0; ; i++) try { return await job() } catch (e) { if (i >= 3 || !(e instanceof TypeError || /fetch|network|timeout/i.test(String(e)))) throw e; await wait(600 * 2 ** i + Math.random() * 400) } }
const must = <T,>(r: { data: T | null; error: { message: string } | null }): T => { if (r.error) throw new Error(r.error.message); return r.data as T }

export async function pullEvents(db: SupabaseClient, userId: string): Promise<AppEvent[]> {
  const out: AppEvent[] = []; for (let from = 0; ; from += 1000) { const page = must(await db.from('events').select('event_id,type,subject,occurred_at,week_key,payload').eq('user_id', userId).order('event_id').range(from, from + 999)) as AppEvent[]; out.push(...page.map(e => ({ ...e, subject: e.subject ?? '', occurred_at: new Date(e.occurred_at).toISOString() }))); if (page.length < 1000) return out }
}
export type Preview = { device: number; cloud: number; add: number; upload: number }
export async function previewMerge(local: readonly AppEvent[], userId: string): Promise<Preview> { const remote = await pullEvents(await cloud(), userId); const a = new Set(local.map(e => e.event_id)), b = new Set(remote.map(e => e.event_id)); return { device: a.size, cloud: b.size, add: [...b].filter(x => !a.has(x)).length, upload: [...a].filter(x => !b.has(x)).length } }

let running: Promise<{ rejected: number }> | null = null
export function sync(store: Store): Promise<{ rejected: number }> { running ??= doSync(store).finally(() => { running = null }); return running }
async function doSync(store: Store): Promise<{ rejected: number }> {
  const scope = store.state.scope; const local = store.db; if (scope === 'local' || !local) return { rejected: 0 }; const db = await cloud(); await store.settled(); let rejected = 0
  const same = () => { if (store.state.scope !== scope || store.db !== local) throw new Error('Player changed during sync') }
  const ids = (await local.getAllKeys('pending')) as string[]
  for (let i = 0; i < ids.length; i += 200) {
    const batch = (await Promise.all(ids.slice(i, i + 200).map(id => local.get('events', id)))).filter((e): e is AppEvent => !!e); const send = batch.map(e => ({ ...e, subject: e.subject || undefined }))
    const r = must(await retry(async () => db.rpc('push_events', { p_events: send }))) as { accepted: string[]; rejected: { event_id: string | null; reason: string }[] }; same()
    const drop = [...r.accepted, ...r.rejected.filter(x => x.event_id && x.reason !== 'occurred_in_future').map(x => x.event_id!)]; rejected += r.rejected.length; const tx = local.transaction('pending', 'readwrite'); drop.forEach(id => void tx.store.delete(id)); await tx.done
  }
  const remote = await retry(() => pullEvents(db, scope)); same(); await store.mergeEvents(remote, true)
  for (const k of SYNCED) {
    for (let tries = 0; tries < 4; tries++) {
      const mine = await local.get('kv', k); const known = (await local.get('revisions', k))?.revision ?? 0
      const remoteRow = must(await retry(async () => db.from('snapshots').select('revision,body').eq('key', k).maybeSingle())) as { revision: number; body: Wrapped } | null; same()
      if (!mine && !remoteRow) break
      let next: Wrapped | null = mine ? { value: mine.value, updatedAt: mine.updatedAt } : null
      if (remoteRow && remoteRow.revision !== known) next = next ? mergeValue(k, next, remoteRow.body) : remoteRow.body
      if (next && (!mine || JSON.stringify(next.value) !== JSON.stringify(mine.value))) await local.put('kv', { key: k, ...next })
      if (remoteRow && JSON.stringify(remoteRow.body?.value) === JSON.stringify(next?.value)) { await local.put('revisions', { key: k, revision: remoteRow.revision }); break }
      const saved = must(await retry(async () => db.rpc('save_snapshot', { p_key: k, p_expected_revision: remoteRow?.revision ?? 0, p_body: next }))) as { ok: boolean; revision: number }; same()
      if (saved.ok) { await local.put('revisions', { key: k, revision: saved.revision }); break }
    }
  }
  await store.reload(); return { rejected }
}

export type Board = { group_id: string; name: string; my_role: 'owner' | 'member'; week_key: string; challenge: { challenge_id: string; pool_ids: string[] } | null; members: { member_id: string; is_self: boolean; alias: string | null; weekly_xp: number; all_time_xp: number; challenge_score: number | null }[] }
export type Group = { id: string; role: 'owner' | 'member'; groups: { id: string; name: string } }
const call = async <T,>(fn: string, args: Record<string, unknown> = {}) => must(await (await cloud()).rpc(fn, args)) as T
export const team = {
  list: async () => must(await (await cloud()).from('group_members').select('id, role, joined_at, groups(id, name)')) as unknown as Group[],
  profile: async () => must(await (await cloud()).from('profiles').select('alias, share_scores').maybeSingle()) as { alias: string; share_scores: boolean } | null,
  saveProfile: async (user_id: string, alias: string, share_scores: boolean) => { must(await (await cloud()).from('profiles').upsert({ user_id, alias, share_scores }).select('alias').single()) },
  create: (name: string) => call<{ group_id: string }>('create_group', { p_name: name }), invite: (id: string, hours: number) => call<{ invite_id: string; token: string; expires_at: string }>('create_invite', { p_group_id: id, p_hours: hours }),
  invites: async (id: string) => must(await (await cloud()).from('group_invites').select('id, expires_at').eq('group_id', id).is('used_at', null).is('revoked_at', null).gt('expires_at', new Date().toISOString())) as { id: string; expires_at: string }[],
  redeem: (token: string) => call<{ ok: boolean; error?: string; name?: string; already_member?: boolean }>('redeem_invite', { p_token: token }), revoke: (id: string) => call('revoke_invite', { p_invite_id: id }), leave: (id: string) => call('leave_group', { p_group_id: id }),
  remove: (g: string, m: string) => call('remove_member', { p_group_id: g, p_member_id: m }), destroy: (id: string) => call('delete_group', { p_group_id: id }), members: (id: string) => call<{ member_id: string; is_self: boolean; role: string; alias: string | null; joined_at: string }[]>('list_group_members', { p_group_id: id }),
  board: (id: string, week: string) => call<Board>('group_board', { p_group_id: id, p_week_key: week }), openChallenge: (id: string, week: string, pool: string[]) => call<{ challenge_id: string; pool_ids: string[] }>('open_group_challenge', { p_group_id: id, p_week_key: week, p_pool_ids: pool }), submit: (id: string, credits: Record<string, number>) => call<{ ok: boolean; score: number; recorded: boolean }>('submit_challenge_result', { p_challenge_id: id, p_credits: credits }),
  exportAll: () => call<unknown>('export_my_data'), deleteAll: () => call('delete_my_account_data'),
}
