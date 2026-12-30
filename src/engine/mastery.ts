import type { AcademyId } from '../content/schema.ts'
import type { Evidence } from './placement.ts'
import type { AppEvent, AttemptPayload } from './types.ts'

export const INTERVALS = [1, 3, 7, 14, 30] as const
const DAY = 864e5
export type ConceptStatus = 'unseen' | 'learning' | 'confirm' | 'contrast' | 'demonstrated' | 'retained'
export type ConceptState = { concept: string; academy: AcademyId; status: ConceptStatus; attempts: number; independent: number; misses: number; streakMisses: number; confidentErrors: number; interval: number; dueAt: number | null; lastAt: number; seen: string[] }
export type Attempt = AttemptPayload & { at: string; id: string }

export const attempts = (events: readonly AppEvent[]): Attempt[] => events.flatMap(e => (e.type === 'attempt_recorded' ? [{ ...e.payload, at: e.occurred_at, id: e.event_id }] : [])).sort((a, b) => a.at.localeCompare(b.at) || a.id.localeCompare(b.id))
/** First answer to a question outside lesson practice. Retries and repeats never count as new evidence. */
export function independent(list: readonly Attempt[]): Attempt[] {
  const seen = new Set<string>(); return list.filter(a => { const fresh = !seen.has(a.exercise); seen.add(a.exercise); return fresh && !a.retry && a.context !== 'lesson' })
}

/**
 * Rule, in order of time:
 * - Two full-credit answers to different independent questions at tier 2 or above, neither marked unsure, demonstrate a concept.
 * - A further full-credit answer on a new question at least 24 hours after that shows it was retained.
 * - A full-credit answer marked unsure asks for a fresh confirmation. A confident miss asks for a targeted contrast.
 * - Two independent misses in a row after demonstration return a concept to learning. Skips and media failures never appear here.
 * - Reviews are spaced 1, 3, 7, 14 and 30 days. Full credit lengthens the gap, half credit keeps it, a miss restarts it.
 */
export function mastery(list: readonly Attempt[]): Map<string, ConceptState> {
  const out = new Map<string, ConceptState>(); const ind = new Set(independent(list).map(a => a.id)); const strong = new Map<string, Set<string>>(); const provenAt = new Map<string, number>()
  for (const a of list) {
    const at = Date.parse(a.at)
    const s: ConceptState = out.get(a.concept) ?? { concept: a.concept, academy: a.academy, status: 'unseen', attempts: 0, independent: 0, misses: 0, streakMisses: 0, confidentErrors: 0, interval: 0, dueAt: null, lastAt: 0, seen: [] }
    s.attempts++; s.lastAt = at; if (!s.seen.includes(a.exercise)) s.seen.push(a.exercise)
    const isInd = ind.has(a.id); if (isInd) s.independent++
    if (a.credit === 0) { s.misses++; s.streakMisses++; if (a.confidence === 'confident') s.confidentErrors++ } else s.streakMisses = 0
    const known = s.status === 'demonstrated' || s.status === 'retained'
    if (isInd && a.credit === 1 && a.confidence !== 'unsure') {
      const set = strong.get(a.concept) ?? new Set<string>(); if (a.tier >= 2) set.add(a.exercise); strong.set(a.concept, set)
      if (known && at - (provenAt.get(a.concept) ?? at) >= DAY) s.status = 'retained'
      else if (!known) { if (set.size >= 2) { s.status = 'demonstrated'; provenAt.set(a.concept, at) } else s.status = 'learning' }
    } else if (a.credit === 1) { if (!known && s.status !== 'contrast') s.status = isInd ? 'confirm' : s.status === 'unseen' ? 'learning' : s.status }
    else if (a.credit === 0) {
      if (!known) s.status = a.confidence === 'confident' ? 'contrast' : 'learning'
      else if (isInd && s.streakMisses >= 2) { s.status = 'learning'; strong.delete(a.concept); provenAt.delete(a.concept) }
    } else if (s.status === 'unseen') s.status = 'learning'
    // Several answers in one sitting count once toward spacing.
    const early = s.dueAt !== null && at < s.dueAt && a.credit > 0
    if (a.credit === 0) s.interval = 0; else if (a.credit === 1 && a.confidence !== 'unsure' && !early && s.dueAt !== null) s.interval = Math.min(INTERVALS.length - 1, s.interval + 1)
    if (!early) s.dueAt = at + INTERVALS[s.interval]! * DAY
    out.set(a.concept, s)
  }
  return out
}

/** Ratings use the latest full or quarterly assessment plus independent challenge and review answers given after it. */
export function ratingEvidence(events: readonly AppEvent[]): Evidence[] {
  const done = events.filter(e => e.type === 'assessment_completed' && e.payload.mode !== 'monthly').sort((a, b) => a.occurred_at.localeCompare(b.occurred_at)).at(-1); if (!done) return []
  const all = attempts(events); const base = all.filter(a => a.context === 'assessment' && a.session === done.subject)
  const ids = new Set(base.map(b => b.exercise)); const later = independent(all).filter(a => a.at > done.occurred_at && !ids.has(a.exercise))
  return [...base, ...later].map(a => ({ exercise: a.exercise, concept: a.concept, academy: a.academy, tier: a.tier, credit: a.credit, confidence: a.confidence, at: a.at }))
}
