import { library, lessonById, unitById } from '../content/library.ts'
import type { AcademyId, Exercise, Unit } from '../content/schema.ts'
import type { Attempt } from '../engine/mastery.ts'
import type { PlanDay, PlanItem } from '../engine/planner.ts'
import { hash, shuffled } from '../engine/rng.ts'
import { score } from '../engine/score.ts'
import type { AttemptContext, Confidence, Response } from '../engine/types.ts'

const WEEK = 7 * 864e5
/** Fresh means never seen, or not seen for a week. Only fresh examples can prove a unit. */
export const isFresh = (ex: Exercise, seen: ReadonlyMap<string, number>, now: number) => { const at = seen.get(ex.id); return at === undefined || now - at >= WEEK }
export const lastSeen = (list: readonly Attempt[]) => new Map(list.map(a => [a.exercise, Date.parse(a.at)]))
export const PASS = 4, CHALLENGE = 5
export function challengeSet(u: Unit, list: readonly Attempt[], now: number): { items: Exercise[]; counts: boolean; freshAt: number | null } {
  const seen = lastSeen(list); const rank = (x: Exercise) => (isFresh(x, seen, now) ? 0 : 1); const all = [...u.challenge.map(x => ({ x, p: 0 })), ...u.review.map(x => ({ x, p: 1 }))].sort((a, b) => rank(a.x) - rank(b.x) || a.p - b.p || (seen.get(a.x.id) ?? 0) - (seen.get(b.x.id) ?? 0)); const items = all.slice(0, CHALLENGE).map(a => a.x); const old = items.filter(x => !isFresh(x, seen, now))
  return { items, counts: items.length - old.length >= PASS, freshAt: old.length ? Math.max(...old.map(x => seen.get(x.id)! + WEEK)) : null }
}
/** Three quick questions: due ideas first, then unseen examples, then the oldest ones. */
export function reviewSet(u: Unit, list: readonly Attempt[], due: ReadonlySet<string>, now: number, n = 3): Exercise[] {
  const seen = lastSeen(list); const day = Math.floor(now / 864e5); const pool = [...u.review, ...library.lessons.filter(l => l.unit === u.id).flatMap(l => l.steps.flatMap(s => (s.type === 'exercise' && s.retry ? [s.retry] : [])))]
  return shuffled(pool, hash(`${u.id}:${day}`)).sort((a, b) => Number(due.has(b.concept)) - Number(due.has(a.concept)) || Number(seen.has(a.id)) - Number(seen.has(b.id)) || (seen.get(a.id) ?? 0) - (seen.get(b.id) ?? 0)).slice(0, n)
}
export const attemptPayload = (ex: Exercise, academy: AcademyId, response: Response, confidence: Confidence, context: AttemptContext, session: string, ms: number, retry = false) => ({ exercise: ex.id, version: ex.version, concept: ex.concept, academy, tier: ex.tier, credit: score(ex, response).credit, confidence, context, session, ms, ...(retry ? { retry } : {}) })
export const itemHref = (i: PlanItem) => `#/${i.kind}/${i.id}`
export const itemTitle = (i: PlanItem) => (i.kind === 'lesson' ? lessonById.get(i.id)?.title : i.kind === 'challenge' ? `Mastery challenge: ${unitById.get(i.id)?.title}` : `Review: ${unitById.get(i.id)?.title}`) ?? 'Removed activity'
export const available = (i: PlanItem) => (i.kind === 'lesson' ? lessonById.has(i.id) : unitById.has(i.id))
/** Fits today's plan into the time chosen now. */
export function fit(day: PlanDay, minutes: number): PlanItem[] {
  if (minutes <= 5) return [day.items.find(i => i.kind === 'review') ?? day.recovery]
  const all = [...day.items, ...(day.stretch && !day.items.some(i => i.id === day.stretch!.id) ? [day.stretch] : []), ...(day.items.some(i => i.kind === 'review') ? [] : [day.recovery])].filter(available); const out: PlanItem[] = []; let left = minutes
  for (const i of all) if (i.minutes <= left || !out.length) { out.push(i); left -= i.minutes } return out
}
/** An unfinished challenge or review survives a reload of the same tab. It holds question ids and answers, never a score. */
export type SavedSet = { items: string[]; answers: { response: Response; confidence: Confidence }[]; at: number; session: string; counts: boolean }
const PREFIX = 'diamond-iq-set:', DAY = 864e5
export function readSet(key: string, pool: readonly Exercise[], now: number): (Omit<SavedSet, 'items'> & { items: Exercise[] }) | null {
  try {
    const raw = JSON.parse(sessionStorage.getItem(PREFIX + key) ?? 'null') as SavedSet | null; if (!raw || now - raw.at > DAY || now < raw.at) return null
    const items = raw.items.map(id => pool.find(x => x.id === id)); if (items.some(x => !x) || !raw.answers.length || raw.answers.length >= items.length) return null
    return { ...raw, items: items as Exercise[] }
  } catch { return null }
}
export const saveSet = (key: string, v: SavedSet | null) => { try { if (v) sessionStorage.setItem(PREFIX + key, JSON.stringify(v)); else sessionStorage.removeItem(PREFIX + key) } catch { /* storage blocked: the set simply starts again after a reload */ } }
