import type { Plan } from '../engine/planner.ts'
import type { Key, Values } from './keys.ts'

const made = (p: Plan) => p.updatedAt ?? p.createdAt
const newest = <T extends { at: string }>(a: T | undefined, b: T | undefined) => (!a ? b : !b ? a : a.at >= b.at ? a : b)
const byId = <T,>(a: readonly T[], b: readonly T[], id: (x: T) => string) => [...new Map([...b, ...a].map(x => [id(x), x])).values()]
export type Wrapped = { value: unknown; updatedAt: string }
/** Lists are joined. For single values the later edit wins. A finished or further-along assessment always wins over a shorter one. */
export function mergeValue(k: Key, mine: Wrapped, theirs: Wrapped): Wrapped {
  const later = mine.updatedAt >= theirs.updatedAt ? mine : theirs; const updatedAt = later.updatedAt; const m = mine.value as never, t = theirs.value as never; let value: unknown = later.value
  if (k === 'bookmarks') value = [...new Set([...(t as string[]), ...(m as string[])])]
  if (k === 'takeaways') value = byId<Values['takeaways'][number]>(m, t, x => x.id).sort((a, b) => a.at.localeCompare(b.at))
  if (k === 'history') value = byId<Values['history'][number]>(m, t, x => x.at).sort((a, b) => a.at.localeCompare(b.at)).slice(-104)
  if (k === 'drafts') { const a = m as Values['drafts'], b = t as Values['drafts']; value = Object.fromEntries([...new Set([...Object.keys(a), ...Object.keys(b)])].map(id => [id, newest(a[id], b[id])])) }
  if (k === 'plans') { const a = m as Record<string, Plan>, b = t as Record<string, Plan>; value = Object.fromEntries([...new Set([...Object.keys(a), ...Object.keys(b)])].sort().slice(-12).map(w => [w, !a[w] ? b[w] : !b[w] ? a[w] : made(a[w]) >= made(b[w]) ? a[w] : b[w]])) }
  if (k === 'assessment') { const a = m as Values['assessment'], b = t as Values['assessment']; const n = (s: typeof a) => s.entries.filter(e => e.state === 'answered').length; if (a.id === b.id && n(a) !== n(b)) value = n(a) > n(b) ? a : b }
  return { value, updatedAt }
}
