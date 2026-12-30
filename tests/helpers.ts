import type { Exercise } from '../src/content/schema.ts'
import type { Response } from '../src/engine/types.ts'
type O = { id: string; credit: number }
const by = (list: readonly O[], f: (a: O, b: O) => number) => [...list].sort(f)[0]!.id
const make = (ex: Exercise, pick: (l: readonly O[]) => string, orderMode: 'best' | 'worst' | 'partial'): Response => {
  if (ex.kind === 'choice') return { kind: 'choice', option: pick(ex.options) }
  if (ex.kind === 'reasoning') return { kind: 'reasoning', observation: pick(ex.observation), reason: pick(ex.reason), limit: pick(ex.limit) }
  if (ex.kind === 'frame') return { kind: 'frame', t: orderMode === 'best' ? ex.target : orderMode === 'partial' ? ex.target + (ex.tolerance + ex.partialTolerance) / 2 : ex.target + ex.partialTolerance * 3 + 1 }
  if (ex.kind === 'order') { const o = ex.steps.map(s => s.id); if (orderMode === 'worst') o.push(o.shift()!); if (orderMode === 'partial') [o[0], o[1]] = [o[1]!, o[0]!]; return { kind: 'order', order: o } }
  const path: { node: string; option: string }[] = []; let n: string | null = ex.start
  while (n) { const node: Extract<Exercise, { kind: 'branch' }>['nodes'][number] = ex.nodes.find(x => x.id === n)!; const option = pick(node.options); path.push({ node: n, option }); n = node.options.find(o => o.id === option)!.next }
  return { kind: 'branch', path }
}
export const best = (ex: Exercise) => make(ex, l => by(l, (a, b) => b.credit - a.credit), 'best')
export const worst = (ex: Exercise) => make(ex, l => by(l, (a, b) => a.credit - b.credit), 'worst')
export const partial = (ex: Exercise) => make(ex, l => by(l, (a, b) => Math.abs(a.credit - 0.5) - Math.abs(b.credit - 0.5)), 'partial')
