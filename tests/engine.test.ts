import { describe, expect, it } from 'vitest'
import { ACADEMY_IDS, QUOTAS } from '../src/content/schema.ts'
import { library } from '../src/content/library.ts'
import { advance, answer, answered, createSession, nextTier, replaceUnavailable, seeBreak, skip, total } from '../src/engine/assessment.ts'
import { attempts, mastery, ratingEvidence } from '../src/engine/mastery.ts'
import { overall, rate, rateAll, type Evidence } from '../src/engine/placement.ts'
import { shuffledUnsolved } from '../src/engine/rng.ts'
import { score } from '../src/engine/score.ts'
import type { AssessmentEntry, AssessmentSession, Response } from '../src/engine/types.ts'
import { best, worst, partial } from './helpers.ts'

const T = '2027-01-04T15:00:00.000Z'
type Policy = (e: AssessmentEntry, n: number) => { r: Response; c: 'unknown' | 'unsure' | 'fairly' | 'confident' } | 'skip' | 'media'
function run(policy: Policy, seed = 7, stop = 999): AssessmentSession {
  let s = createSession({ id: `s${seed}`, seed, contentVersion: 1, now: T })
  for (let guard = 0; guard < 600; guard++) {
    const { session, cursor } = advance(s, library.bank, T); s = session
    if (cursor.kind === 'done' || answered(s) >= stop) return s
    if (cursor.kind === 'break') { s = seeBreak(s, cursor.finished); continue }
    const e = s.entries[cursor.index]!; const p = policy(e, answered(s))
    if (p === 'skip') s = cursor.revisit ? answer(s, cursor.index, best(e.exercise), 'fairly', T) : skip(s, cursor.index, T)
    else if (p === 'media') s = replaceUnavailable(s, cursor.index, library.bank, T)
    else s = answer(s, cursor.index, p.r, p.c, T)
  }
  throw new Error('did not finish')
}
/** Independent computation: written from ASSESSMENT.md, not from placement.ts. */
function independentRating(s: AssessmentSession, a: string) {
  const e = s.entries.filter(x => x.domain === a); const earned = e.map(x => x.credit!).reduce<number>((p, c) => p + c, 0); if (!earned) return 0
  let top = 1; for (const t of [2, 3, 4, 5]) if (e.filter(x => x.credit === 1 && x.exercise.tier >= t).length > 1) top = t
  return Math.min({ 1: 35, 2: 55, 3: 72, 4: 88, 5: 99 }[top]!, Math.round(((earned + 1) / (e.length + 2)) * 99))
}
const evidence = (s: AssessmentSession): Evidence[] => s.entries.map(e => ({ exercise: e.exercise.id, concept: e.exercise.concept, academy: e.domain, tier: e.exercise.tier, credit: e.credit!, confidence: e.confidence!, at: e.at! }))

describe('assessment', () => {
  const policies: [string, Policy][] = [
    ['all correct', e => ({ r: best(e.exercise), c: 'confident' })], ['all unknown', () => ({ r: { kind: 'unknown' }, c: 'unknown' })], ['confidently wrong', e => ({ r: worst(e.exercise), c: 'confident' })],
    ['partial', e => ({ r: partial(e.exercise), c: 'unsure' })], ['mixed', (e, n) => ({ r: n % 3 ? best(e.exercise) : worst(e.exercise), c: n % 2 ? 'fairly' : 'unsure' })], ['skips first', () => 'skip'],
  ]
  for (const [name, p] of policies) it(`gives exactly 80 distinct prompts with exact quotas: ${name}`, () => {
    for (const seed of [1, 2, 3, 99]) {
      const s = run(p, seed); expect(s.entries).toHaveLength(80); expect(total(s)).toBe(80); expect(new Set(s.entries.map(e => e.exercise.id)).size).toBe(80); expect(new Set(s.entries.map(e => e.exercise.prompt)).size).toBe(80)
      for (const a of ACADEMY_IDS) { expect(s.entries.filter(e => e.domain === a)).toHaveLength(QUOTAS[a]); expect(rate(a, evidence(s)).rating).toBe(independentRating(s, a)) }
      expect(overall(rateAll(evidence(s)))).toBe(Math.round(ACADEMY_IDS.reduce((n, a) => n + independentRating(s, a), 0) / 10)); expect(s.completedAt).toBe(T)
    }
  })
  it('reaches all five tiers and starts each domain at an anchor', () => {
    const up = run(policies[0]![1]), down = run(policies[1]![1]); const tiers = new Set([...up.entries, ...down.entries].map(e => e.tier)); expect([...tiers].sort()).toEqual([1, 2, 3, 4, 5])
    for (const a of ACADEMY_IDS) { const f = up.entries.find(e => e.domain === a)!; expect(f.tier).toBe(3); expect(library.bank.find(b => b.exercise.id === f.exercise.id)!.anchor).toBe(true) }
  })
  it('has no unfair ceiling for a perfect player, and zero for no credit', () => {
    const r = rateAll(evidence(run(policies[0]![1]))); for (const x of r) { expect(x.rating).toBeGreaterThanOrEqual(80); expect(x.rating).toBe(x.estimate) }
    expect(rateAll(evidence(run(policies[1]![1]))).every(x => x.rating === 0 && x.lowEvidence)).toBe(true)
  })
  it('a perfect but unsure player can still climb', () => { const s = run(e => ({ r: best(e.exercise), c: 'unsure' })); expect(s.entries.filter(e => e.domain === 'hitting').at(-1)!.tier).toBe(5) })
  it('resumes identically after pausing early, middle and late', () => {
    const p: Policy = (e, n) => ({ r: n % 4 ? best(e.exercise) : worst(e.exercise), c: 'fairly' }); const whole = run(p, 42)
    for (const at of [3, 41, 78]) {
      let s = JSON.parse(JSON.stringify(run(p, 42, at))) as AssessmentSession
      for (;;) { const a = advance(s, library.bank, T); s = a.session; if (a.cursor.kind === 'done') break; if (a.cursor.kind === 'break') { s = seeBreak(s, a.cursor.finished); continue } const q = p(s.entries[a.cursor.index]!, answered(s)); if (typeof q === 'string') throw new Error(); s = answer(s, a.cursor.index, q.r, q.c, T) }
      expect(s.entries.map(e => [e.exercise.id, e.credit])).toEqual(whole.entries.map(e => [e.exercise.id, e.credit]))
    }
  })
  it('survives a content update that removes a chosen question', () => {
    const s = run(policies[0]![1], 5, 10); const gone = s.entries.at(-1)!.exercise.id; const a = advance(s, library.bank.filter(b => b.exercise.id !== gone), T)
    expect(a.session.entries.some(e => e.exercise.id === gone)).toBe(true); expect(a.session.entries.slice(0, 10).map(e => e.exercise)).toEqual(s.entries.slice(0, 10).map(e => e.exercise))
  })
  it('ignores a duplicate submission', () => { let s = advance(createSession({ id: 'x', seed: 1, contentVersion: 1, now: T }), library.bank, T).session; s = answer(s, 0, best(s.entries[0]!.exercise), 'fairly', T); const again = answer(s, 0, worst(s.entries[0]!.exercise), 'confident', T); expect(again).toBe(s) })
  it('replaces unavailable video in the same subject without a miss', () => {
    let hits = 0; const s = run(e => { if (e.clip && !e.replaced) { hits++; return 'media' } return { r: best(e.exercise), c: 'fairly' } }); expect(hits).toBeGreaterThan(0); expect(s.entries).toHaveLength(80); expect(s.entries.every(e => e.credit === 1 && !e.clip)).toBe(true)
  })
  it('includes real video evidence', () => expect(run(policies[0]![1]).entries.filter(e => e.clip).length).toBeGreaterThanOrEqual(5))
  it('moves tiers by the documented rule', () => {
    const e = (credit: 0 | 0.5 | 1, confidence: 'fairly' | 'unsure' | 'unknown' = 'fairly') => ({ state: 'answered', credit, confidence }) as AssessmentEntry
    expect(nextTier([])).toBe(3); expect(nextTier([e(1), e(1)])).toBe(4); expect(nextTier([e(1), e(0.5), e(1)])).toBe(3); expect(nextTier([e(0), e(0, 'unknown')])).toBe(2); expect(nextTier([e(1, 'unsure'), e(1, 'unsure')])).toBe(3); expect(nextTier(Array.from({ length: 20 }, () => e(0)))).toBe(1)
  })
})

describe('scoring', () => {
  it('scores every item in the library at 1 for the best response', () => { const all = [...library.bank.map(b => b.exercise), ...library.units.flatMap(u => [...u.challenge, ...u.review]), ...library.lessons.flatMap(l => l.steps.flatMap(s => (s.type === 'exercise' ? [s.exercise, ...(s.retry ? [s.retry] : [])] : [])))]; expect(all.length).toBeGreaterThan(300); for (const x of all) { expect(score(x, best(x)).credit, x.id).toBe(1); expect(score(x, worst(x)).credit, x.id).toBeLessThan(1) } })
  it('never opens an ordering question solved', () => { for (let i = 0; i < 500; i++) expect(shuffledUnsolved(['a', 'b', 'c'], i)).not.toEqual(['a', 'b', 'c']) })
  it('one harder item cannot imply mastery', () => { const e = (id: string, tier: number): Evidence => ({ exercise: id, concept: 'c', academy: 'mental', tier, credit: 1, confidence: 'fairly', at: T }); expect(rate('mental', [e('a', 5)]).cap).toBe(35); expect(rate('mental', [e('a', 5), e('a', 5)]).cap).toBe(35); expect(rate('mental', [e('a', 5), e('b', 3)]).cap).toBe(72) })
})

describe('mastery', () => {
  const at = (id: string, day: number, credit: 0 | 0.5 | 1, confidence: 'unsure' | 'fairly' | 'confident' = 'fairly', context: 'lesson' | 'challenge' | 'review' | 'assessment' = 'review', retry = false) => ({ event_id: `${id}-${day}-${credit}-${context}`, occurred_at: new Date(Date.parse(T) + day * 864e5).toISOString(), week_key: '2027-01-02', subject: id, type: 'attempt_recorded' as const, payload: { exercise: id, version: 1, concept: 'hit-sequence', academy: 'hitting' as const, tier: 3, credit, confidence, context, session: 's', retry } })
  const st = (...e: ReturnType<typeof at>[]) => mastery(attempts(e)).get('hit-sequence')!
  it('needs two different independent questions', () => { expect(st(at('a', 0, 1)).status).toBe('learning'); expect(st(at('a', 0, 1), at('a', 1, 1)).status).toBe('learning'); expect(st(at('a', 0, 1), at('b', 0, 1)).status).toBe('demonstrated') })
  it('lesson practice and retries never demonstrate mastery', () => expect(st(at('a', 0, 1, 'fairly', 'lesson'), at('b', 0, 1, 'fairly', 'lesson'), at('c', 0, 1, 'fairly', 'review', true)).status).toBe('learning'))
  it('flags guesses and confident errors differently', () => { expect(st(at('a', 0, 1, 'unsure')).status).toBe('confirm'); expect(st(at('a', 0, 0, 'confident')).status).toBe('contrast'); expect(st(at('a', 0, 0, 'fairly')).status).toBe('learning') })
  it('needs a delayed fresh example for retention', () => { expect(st(at('a', 0, 1), at('b', 0, 1), at('c', 0.5, 1)).status).toBe('demonstrated'); expect(st(at('a', 0, 1), at('b', 0, 1), at('c', 2, 1)).status).toBe('retained') })
  it('spaces reviews and shortens after a miss', () => { const a = st(at('a', 0, 1)), b = st(at('a', 0, 1), at('b', 1.1, 1)), c = st(at('a', 0, 1), at('b', 1.1, 1), at('c', 5, 0)); expect(a.interval).toBe(0); expect(b.interval).toBe(1); expect(c.interval).toBe(0) })
  it('has no rating before an assessment', () => expect(ratingEvidence([at('a', 0, 1)])).toEqual([]))
})
