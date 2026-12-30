import { deleteDB } from 'idb'
import { useSyncExternalStore } from 'react'
import { callbackUrl, cloud, cloudConfigured, sync } from '../storage/cloud.ts'
import type { Store } from '../storage/store.ts'

export type Account = { ready: boolean; user: string | null; email: string | null; status: 'idle' | 'syncing' | 'synced' | 'error'; at: number | null; error: string | null }
let state: Account = { ready: !cloudConfigured, user: null, email: null, status: 'idle', at: null, error: null }; const subs = new Set<() => void>()
const emit = (p: Partial<Account>) => { state = { ...state, ...p }; subs.forEach(f => f()) }
export const useAccount = () => useSyncExternalStore(f => { subs.add(f); return () => { subs.delete(f) } }, () => state)
/** Which local database is open. A signed-in player's scope is only used after they turn sync on. */
const SCOPE = 'diamond-iq-scope'
export const savedScope = () => { try { return localStorage.getItem(SCOPE) ?? 'local' } catch { return 'local' } }
const setScope = (s: string) => { try { if (s === 'local') localStorage.removeItem(SCOPE); else localStorage.setItem(SCOPE, s) } catch { /* storage blocked: the app already warns */ } }
let timer: ReturnType<typeof setTimeout> | undefined; let dirty = false
export async function syncNow(store: Store) { if (!state.user || store.state.scope !== state.user || !navigator.onLine) return; emit({ status: 'syncing', error: null }); try { let r; do { dirty = false; r = await sync(store); store.ensurePlan(); await store.settled() } while (dirty && navigator.onLine); emit({ status: 'synced', at: Date.now(), error: r.rejected ? 'Some older activity was not accepted by the server. It is still saved on this device.' : null }) } catch (e) { emit({ status: 'error', error: e instanceof Error && e.message === 'account_data_deleted' ? 'Your account data was deleted on another device, so nothing is being sent from here. Your copy on this device is still here. Export it in Settings if you want it, then sign out.' : 'Could not sync. Your progress is saved on this device and will be sent later.' }) } }
export function startSync(store: Store) {
  if (!cloudConfigured) return; const soon = () => { clearTimeout(timer); timer = setTimeout(() => void syncNow(store), 4000) }; store.onLocalChange = () => { if (state.status === 'syncing') dirty = true; else soon() }
  addEventListener('online', soon); document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') soon() })
  void cloud().then(db => { db.auth.onAuthStateChange((_e, s) => { const user = s?.user.id ?? null; const was = state.user; emit({ ready: true, user, email: s?.user.email ?? null }); if (user && user !== was && store.state.scope === user) setTimeout(() => void syncNow(store), 0) }) }).catch(() => emit({ ready: true, error: 'Sign-in is not available right now. The app still works on this device.' }))
}
export async function signIn() { const db = await cloud(); const { error } = await db.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: callbackUrl() } }); if (error) throw error }
/** Moves this device's solo history into the signed-in player's database, then uploads it. */
export async function turnOn(store: Store, include: boolean) {
  const user = state.user; if (!user) return; await store.settled(); const events = store.state.events; const rows = (await store.db?.getAll('kv')) ?? []; const film = include ? await store.filmList() : []; await store.init(user); setScope(user)
  if (include) { await store.mergeEvents(events, false); for (const r of rows) if (store.db && !(await store.db.get('kv', r.key))) await store.db.put('kv', r); await store.reload(); for (const f of film) await store.filmSave(f); await store.settled() }
  await syncNow(store); if (include && !store.state.storageError) await deleteDB('diamond-iq:local').catch(() => {})
}
export async function signOut(store: Store, erase: boolean) { if (store.state.scope !== 'local') { if (!erase) await syncNow(store); const old = store.state.scope; await store.wipe(); setScope('local'); await store.init('local'); await deleteDB(`diamond-iq:${old}`).catch(() => {}) } await (await cloud()).auth.signOut({ scope: 'local' }); emit({ user: null, email: null, status: 'idle', at: null, error: null }) }
