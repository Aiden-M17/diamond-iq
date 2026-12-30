import type { WeekConfig } from './types.ts'
export const DEFAULT_WEEK: WeekConfig = { timeZone: 'America/Toronto', weekday: 6, hour: 8 }

const cache = new Map<string, Intl.DateTimeFormat>()
function parts(at: Date, timeZone: string) {
  let f = cache.get(timeZone)
  if (!f) { f = new Intl.DateTimeFormat('en-CA', { timeZone, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit' }); cache.set(timeZone, f) }
  const p = Object.fromEntries(f.formatToParts(at).map(x => [x.type, x.value])); return { date: `${p.year}-${p.month}-${p.day}`, hour: Number(p.hour) }
}
export const addDays = (date: string, n: number) => new Date(Date.parse(`${date}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10)
export const weekday = (date: string) => new Date(`${date}T00:00:00Z`).getUTCDay()
export const daysBetween = (a: string, b: string) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 864e5)
export const localDate = (at: Date, timeZone: string) => parts(at, timeZone).date

/** The local calendar date that starts the current learning week. Uses the wall clock, so daylight saving cannot move the boundary. */
export function weekKey(at: Date, c: WeekConfig = DEFAULT_WEEK): string {
  const p = parts(at, c.timeZone); const back = (weekday(p.date) - c.weekday + 7) % 7
  return addDays(p.date, -(back === 0 && p.hour < c.hour ? 7 : back))
}
