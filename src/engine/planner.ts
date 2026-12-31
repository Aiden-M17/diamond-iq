import { ACADEMY_IDS, type AcademyId, type Lesson, type Library, type Unit } from '../content/schema.ts'
import { mastery, attempts, independent, ratingEvidence, type ConceptState } from './mastery.ts'
import { overall, rateAll, type Rating } from './placement.ts'
import type { AppEvent, Position, Profile } from './types.ts'
import { addDays, localDate, weekday } from './week.ts'

export type PlanItem = { kind: 'lesson' | 'challenge' | 'review'; id: string; minutes: number; academy: AcademyId }
export type PlanDay = { date: string; budget: number; goal: string; items: PlanItem[]; why: string; recovery: PlanItem; stretch: PlanItem | null; nextReview: string; repeat: boolean }
export type Plan = { week_key: string; startsOn: string; createdAt: string; updatedAt?: string; contentVersion: number; theme: AcademyId; days: PlanDay[]; changes: string[]; reason: 'placement' | 'weekly' | 'updated' }

/** Points. Ties break by academy order, then lesson order. */
export const WEIGHTS = { dueReview: 40, gap: 30, confidentError: 25, goal: 14, position: 10, novelty: 8, theme: 12, confirm: 6, recentSkip: -18, repeatAcademy: -11, lowEvidence: 5 } as const
export const POSITION_ACADEMIES: Record<Position, AcademyId[]> = { P: ['pitching'], C: ['pitching', 'iq'], IF: ['infield'], OF: ['outfield'] }
/** A player who keeps missing should not be sent from one challenge to the next. */
export const MAX_CHALLENGES = 2
/** Units a player skips straight to the end of are confirmed by challenge, so a strong player may meet more of them. */
export const MAX_CHALLENGES_STRONG = 4
/** Below this overall rating misses are everywhere, so the plan follows goals and position instead of single wrong answers. */
export const STARTING_OUT = 45
export const STARTING_WEIGHTS = { ...WEIGHTS, confidentError: 8, goal: 28, position: 20, lowEvidence: 0 } as const
/** A subject is strong when hard questions were answered twice and the rating reaches tier 3's ceiling. */
const strongSubject = (r: Rating) => r.provenTier >= 4 && r.rating >= 72
export const REVIEW_MINUTES = 5, CHALLENGE_MINUTES = 12

export type Input = { library: Library; events: readonly AppEvent[]; ratings: readonly Rating[]; profile: Profile; startsOn: string; week: string; now: string; reason: Plan['reason']; previous?: Plan; /** When this week's plan was first made, if this is a rebuild. */ since?: string | null }
export type Progress = { completed: Set<string>; passed: Set<string>; bypassed: Set<string>; concepts: Map<string, ConceptState> }

export function progress(library: Library, events: readonly AppEvent[]): Progress {
  const concepts = mastery(attempts(events)); const known = (c: string) => ['demonstrated', 'retained'].includes(concepts.get(c)?.status ?? '')
  const passed = new Set(events.filter(e => e.type === 'challenge_passed').map(e => e.subject)); const completed = new Set(events.filter(e => e.type === 'lesson_completed').map(e => e.subject))
  // In a strong subject, one hard question answered well with no miss on that idea is enough to skip ahead. The unit's challenge then checks it on new questions.
  const strong = new Set(rateAll(ratingEvidence(events)).filter(strongSubject).map(r => r.academy)); const own = independent(attempts(events)); const missed = new Set(own.filter(a => a.credit === 0).map(a => a.concept)); const hard = new Set(own.filter(a => a.credit === 1 && a.tier >= 4 && a.confidence !== 'unsure' && strong.has(a.academy) && !missed.has(a.concept)).map(a => a.concept))
  const bypassed = new Set(library.lessons.filter(l => !completed.has(l.id) && (passed.has(l.unit) || l.concepts.every(c => known(c) || hard.has(c)))).map(l => l.id))
  return { completed, passed, bypassed, concepts }
}
export const lessonOpen = (l: Lesson, p: Progress, extra: ReadonlySet<string> = new Set()) => l.prerequisites.every(r => p.completed.has(r) || p.bypassed.has(r) || extra.has(r))
export const challengeOpen = (u: Unit, p: Progress) => u.lessons.every(l => p.completed.has(l) || p.bypassed.has(l))

export function buildPlan(i: Input): Plan {
  const { library, profile } = i; const p = progress(library, i.events); const now = Date.parse(i.now)
  const order = new Map(library.lessons.map((l, n) => [l.id, n])); const unitOf = new Map(library.units.map(u => [u.id, u])); const nameOf = new Map(library.academies.map(a => [a.id, a.name])); const conceptName = new Map(library.concepts.map(c => [c.id, c.name]))
  const rating = new Map(i.ratings.map(r => [r.academy, r])); const wanted = new Set(profile.positions.flatMap(x => POSITION_ACADEMIES[x]))
  const skippedAt = new Map(i.events.filter(e => e.type === 'lesson_skipped' || e.type === 'lesson_abandoned').map(e => [e.subject, Date.parse(e.occurred_at)]))

  const level = i.ratings.length ? overall(i.ratings) : null; const lessonWeights = level !== null && level < STARTING_OUT ? STARTING_WEIGHTS : WEIGHTS
  const base = (academy: AcademyId, ids: readonly string[], W: Record<keyof typeof WEIGHTS, number> = WEIGHTS) => {
    const r = rating.get(academy); const why: [number, string][] = []; let s = 0; const add = (n: number, t: string) => { s += n; why.push([n, t]) }
    const gap = WEIGHTS.gap * (1 - (r?.rating ?? 0) / 99); add(gap, r ? `your ${nameOf.get(academy)} rating is ${r.rating}, so there is room to grow` : 'this area has not been measured yet')
    if (r?.lowEvidence && W.lowEvidence) add(W.lowEvidence, 'there is not much evidence here yet')
    const err = ids.find(c => p.concepts.get(c)?.status === 'contrast'); if (err) add(W.confidentError, `you were confident on a missed question about ${conceptName.get(err)}`)
    const conf = ids.find(c => p.concepts.get(c)?.status === 'confirm'); if (conf) add(WEIGHTS.confirm, `an unsure correct answer on ${conceptName.get(conf)} needs a fresh check`)
    if (profile.goals.includes(academy)) add(W.goal, 'you chose it as a goal'); if (wanted.has(academy)) add(W.position, 'it fits your position')
    return { s, why }
  }
  const best = (why: [number, string][]) => [...why].sort((a, b) => b[0] - a[0]).slice(0, 2).map(w => w[1]).join(', and ')
  const planned = new Set<string>(); const usedAcademy = new Map<AcademyId, number>(); const academyRank = (a: AcademyId) => ACADEMY_IDS.indexOf(a)

  const lessonPick = (budget: number, theme?: AcademyId) => library.lessons.flatMap(l => {
    const u = unitOf.get(l.unit); if (!u || planned.has(l.id) || p.completed.has(l.id) || p.bypassed.has(l.id) || l.minutes > budget || !lessonOpen(l, p, planned)) return []
    const b = base(u.academy, l.concepts, lessonWeights); b.s += WEIGHTS.novelty + (usedAcademy.get(u.academy) ?? 0) * WEIGHTS.repeatAcademy + (u.academy === theme ? WEIGHTS.theme : 0)
    const sk = skippedAt.get(l.id); if (sk && now - sk < 3 * 864e5) b.s += WEIGHTS.recentSkip
    return [{ l, u, ...b }]
  }).sort((a, b) => b.s - a.s || academyRank(a.u.academy) - academyRank(b.u.academy) || order.get(a.l.id)! - order.get(b.l.id)!)[0]

  /** Review pools are chosen by due concepts first, then repeated misses, then the largest gap. */
  const reviewPick = (at: number, avoid: ReadonlySet<string>) => library.units.map(u => {
    const ids = [...new Set(u.review.map(x => x.concept))]; const b = base(u.academy, ids); const due = ids.filter(c => { const d = p.concepts.get(c)?.dueAt; return d !== null && d !== undefined && d <= at })
    if (due.length) { b.s += WEIGHTS.dueReview; b.why.push([WEIGHTS.dueReview, `${conceptName.get(due[0]!)} is due for review`]) }
    const miss = ids.find(c => (p.concepts.get(c)?.streakMisses ?? 0) >= 2); if (miss) { b.s += 10; b.why.push([10, `repeated misses on ${conceptName.get(miss)} call for a shorter step back`]) }
    if (avoid.has(u.id)) b.s -= 60
    return { u, ...b }
  }).sort((a, b) => b.s - a.s || academyRank(a.u.academy) - academyRank(b.u.academy))[0]!

  const wish = (u: Unit) => Number(profile.goals.includes(u.academy)) * 2 + Number(wanted.has(u.academy))
  const review = (u: Unit): PlanItem => ({ kind: 'review', id: u.id, minutes: REVIEW_MINUTES, academy: u.academy })
  const first = lessonPick(60); const theme = first?.u.academy ?? reviewPick(now, new Set()).u.academy; const days: PlanDay[] = []; let challenges = 0; const reviewed = new Set<string>()
  const kept = new Map((i.previous?.week_key === i.week ? i.previous.days : []).filter(d => d.items.some(x => done(x, i.events, i.previous!.createdAt))).map(d => [d.date, d]))
  kept.forEach(d => d.items.forEach(x => planned.add(x.id)))

  for (let n = 0; n < 7; n++) {
    const date = addDays(i.startsOn, n); const budget = profile.minutes[weekday(date)]!; const at = Date.parse(`${date}T23:59:59Z`)
    const old = kept.get(date); if (old) { days.push(old); continue }
    if (reviewed.size >= library.units.length) reviewed.clear()
    const rv = reviewPick(at, reviewed); const items: PlanItem[] = []; let why = '', goal = '', repeat = false
    const gate = budget >= CHALLENGE_MINUTES && challenges < (level !== null && level >= 72 ? MAX_CHALLENGES_STRONG : MAX_CHALLENGES) ? [...library.units].sort((a, b) => wish(b) - wish(a)).find(u => !p.passed.has(u.id) && !planned.has(u.id) && u.lessons.every(l => p.completed.has(l) || p.bypassed.has(l) || planned.has(l)) && !days.at(-1)?.items.some(x => u.lessons.includes(x.id))) : undefined
    const pick = budget >= 8 ? lessonPick(budget, n % 2 === 0 ? theme : undefined) : undefined
    if (gate && (n % 2 === 1 || !pick)) {
      challenges++; planned.add(gate.id); items.push({ kind: 'challenge', id: gate.id, minutes: CHALLENGE_MINUTES, academy: gate.academy }); goal = `Show what you know: ${gate.title}`
      why = `By this day the unit's lessons should be finished or already shown, so new examples will test whether the idea transfers.`
    } else if (pick) {
      planned.add(pick.l.id); usedAcademy.set(pick.u.academy, (usedAcademy.get(pick.u.academy) ?? 0) + 1); items.push({ kind: 'lesson', id: pick.l.id, minutes: pick.l.minutes, academy: pick.u.academy }); goal = pick.l.objective
      why = `Chosen because ${best(pick.why)}.`
    }
    const left = budget - items.reduce((a, x) => a + x.minutes, 0)
    if (!items.length || left >= REVIEW_MINUTES) {
      items.push(review(rv.u)); reviewed.add(rv.u.id)
      if (items.length === 1) { goal = `Quick review: ${rv.u.title}`; why = `${budget === 0 ? 'A lighter day. This review is optional. ' : ''}Chosen because ${best(rv.why)}.`; repeat = budget >= 8 }
    }
    for (let room = left - REVIEW_MINUTES, lessons = 0; room >= 10 && budget >= 30 && lessons < 2; lessons++) { const extra = lessonPick(room); if (!extra) break; room -= extra.l.minutes; { planned.add(extra.l.id); usedAcademy.set(extra.u.academy, (usedAcademy.get(extra.u.academy) ?? 0) + 1); items.splice(1, 0, { kind: 'lesson', id: extra.l.id, minutes: extra.l.minutes, academy: extra.u.academy }) } }
    const recovery = reviewPick(at, new Set(items.filter(x => x.kind === 'review').map(x => x.id))).u
    const s = lessonPick(60); const stretch: PlanItem | null = s ? { kind: 'lesson', id: s.l.id, minutes: s.l.minutes, academy: s.u.academy } : null
    days.push({ date, budget, goal, items, why, recovery: review(recovery), stretch, nextReview: addDays(date, 1), repeat })
  }
  days.forEach((d, n) => { d.nextReview = days.slice(n + 1).find(x => x.items.some(y => y.kind !== 'lesson'))?.date ?? addDays(i.startsOn, 7) })
  return { week_key: i.week, startsOn: i.startsOn, createdAt: i.since ?? i.now, updatedAt: i.now, contentVersion: library.version, theme, days, changes: explain(i, theme, nameOf), reason: i.reason }
}

/** Finished means finished after the plan was made. */
export function done(x: PlanItem, events: readonly AppEvent[], since: string): boolean {
  const type = x.kind === 'lesson' ? 'lesson_completed' : x.kind === 'challenge' ? 'challenge_passed' : 'review_completed'
  return events.some(e => e.type === type && e.subject === x.id && (x.kind !== 'review' || e.occurred_at >= since))
}
export type WeekSummary = { attempted: number; missed: number; attemptedTopics: string[]; missedTopics: string[]; skipped: string[]; abandoned: string[]; lessons: string[]; understood: string[]; retained: string[]; days: number }
export function summarise(library: Library, events: readonly AppEvent[], week: string, timeZone = 'America/Toronto'): WeekSummary {
  const own = events.filter(e => e.week_key === week); const before = mastery(attempts(events.filter(e => e.week_key < week))), after = mastery(attempts(events.filter(e => e.week_key <= week)))
  const names = new Map([...library.concepts.map(c => [c.id, c.name] as const), ...library.lessons.map(l => [l.id, l.title] as const)]); const a = attempts(own)
  const subj = (t: AppEvent['type']) => [...new Set(own.filter(e => e.type === t).map(e => names.get(e.subject) ?? e.subject))]
  const topics = (l: typeof a) => [...new Set(l.map(x => names.get(x.concept) ?? x.concept))]
  const became = (s: string) => [...after.values()].filter(c => c.status === s && before.get(c.concept)?.status !== s).map(c => names.get(c.concept) ?? c.concept)
  return { attempted: a.length, missed: a.filter(x => x.credit === 0).length, skipped: subj('lesson_skipped'), abandoned: subj('lesson_abandoned'), lessons: subj('lesson_completed'), understood: became('demonstrated'), retained: became('retained'), days: new Set(own.map(e => localDate(new Date(e.occurred_at), timeZone))).size, attemptedTopics: topics(a), missedTopics: topics(a.filter(x => x.credit === 0)) }
}
export type MonthSummary = { answers: number; full: number; understood: string[]; retained: string[]; missedTopics: string[]; from: number | null; to: number | null; moved: { academy: AcademyId; from: number; to: number }[] }
/** Compares the evidence at the end of a month with the evidence before it. Months use the player's own time zone. */
export function summariseMonth(library: Library, events: readonly AppEvent[], month: string, timeZone = 'America/Toronto'): MonthSummary {
  const of = (e: AppEvent) => localDate(new Date(e.occurred_at), timeZone).slice(0, 7); const old = events.filter(e => of(e) < month), upTo = events.filter(e => of(e) <= month), own = attempts(events.filter(e => of(e) === month))
  const names = new Map(library.concepts.map(c => [c.id, c.name] as const)); const before = mastery(attempts(old)), after = mastery(attempts(upTo)); const became = (s: string) => [...after.values()].filter(c => c.status === s && before.get(c.concept)?.status !== s).map(c => names.get(c.concept) ?? c.concept)
  const placed = (l: readonly AppEvent[]) => l.some(e => e.type === 'assessment_completed' && e.payload.mode !== 'monthly'); const a = placed(old) ? rateAll(ratingEvidence(old)) : null, z = placed(upTo) ? rateAll(ratingEvidence(upTo)) : null
  return { answers: own.length, full: own.filter(x => x.credit === 1).length, understood: became('demonstrated'), retained: became('retained'), missedTopics: [...new Set(own.filter(x => x.credit === 0).map(x => names.get(x.concept) ?? x.concept))], from: a && overall(a), to: z && overall(z), moved: a && z ? z.flatMap((r, i) => (r.rating !== a[i]!.rating ? [{ academy: r.academy, from: a[i]!.rating, to: r.rating }] : [])) : [] }
}
function explain(i: Input, theme: AcademyId, names: Map<AcademyId, string>): string[] {
  const out = [`This week's theme is ${names.get(theme)}.`]; if (!i.previous || i.previous.week_key === i.week) return out
  const s = summarise(i.library, i.events, i.previous.week_key)
  if (i.previous.theme !== theme) out.push(`The theme moved from ${names.get(i.previous.theme)} because your latest evidence points to a bigger opportunity.`)
  if (s.lessons.length) out.push(`You finished ${s.lessons.length} lesson${s.lessons.length > 1 ? 's' : ''}, so the next steps in those units are open.`)
  if (s.skipped.length + s.abandoned.length) out.push('Skipped or unfinished lessons were rescheduled. They did not lower any rating.')
  if (s.retained.length) out.push(`Retained after a delay: ${s.retained.join(', ')}. These come back less often now.`)
  if (!s.attempted && !s.lessons.length) out.push('Nothing was recorded last week, so this plan picks up from where you left off.')
  return out
}
