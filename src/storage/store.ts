import { CONTENT_VERSION } from '../content/schema.ts'
import { library } from '../content/library.ts'
import { attempts, mastery, ratingEvidence } from '../engine/mastery.ts'
import { overall, rateAll } from '../engine/placement.ts'
import { buildPlan, progress, type Plan } from '../engine/planner.ts'
import { awards, sortEvents, streak } from '../engine/rewards.ts'
import type { AppEvent, WeekConfig } from '../engine/types.ts'
import { localDate, weekKey } from '../engine/week.ts'
import { dbName, open, type DB, type FilmSession } from './db.ts'
import { Backup, defaultSettings, KEYS, type Key, type Values } from './keys.ts'
import { mergeValue, type Wrapped } from './merge.ts'

export type State = { ready: boolean; scope: string; events: AppEvent[]; values: Partial<Values>; stale: boolean; storageError: string | null; pending: number }
type NewEvent = AppEvent extends infer E ? (E extends AppEvent ? Omit<E, 'event_id' | 'occurred_at' | 'week_key'> : never) : never
export const DEFAULT_MINUTES = [15, 15, 15, 15, 15, 15, 15] as const

/** Solo mode needs only this class. Cloud sync is a separate layer that reads and merges the same data. */
export class Store {
  state: State = { ready: false, scope: 'local', events: [], values: {}, stale: false, storageError: null, pending: 0 }
  db: DB | null = null
  private listeners = new Set<() => void>(); private channel: BroadcastChannel | null = null; private queue: Promise<unknown> = Promise.resolve()
  /** When each saved value last changed. Used to merge two devices. */
  private stamps = new Map<string, string>()
  /** Tests can replace the clock. */
  now: () => Date = () => new Date()
  onLocalChange: () => void = () => {}
  subscribe = (f: () => void) => { this.listeners.add(f); return () => { this.listeners.delete(f) } }
  get = () => this.state
  private emit(p: Partial<State>) { this.state = { ...this.state, ...p }; this.listeners.forEach(f => f()) }

  async init(scope = 'local') {
    this.db?.close(); this.channel?.close(); this.db = null; this.emit({ ready: false, scope, events: [], values: {}, pending: 0 })
    try { this.db = await open(scope, () => this.emit({ stale: true })); await this.reload() } catch { this.emit({ ready: true, storageError: 'This browser is not letting the app save. Progress will be lost when you close the page. Private browsing is a common cause.' }) }
    if ('BroadcastChannel' in globalThis) { this.channel = new BroadcastChannel(dbName(scope)); this.channel.onmessage = () => void this.reload() }
  }
  async reload() {
    if (!this.db) return; const db = this.db; let seen; let events: AppEvent[], kv, pending
    do { seen = this.queue; await seen; [events, kv, pending] = await Promise.all([db.getAll('events'), db.getAll('kv'), db.count('pending')]) } while (seen !== this.queue)
    if (this.db !== db) return; this.stamps = new Map(kv.map(k => [k.key, k.updatedAt]))
    const values = Object.fromEntries(kv.filter(k => (KEYS as string[]).includes(k.key)).map(k => [k.key, k.value])) as Partial<Values>; this.emit({ ready: true, events: sortEvents(events), values, pending })
  }
  private write<T>(job: () => Promise<T>): Promise<T | undefined> {
    const run = this.queue.then(async () => { try { const r = await job(); this.channel?.postMessage(1); if (this.state.storageError && this.db) this.emit({ storageError: null }); return r } catch (e) { this.emit({ storageError: e instanceof DOMException && e.name === 'QuotaExceededError' ? 'This device is out of space. Export your progress in Settings, then remove saved film.' : 'Your last change could not be saved on this device. Export your progress in Settings.' }); return undefined } }); this.queue = run; return run
  }
  /** Resolves once every queued write has finished. */
  settled = () => this.queue

  get settings() { return { ...defaultSettings, ...this.state.values.settings } }
  get week(): WeekConfig { return { timeZone: this.settings.timeZone, weekday: 6, hour: this.settings.hour } }
  weekNow = () => weekKey(this.now(), this.week)

  record(...list: NewEvent[]): AppEvent[] {
    const at = this.now(); const last = this.state.events.at(-1); let ms = Math.max(at.getTime(), last ? Math.min(Date.parse(last.occurred_at) + 1, at.getTime() + 5000) : 0)
    const made = list.map(e => ({ ...e, event_id: crypto.randomUUID(), occurred_at: new Date(ms++).toISOString(), week_key: weekKey(at, this.week) }) as AppEvent)
    this.emit({ events: [...this.state.events, ...made], pending: this.state.pending + made.length })
    void this.write(async () => { if (!this.db) return; const tx = this.db.transaction(['events', 'pending'], 'readwrite'); for (const e of made) { void tx.objectStore('events').put(e); void tx.objectStore('pending').put({ event_id: e.event_id }) } await tx.done; this.onLocalChange() }); return made
  }
  set<K extends Key>(key: K, value: Values[K]) {
    this.emit({ values: { ...this.state.values, [key]: value } }); const updatedAt = this.now().toISOString(); this.stamps.set(key, updatedAt)
    void this.write(async () => { await this.db?.put('kv', { key, value, updatedAt }); this.onLocalChange() })
  }
  current(key: Key): Wrapped | null { const value = this.state.values[key]; return value === undefined ? null : { value, updatedAt: this.stamps.get(key) ?? '' } }
  /** Joins a value from another device or a backup with the one here. It runs in one step, so nothing can change in between. */
  mergeRemote(key: Key, theirs: Wrapped): Wrapped {
    const mine = this.current(key); const next = mine ? mergeValue(key, mine, theirs) : theirs; if (mine && JSON.stringify(mine.value) === JSON.stringify(next.value)) return next
    this.stamps.set(key, next.updatedAt); this.emit({ values: { ...this.state.values, [key]: next.value } }); void this.write(async () => { await this.db?.put('kv', { key, ...next }) }); return next
  }
  unset(key: Key) { const values = { ...this.state.values }; delete values[key]; this.emit({ values }); void this.write(async () => { await this.db?.delete('kv', key); this.onLocalChange() }) }

  /** Adds events from another device. The first copy of an event ID always wins. */
  async mergeEvents(list: readonly AppEvent[], fromCloud: boolean) {
    await this.write(async () => { if (!this.db) return; const tx = this.db.transaction(['events', 'pending'], 'readwrite'); for (const e of list) { const had = await tx.objectStore('events').get(e.event_id); if (!had) { void tx.objectStore('events').put(e); if (!fromCloud) void tx.objectStore('pending').put({ event_id: e.event_id }) } } await tx.done }); await this.reload()
  }

  /**
   * Catch-up scheduler. Runs when the app opens, resumes, syncs or finishes placement. The week key makes it safe to run at any time:
   * one plan per week, and a missed Saturday is caught up the next time the app opens.
   */
  ensurePlan(force = false): Plan | null {
    const { events, values } = this.state; const evidence = ratingEvidence(events); if (!evidence.length || !values.profile) return null
    const week = this.weekNow(); const plans = values.plans ?? {}; const today = localDate(this.now(), this.week.timeZone); const existing = plans[week]; const latest = Object.keys(plans).sort().at(-1); const previous = latest ? plans[latest] : undefined
    if (latest && latest > week && !existing) return plans[latest]! // the device clock moved backwards
    const placed = events.findLast(e => e.type === 'assessment_completed' && e.payload.mode !== 'monthly'); const outdated = existing && placed && placed.occurred_at > existing.createdAt
    if (existing && !force && !outdated) return existing
    const ratings = rateAll(evidence); const startsOn = existing && !outdated ? existing.startsOn : today
    const plan = buildPlan({ library, events, ratings, profile: values.profile, startsOn, week, now: new Date(Math.max(this.now().getTime(), Date.parse(events.at(-1)!.occurred_at) + 1)).toISOString(), since: existing && !outdated ? existing.createdAt : null, reason: outdated || !previous ? 'placement' : existing ? 'updated' : 'weekly', ...(previous ? { previous } : {}) })
    this.set('plans', Object.fromEntries(Object.entries({ ...plans, [week]: plan }).sort().slice(-12)))
    const history = values.history ?? []; const last = history.at(-1); if (!last || outdated || !existing) this.set('history', [...history, { at: this.now().toISOString(), reason: (outdated || !previous ? 'assessment' : 'weekly') as 'assessment' | 'weekly', overall: overall(ratings), ratings }].slice(-104))
    return plan
  }

  backup(): Backup { const { events, values } = this.state; return { format: 'diamond-iq-backup', version: 1, exportedAt: this.now().toISOString(), events, values } as unknown as Backup }
  async restore(raw: unknown): Promise<{ ok: true; added: number } | { ok: false; error: string }> {
    const p = Backup.safeParse(raw); if (!p.success) return { ok: false, error: 'This is not a valid Diamond IQ backup, or it was changed after export. Nothing was imported.' }
    const before = this.state.events.length; await this.mergeEvents(p.data.events as unknown as AppEvent[], false)
    for (const [k, v] of Object.entries(p.data.values) as [Key, never][]) if (v !== undefined) { this.mergeRemote(k, { value: v, updatedAt: '' }); this.onLocalChange() }
    await this.settled(); return { ok: true, added: this.state.events.length - before }
  }
  async wipe() { const scope = this.state.scope; try { Object.keys(sessionStorage).filter(k => k.startsWith('diamond-iq-set:')).forEach(k => sessionStorage.removeItem(k)) } catch { /* nothing to clear */ } await this.settled(); this.db?.close(); this.channel?.close(); await new Promise<void>((r, j) => { const q = indexedDB.deleteDatabase(dbName(scope)); q.onsuccess = () => r(); q.onerror = () => j(q.error); q.onblocked = () => r() }); await this.init(scope) }

  filmList = async () => (this.db ? (await this.db.getAll('film')).sort((a, b) => b.savedAt.localeCompare(a.savedAt)) : [])
  filmSave = (f: FilmSession) => this.write(async () => { await this.db?.put('film', f); return true })
  filmDelete = (id: string) => this.write(async () => { await this.db?.delete('film', id); return true })
}

export type Derived = ReturnType<typeof derive>
export function derive(s: State, week: WeekConfig, now: Date) {
  const evidence = ratingEvidence(s.events); const ratings = evidence.length ? rateAll(evidence) : null; const list = attempts(s.events); const won = awards(s.events); const wk = weekKey(now, week)
  const plans = s.values.plans ?? {}; const plan = plans[wk] ?? plans[Object.keys(plans).sort().at(-1) ?? ''] ?? null // after a clock or time zone change the newest plan still applies
  return { plan, ratings, overall: ratings ? overall(ratings) : null, progress: progress(library, s.events), concepts: mastery(list), attempts: list, streak: streak(s.events, now, week), xp: won.reduce((n, a) => n + a.xp, 0), weekXp: won.filter(a => a.week_key === wk).reduce((n, a) => n + a.xp, 0), week: wk, today: localDate(now, week.timeZone), contentVersion: CONTENT_VERSION }
}
