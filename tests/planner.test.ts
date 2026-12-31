import { describe, expect, it } from 'vitest'
import { ACADEMY_IDS, type AcademyId } from '../src/content/schema.ts'
import { library } from '../src/content/library.ts'
import { ratingEvidence } from '../src/engine/mastery.ts'
import { rateAll } from '../src/engine/placement.ts'
import { buildPlan, progress, summarise, summariseMonth, type Plan } from '../src/engine/planner.ts'
import { awards, streak } from '../src/engine/rewards.ts'
import type { AppEvent, Confidence, Credit, Profile } from '../src/engine/types.ts'
import { DEFAULT_WEEK, addDays, localDate, weekKey } from '../src/engine/week.ts'

const profile: Profile = { alias: 'Player A', positions: ['P', 'OF'], bats: 'right', throws: 'right', experience: 'experienced', goals: ['iq'], minutes: [15, 15, 15, 15, 15, 15, 15] }
let n = 0; const id = () => `00000000-0000-4000-8000-${String(++n).padStart(12, '0')}`
const NOW = '2027-01-08T20:00:00.000Z' // Friday
const wk = (at: string) => weekKey(new Date(at))
const ev = (type: AppEvent['type'], subject: string, at: string, payload: object = {}): AppEvent => ({ event_id: id(), type, subject, occurred_at: at, week_key: wk(at), payload }) as AppEvent
/** Synthetic diagnostic: fixture data, used only in tests. */
function diagnostic(level: Partial<Record<AcademyId, Credit>>, conf: Partial<Record<AcademyId, Confidence>> = {}, at = NOW): AppEvent[] {
  const out: AppEvent[] = []
  for (const a of ACADEMY_IDS) library.bank.filter(b => b.academy === a && !b.exercise.media?.clip).slice(0, 8).forEach((b, i) => { const credit = level[a] ?? (i % 2 ? 1 : 0); out.push(ev('attempt_recorded', b.exercise.id, at, { exercise: b.exercise.id, version: 1, concept: b.exercise.concept, academy: a, tier: b.exercise.tier, credit, confidence: conf[a] ?? 'fairly', context: 'assessment', session: 'sess-1' })) })
  return [...out, ev('assessment_completed', 'sess-1', at, { mode: 'full', contentVersion: 1 })]
}
const plan = (events: AppEvent[], o: { p?: Profile; now?: string; previous?: Plan } = {}) => { const now = o.now ?? NOW; return buildPlan({ library, events, ratings: rateAll(ratingEvidence(events)), profile: o.p ?? profile, startsOn: localDate(new Date(now), DEFAULT_WEEK.timeZone), week: wk(now), now, reason: 'placement', ...(o.previous ? { previous: o.previous } : {}) }) }
const main = (p: Plan) => p.days.map(d => d.items[0]!.academy)

describe('planner', () => {
  it('makes seven distinct, playable, explained days', () => {
    const p = plan(diagnostic({})); expect(new Set(p.days.map(d => d.date)).size).toBe(7); const ids = new Set([...library.lessons.map(l => l.id), ...library.units.map(u => u.id)])
    for (const d of p.days) { expect(d.items.length).toBeGreaterThan(0); d.items.forEach(x => expect(ids.has(x.id)).toBe(true)); expect(ids.has(d.recovery.id)).toBe(true); expect(d.why.length).toBeGreaterThan(20); expect(d.items.reduce((a, x) => a + x.minutes, 0)).toBeLessThanOrEqual(Math.max(5, d.budget)) }
    const lessons = p.days.flatMap(d => d.items.filter(x => x.kind === 'lesson').map(x => x.id)); expect(new Set(lessons).size).toBe(lessons.length)
  })
  it('respects prerequisites in planned order', () => { const e = diagnostic({}); const p = plan(e); const pr = progress(library, e); const seen = new Set<string>(); for (const d of p.days) for (const x of d.items) if (x.kind === 'lesson') { library.lessons.find(l => l.id === x.id)!.prerequisites.forEach(q => expect(seen.has(q) || pr.bypassed.has(q)).toBe(true)); seen.add(x.id) } })
  it('gives opposite players different starts with the same goals and time', () => {
    const a = plan(diagnostic({ pitching: 1, outfield: 0 })), b = plan(diagnostic({ pitching: 0, outfield: 1 })); expect(a.theme).toBe('outfield'); expect(b.theme).toBe('pitching'); expect(main(a)).not.toEqual(main(b)); expect(main(a)).toContain('outfield'); expect(main(b)).toContain('pitching'); expect(a.days[0]!.items[0]!.id).not.toBe(b.days[0]!.items[0]!.id)
  })
  it('changes review when only confidence changes', () => {
    const quick = { ...profile, minutes: [5, 5, 5, 5, 5, 5, 5] as Profile['minutes'] }; const base = diagnostic({ mental: 0, pitching: 0, outfield: 0, iq: 0 }, {}), sure = diagnostic({ mental: 0, pitching: 0, outfield: 0, iq: 0 }, { mental: 'confident' }); const score = (p: Plan) => p.days.findIndex(d => d.items[0]!.academy === 'mental'); const x = score(plan(base, { p: quick })), y = score(plan(sure, { p: quick })); expect(y).toBeGreaterThanOrEqual(0); expect(x === -1 || y < x).toBe(true)
    expect(plan(sure, { p: quick }).days[y]!.why).toMatch(/confident/)
  })
  it('a skip moves a lesson later without changing any rating', () => {
    const e = diagnostic({}); const first = plan(e).days[0]!.items[0]!.id; const e2 = [...e, ev('lesson_skipped', first, NOW)]; expect(plan(e2).days[0]!.items[0]!.id).not.toBe(first); expect(rateAll(ratingEvidence(e2))).toEqual(rateAll(ratingEvidence(e)))
  })
  it('allows light days, and still offers something', () => { const p = plan(diagnostic({}), { p: { ...profile, minutes: [0, 15, 0, 5, 30, 45, 60] } }); for (const d of p.days) { if (d.budget === 0) { expect(d.items).toHaveLength(1); expect(d.items[0]!.kind).toBe('review'); expect(d.why).toMatch(/optional/) } } })
  it('labels repeats and keeps working when everything is finished', () => { const e = [...diagnostic({}), ...library.lessons.map(l => ev('lesson_completed', l.id, NOW, { version: 1, minutes: 10 })), ...library.units.map(u => ev('challenge_passed', u.id, NOW, { credits: 5, count: 5, testOut: false }))]; const p = plan(e, { now: '2027-01-09T15:00:00.000Z' }); expect(p.days).toHaveLength(7); expect(p.days.every(d => d.items[0]!.kind === 'review' && d.repeat)).toBe(true) })
  it('keeps finished sessions when the week is rebuilt', () => { const e = diagnostic({}); const a = plan(e); const x = a.days[0]!.items[0]!; const e2 = [...e, ev('lesson_completed', x.id, '2027-01-08T21:00:00.000Z', { version: 1, minutes: 10 })]; const more = a.days[0]!.items.length > 1; const b = plan(e2, { previous: a, now: '2027-01-08T22:00:00.000Z' }); if (!more) expect(b.days[0]).toEqual(a.days[0]); expect(b.days.slice(1).some(d => d.items.some(i => i.id === x.id))).toBe(false) })
  it('is deterministic', () => { const e = diagnostic({}); expect(plan(e)).toEqual(plan(e)) })
  it('starts a beginner on their goal and position, not on one confident miss in an abstract subject', () => {
    const p = plan(diagnostic(Object.fromEntries(ACADEMY_IDS.map(a => [a, 0])), { analytics: 'confident' }), { p: { ...profile, positions: ['OF'], goals: ['hitting'] } }); expect(main(p).slice(0, 4).every(a => a === 'hitting' || a === 'outfield')).toBe(true); expect(p.theme).toBe('hitting')
  })
  it('lets a strong player skip a lesson after one hard question, and brings it back after a miss', () => {
    const at = (h: number) => new Date(Date.parse(NOW) + h * 36e5).toISOString(); const hard = library.bank.filter(b => b.academy === 'iq' && b.exercise.tier >= 4 && !b.exercise.media?.clip); const one = hard.find(b => b.exercise.concept === 'iq-count-leverage')!; expect(one).toBeTruthy()
    const say = (b: (typeof hard)[number], credit: Credit, when: string, context: string) => ev('attempt_recorded', b.exercise.id, when, { exercise: b.exercise.id, version: 1, concept: b.exercise.concept, academy: 'iq', tier: b.exercise.tier, credit, confidence: 'fairly', context, session: 's' })
    const others = library.bank.filter(b => b.academy === 'iq' && b.exercise.tier >= 4 && b.exercise.concept !== 'iq-count-leverage').slice(0, 6); const base = [...others, one].map(b => say(b, 1, NOW, 'assessment')); const done = ev('assessment_completed', 's', NOW, { mode: 'full', contentVersion: 1 })
    expect(progress(library, [...base, done]).bypassed.has('iq-u1-l1-counts')).toBe(true)
    const fresh = library.bank.find(b => b.exercise.concept === 'iq-count-leverage' && b.exercise.id !== one.exercise.id)!; expect(progress(library, [...base, done, say(fresh, 0, at(1), 'challenge')]).bypassed.has('iq-u1-l1-counts')).toBe(false)
  })
  it('uses demonstrated knowledge to skip familiar lessons', () => { const p = progress(library, diagnostic({ hitting: 1, pitching: 1, infield: 1, outfield: 1, baserunning: 1, iq: 1, mental: 1, analytics: 1, athletic: 1, recovery: 1 })); expect(p.bypassed.size).toBeGreaterThan(0) })
  it('reports a month against the evidence before it', () => {
    const e = diagnostic({}); const jan = summariseMonth(library, e, '2027-01'); const all = rateAll(ratingEvidence(e)); expect(jan.from).toBeNull(); expect(jan.to).toBe(Math.round(all.reduce((x, r) => x + r.rating, 0) / all.length)); expect(jan.answers).toBe(e.filter(x => x.type === 'attempt_recorded').length)
    const feb = summariseMonth(library, e, '2027-02'); expect(feb.from).toBe(jan.to); expect(feb.to).toBe(jan.to); expect(feb.moved).toEqual([]); expect(feb.answers).toBe(0); expect(feb.understood).toEqual([])
  })
  it('summarises a week without calling skips misses', () => { const e = [...diagnostic({}), ev('lesson_skipped', library.lessons[0]!.id, NOW), ev('lesson_abandoned', library.lessons[3]!.id, NOW)]; const s = summarise(library, e, wk(NOW)); expect(s.skipped).toHaveLength(1); expect(s.abandoned).toHaveLength(1); expect(s.missed).toBe(e.filter(x => x.type === 'attempt_recorded' && x.payload.credit === 0).length) })
})

describe('week boundary', () => {
  it('turns over at Saturday 08:00 in Toronto', () => { expect(weekKey(new Date('2027-01-09T12:59:59Z'))).toBe('2027-01-02'); expect(weekKey(new Date('2027-01-09T13:00:00Z'))).toBe('2027-01-09') })
  it('keeps 08:00 local across both clock changes', () => { expect(weekKey(new Date('2027-03-13T12:59:00Z'))).toBe('2027-03-06'); expect(weekKey(new Date('2027-03-13T13:00:00Z'))).toBe('2027-03-13'); expect(weekKey(new Date('2027-03-20T11:59:00Z'))).toBe('2027-03-13'); expect(weekKey(new Date('2027-03-20T12:00:00Z'))).toBe('2027-03-20'); expect(weekKey(new Date('2027-11-06T11:59:00Z'))).toBe('2027-10-30'); expect(weekKey(new Date('2027-11-06T12:00:00Z'))).toBe('2027-11-06'); expect(weekKey(new Date('2027-11-13T12:30:00Z'))).toBe('2027-11-06'); expect(weekKey(new Date('2027-11-13T13:00:00Z'))).toBe('2027-11-13') })
  it('always returns a Saturday, every hour of a year', () => { for (let t = Date.UTC(2027, 0, 1); t < Date.UTC(2028, 0, 1); t += 36e5) expect(new Date(`${weekKey(new Date(t))}T00:00:00Z`).getUTCDay()).toBe(6) })
  it('supports other time zones', () => expect(weekKey(new Date('2027-01-09T00:30:00Z'), { timeZone: 'Asia/Tokyo', weekday: 6, hour: 8 })).toBe('2027-01-09'))
})

describe('rewards', () => {
  const lesson = (i: number, at: string) => ev('lesson_completed', library.lessons[i]!.id, at, { version: 1, minutes: 9 })
  it('awards once per lesson and caps each day', () => { const e = [0, 0, 1, 2, 3, 4, 5, 6].map((i, k) => lesson(i, `2027-01-08T1${k}:00:00.000Z`)); const a = awards(e); expect(a).toHaveLength(5); expect(a.reduce((s, x) => s + x.xp, 0)).toBe(200) })
  it('ignores duplicated events after a sync', () => { const e = lesson(0, NOW); expect(awards([e, { ...e }])).toHaveLength(1) })
  it('allows a review pool again on another day', () => expect(awards([ev('review_completed', 'hit-u1-landing', '2027-01-08T10:00:00.000Z', { credits: 3, count: 3 }), ev('review_completed', 'hit-u1-landing', '2027-01-08T12:00:00.000Z', { credits: 3, count: 3 }), ev('review_completed', 'hit-u1-landing', '2027-01-09T10:00:00.000Z', { credits: 3, count: 3 })])).toHaveLength(2))
  const day = (d: number) => ev('review_completed', 'hit-u1-landing', `${addDays('2027-01-01', d)}T18:00:00.000Z`, { credits: 1, count: 3 })
  it('counts days, earns a freeze after seven and spends it on one miss', () => { const e = [0, 1, 2, 3, 4, 5, 6, 8].map(day); const s = streak(e, new Date(`${addDays('2027-01-01', 8)}T20:00:00Z`), DEFAULT_WEEK); expect(s).toMatchObject({ current: 8, freezes: 0, today: true, frozenDays: ['2027-01-08'] }) })
  it('resets after a gap with no freeze, and does not break before today ends', () => { expect(streak([day(0), day(1), day(3)], new Date('2027-01-04T20:00:00Z'), DEFAULT_WEEK).current).toBe(1); expect(streak([day(0), day(1)], new Date('2027-01-03T20:00:00Z'), DEFAULT_WEEK).current).toBe(2); expect(streak([day(0), day(1)], new Date('2027-01-04T20:00:00Z'), DEFAULT_WEEK).current).toBe(0) })
  it('uses the local day near midnight', () => expect(streak([ev('review_completed', 'x', '2027-01-02T04:30:00.000Z'), ev('review_completed', 'x', '2027-01-02T18:00:00.000Z')], new Date('2027-01-02T20:00:00Z'), DEFAULT_WEEK).current).toBe(2))
})
