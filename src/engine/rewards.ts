import type { AppEvent, WeekConfig } from './types.ts'
import { addDays, daysBetween, localDate } from './week.ts'

/** Mirrors supabase/migrations/0001_init.sql. XP measures participation, never knowledge. Caps use UTC days. */
export const XP = { lesson_completed: { xp: 40, cap: 5 }, review_completed: { xp: 20, cap: 2 }, challenge_passed: { xp: 60, cap: 3 }, assessment_completed: { xp: 100, cap: 1 } } as const
export type Award = { key: string; type: keyof typeof XP; xp: number; week_key: string; at: string }
export const sortEvents = (events: readonly AppEvent[]) => [...new Map(events.map(e => [e.event_id, e])).values()].sort((a, b) => a.occurred_at.localeCompare(b.occurred_at) || a.event_id.localeCompare(b.event_id))

export function awards(events: readonly AppEvent[]): Award[] {
  const out = new Map<string, Award>(); const perDay = new Map<string, number>()
  for (const e of sortEvents(events)) {
    if (!(e.type in XP)) continue; const type = e.type as keyof typeof XP; const day = e.occurred_at.slice(0, 10)
    const key = type === 'review_completed' ? `${type}:${e.subject}:${day}` : `${type}:${e.subject}`; const slot = `${type}:${day}`; const n = perDay.get(slot) ?? 0
    if (out.has(key) || n >= XP[type].cap) continue
    perDay.set(slot, n + 1); out.set(key, { key, type, xp: XP[type].xp, week_key: e.week_key, at: e.occurred_at })
  }
  return [...out.values()]
}
const ACTIVE = new Set<AppEvent['type']>(['lesson_completed', 'review_completed', 'challenge_passed', 'assessment_completed'])
export type Streak = { current: number; best: number; freezes: number; frozenDays: string[]; activeDays: string[]; today: boolean }

/** One finished review keeps the day. Every 7 active days earns a freeze, at most 2 held. A missed day uses one automatically. */
export function streak(events: readonly AppEvent[], now: Date, c: WeekConfig): Streak {
  const days = [...new Set(events.filter(e => ACTIVE.has(e.type)).map(e => localDate(new Date(e.occurred_at), c.timeZone)))].sort(); const today = localDate(now, c.timeZone)
  let current = 0, best = 0, freezes = 0, count = 0; const frozenDays: string[] = []; let prev: string | null = null
  const gap = (until: string) => { if (!prev) return; const missed = daysBetween(prev, until) - 1; if (missed <= 0) return; if (missed <= freezes) { freezes -= missed; for (let i = 1; i <= missed; i++) frozenDays.push(addDays(prev, i)) } else current = 0 }
  for (const d of days) { if (d > today) continue; gap(d); current++; count++; best = Math.max(best, current); if (count % 7 === 0) freezes = Math.min(2, freezes + 1); prev = d }
  if (prev && prev < today) gap(today)
  return { current, best, freezes, frozenDays, activeDays: days, today: days.includes(today) }
}

export type Badge = { id: string; name: string; how: string; earned: boolean }
export function badges(events: readonly AppEvent[], best: number, retained: number, units: number): Badge[] {
  const n = (t: AppEvent['type']) => new Set(events.filter(e => e.type === t).map(e => e.subject)).size
  const academies = new Set(events.flatMap(e => (e.type === 'attempt_recorded' && e.payload.context !== 'assessment' ? [e.payload.academy] : []))).size
  return [
    { id: 'placed', name: 'Placed', how: 'Finish the full assessment', earned: events.some(e => e.type === 'assessment_completed' && e.payload.mode !== 'monthly') },
    { id: 'first-lesson', name: 'First rep', how: 'Finish one lesson', earned: n('lesson_completed') >= 1 },
    { id: 'ten-lessons', name: 'Ten deep', how: 'Finish ten different lessons', earned: n('lesson_completed') >= 10 },
    { id: 'gate', name: 'Through the gate', how: 'Pass a mastery challenge', earned: n('challenge_passed') >= 1 },
    { id: 'five-tool', name: 'Five academies', how: 'Study in five different academies', earned: academies >= 5 },
    { id: 'week', name: 'Steady week', how: 'Reach a 7-day streak', earned: best >= 7 },
    { id: 'month', name: 'Steady month', how: 'Reach a 30-day streak', earned: best >= 30 },
    { id: 'retained', name: 'It stuck', how: 'Retain five concepts on later, new examples', earned: retained >= 5 },
    { id: 'all-units', name: 'All ten gates', how: 'Pass a challenge in every academy', earned: units >= 10 },
  ]
}
