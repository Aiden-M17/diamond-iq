import { ACADEMY_IDS, QUOTAS, type AcademyId, type BankItem } from '../content/schema.ts'
import { hash, rng } from './rng.ts'
import { score } from './score.ts'
import type { AssessmentEntry, AssessmentMode, AssessmentSession, Confidence, Response } from './types.ts'

const MONTHLY: Record<AcademyId, number> = Object.fromEntries(ACADEMY_IDS.map(a => [a, 2])) as Record<AcademyId, number>

export function createSession(o: { id: string; seed: number; contentVersion: number; now: string; mode?: AssessmentMode; recent?: string[] }): AssessmentSession {
  const mode = o.mode ?? 'full'
  return { id: o.id, mode, seed: o.seed, contentVersion: o.contentVersion, startedAt: o.now, updatedAt: o.now, order: [...ACADEMY_IDS], quotas: { ...(mode === 'monthly' ? MONTHLY : QUOTAS) }, entries: [], recent: o.recent ?? [], breaksSeen: [] }
}
export const total = (s: AssessmentSession) => ACADEMY_IDS.reduce((n, a) => n + s.quotas[a], 0)
export const answered = (s: AssessmentSession) => s.entries.filter(e => e.state === 'answered').length

/**
 * Tier rule. Start at 3. Support from full-credit answers adds up (unsure counts half), and two points move up one tier.
 * Two misses or unknowns in a row move down one. Half credit clears both runs.
 */
export function nextTier(entries: readonly AssessmentEntry[]): number {
  let tier = 3, up = 0, down = 0
  for (const e of entries) {
    if (e.state !== 'answered') continue
    if (e.credit === 1) { down = 0; up += e.confidence === 'unsure' ? 0.5 : 1; if (up >= 2) { tier = Math.min(5, tier + 1); up = 0 } }
    else if (e.credit === 0) { up = 0; down++; if (down >= 2) { tier = Math.max(1, tier - 1); down = 0 } }
    else { up = 0; down = 0 }
  }
  return tier
}

function choose(s: AssessmentSession, bank: readonly BankItem[], domain: AcademyId, tier: number, exclude: ReadonlySet<string>, only?: ReadonlySet<string>): BankItem | undefined {
  const mine = s.entries.filter(e => e.domain === domain); const covered = new Map<string, number>()
  mine.forEach(e => covered.set(e.exercise.concept, (covered.get(e.exercise.concept) ?? 0) + 1))
  const hasClip = mine.some(e => e.clip); const jitter = rng(hash(`${s.seed}:${domain}:${mine.length}`))
  const rank = (b: BankItem) => [
    Math.abs(b.exercise.tier - tier), s.recent.includes(b.exercise.id) ? 1 : 0, mine.length === 0 && !b.anchor ? 1 : 0,
    covered.get(b.exercise.concept) ?? 0, !hasClip && b.exercise.media?.clip ? 0 : 1,
  ]
  return bank.filter(b => b.academy === domain && b.exercise.status === 'verified' && !exclude.has(b.exercise.id) && (!only || only.has(b.exercise.id)))
    .map(b => ({ b, r: rank(b), j: jitter() }))
    .sort((x, y) => { for (let i = 0; i < x.r.length; i++) if (x.r[i] !== y.r[i]) return x.r[i]! - y.r[i]!; return x.j - y.j })[0]?.b
}
const used = (s: AssessmentSession) => new Set(s.entries.flatMap(e => [e.exercise.id, ...(e.replaced ?? []).map(r => r.id)]))

export type Cursor = { kind: 'item'; index: number; revisit: boolean } | { kind: 'break'; finished: AcademyId; next: AcademyId | null } | { kind: 'done' }

/** Returns the session with the next item fixed in place. The chosen question is copied in, so a content update cannot change it. */
export function advance(s: AssessmentSession, bank: readonly BankItem[], now: string): { session: AssessmentSession; cursor: Cursor } {
  const open = s.entries.findIndex(e => e.state === 'open'); if (open >= 0) return { session: s, cursor: { kind: 'item', index: open, revisit: false } }
  for (const [i, domain] of s.order.entries()) {
    const mine = s.entries.filter(e => e.domain === domain)
    if (mine.length < s.quotas[domain]) {
      const prev = s.order[i - 1]; if (prev && mine.length === 0 && !s.breaksSeen.includes(prev)) return { session: s, cursor: { kind: 'break', finished: prev, next: domain } }
      const tier = nextTier(mine); const item = choose(s, bank, domain, tier, used(s)); if (!item) throw new Error(`Question bank is too small for ${domain}`)
      const entry: AssessmentEntry = { domain, position: s.entries.length, tier: item.exercise.tier, shuffle: hash(`${s.seed}:${item.exercise.id}`), exercise: item.exercise, ...(item.exercise.media?.clip ? { clip: item.exercise.media.clip } : {}), state: 'open' }
      return { session: { ...s, entries: [...s.entries, entry], updatedAt: now }, cursor: { kind: 'item', index: s.entries.length, revisit: false } }
    }
  }
  const skipped = s.entries.findIndex(e => e.state === 'skipped'); if (skipped >= 0) return { session: s, cursor: { kind: 'item', index: skipped, revisit: true } }
  return { session: s.completedAt ? s : { ...s, completedAt: now, updatedAt: now }, cursor: { kind: 'done' } }
}
const patch = (s: AssessmentSession, index: number, e: AssessmentEntry, now: string): AssessmentSession => ({ ...s, entries: s.entries.map((x, i) => (i === index ? e : x)), updatedAt: now })

/** A second submission for an answered question is ignored. */
export function answer(s: AssessmentSession, index: number, response: Response, confidence: Confidence, now: string, ms = 0): AssessmentSession {
  const e = s.entries[index]; if (!e || e.state === 'answered' || s.completedAt) return s
  const r: Response = confidence === 'unknown' ? { kind: 'unknown' } : response
  return patch(s, index, { ...e, state: 'answered', response: r, confidence: r.kind === 'unknown' ? 'unknown' : confidence, credit: score(e.exercise, r).credit, at: now, ms }, now)
}
export function skip(s: AssessmentSession, index: number, now: string): AssessmentSession { const e = s.entries[index]; return !e || e.state !== 'open' ? s : patch(s, index, { ...e, state: 'skipped' }, now) }
export const seeBreak = (s: AssessmentSession, d: AcademyId): AssessmentSession => (s.breaksSeen.includes(d) ? s : { ...s, breaksSeen: [...s.breaksSeen, d] })

/** Media failure is never a miss. Swap in a validated equivalent, otherwise the closest unused question in the same subject. */
export function replaceUnavailable(s: AssessmentSession, index: number, bank: readonly BankItem[], now: string): AssessmentSession {
  const e = s.entries[index]; if (!e || e.state === 'answered') return s
  const noClip = bank.filter(b => !b.exercise.media?.clip); const listed = new Set(bank.find(b => b.exercise.id === e.exercise.id)?.equivalent ?? [])
  const item = choose(s, noClip, e.domain, e.tier, used(s), listed) ?? choose(s, noClip, e.domain, e.tier, used(s)); if (!item) return s
  const { clip: _clip, ...rest } = e
  return patch(s, index, { ...rest, exercise: item.exercise, tier: item.exercise.tier, shuffle: hash(`${s.seed}:${item.exercise.id}`), state: 'open', replaced: [...(e.replaced ?? []), { id: e.exercise.id, reason: 'media-unavailable' }] }, now)
}
