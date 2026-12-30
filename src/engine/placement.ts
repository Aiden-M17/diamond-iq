import { ACADEMY_IDS, type AcademyId } from '../content/schema.ts'
import type { Confidence, Credit } from './types.ts'

export const CAPS = [35, 55, 72, 88, 99] as const
export type Evidence = { exercise: string; concept: string; academy: AcademyId; tier: number; credit: Credit; confidence: Confidence; at: string }
export type Rating = { academy: AcademyId; rating: number; estimate: number; cap: number; provenTier: number; lowEvidence: boolean; items: number; earned: number; accuracy: number; fullByTier: number[]; unknown: number }

/**
 * Provisional heuristic, not a percentile and not athletic ability.
 * estimate = round(99 * (earned + 1) / (items + 2)); rating = min(estimate, cap of the highest proven tier).
 * A tier is proven by two full-credit, different questions at that tier or a harder one. Zero earned credit shows zero.
 */
export function rate(academy: AcademyId, evidence: readonly Evidence[]): Rating {
  const own = evidence.filter(e => e.academy === academy); const seen = new Set<string>(); const e = own.filter(x => !seen.has(x.exercise) && seen.add(x.exercise))
  const earned = e.reduce((n, x) => n + x.credit, 0); const fullByTier = [1, 2, 3, 4, 5].map(t => e.filter(x => x.tier === t && x.credit === 1).length)
  let provenTier = 0; for (let t = 1; t <= 5; t++) if (fullByTier.slice(t - 1).reduce((a, b) => a + b, 0) >= 2) provenTier = t
  const estimate = Math.round((99 * (earned + 1)) / (e.length + 2)); const cap = CAPS[Math.max(1, provenTier) - 1]!
  return { academy, rating: earned === 0 ? 0 : Math.min(estimate, cap), estimate, cap, provenTier, lowEvidence: provenTier === 0 || e.length < 4, items: e.length, earned, accuracy: e.length ? earned / e.length : 0, fullByTier, unknown: e.filter(x => x.confidence === 'unknown').length }
}
export const rateAll = (evidence: readonly Evidence[]): Rating[] => ACADEMY_IDS.map(a => rate(a, evidence))
export const overall = (ratings: readonly Rating[]) => Math.round(ratings.reduce((n, r) => n + r.rating, 0) / ratings.length)
