import type { Exercise } from '../content/schema.ts'
import type { Credit, Response } from './types.ts'

export type Feedback = { label: string; chosen: string; why: string; credit: Credit; best?: string }
export type Scored = { credit: Credit; feedback: Feedback[] }
const bucket = (mean: number): Credit => (mean >= 0.999 ? 1 : mean >= 0.5 ? 0.5 : 0)

/**
 * Deterministic rubric scoring. No free text is ever scored.
 * order: exact = 1, one neighbouring swap away = 0.5. reasoning and branch: every part best = 1, average of at least half = 0.5.
 */
export function score(ex: Exercise, r: Response): Scored {
  if (r.kind === 'unknown') return { credit: 0, feedback: [] }
  if (r.kind !== ex.kind) throw new Error(`Response ${r.kind} does not fit ${ex.kind}`)
  const pick = <O extends { id: string; text: string; why: string; credit: Credit }>(list: readonly O[], id: string, label: string): Feedback => {
    const o = list.find(x => x.id === id); if (!o) throw new Error(`Unknown option ${id}`)
    const best = list.find(x => x.credit === 1)
    return { label, chosen: o.text, why: o.why, credit: o.credit, ...(o.credit < 1 && best ? { best: best.text } : {}) }
  }
  if (ex.kind === 'choice' && r.kind === 'choice') { const f = pick(ex.options, r.option, 'Your answer'); return { credit: f.credit, feedback: [f] } }
  if (ex.kind === 'reasoning' && r.kind === 'reasoning') {
    const f = [pick(ex.observation, r.observation, 'Observation'), pick(ex.reason, r.reason, 'Reason'), pick(ex.limit, r.limit, 'Limitation')]
    return { credit: bucket(f.reduce((a, x) => a + x.credit, 0) / 3), feedback: f }
  }
  if (ex.kind === 'order' && r.kind === 'order') {
    const want = ex.steps.map(s => s.id)
    if (r.order.length !== want.length || new Set(r.order).size !== want.length || !r.order.every(x => want.includes(x))) throw new Error('Incomplete order')
    const wrong = want.map((id, i) => (r.order[i] === id ? -1 : i)).filter(i => i >= 0)
    const swap = wrong.length === 2 && wrong[1] === wrong[0]! + 1
    const credit: Credit = wrong.length === 0 ? 1 : swap ? 0.5 : 0
    const name = (id: string) => ex.steps.find(s => s.id === id)!.text
    return { credit, feedback: [{ label: 'Your order', chosen: r.order.map(name).join(' → '), why: credit === 1 ? 'Every step is in order.' : ex.partial, credit, ...(credit < 1 ? { best: want.map(name).join(' → ') } : {}) }] }
  }
  if (ex.kind === 'frame' && r.kind === 'frame') {
    const off = Math.abs(r.t - ex.target); const credit: Credit = off <= ex.tolerance + 1e-6 ? 1 : off <= ex.partialTolerance + 1e-6 ? 0.5 : 0
    return { credit, feedback: [{ label: 'Your frame', chosen: `${r.t.toFixed(2)} s`, why: credit === 1 ? 'Inside the reviewed window.' : credit === 0.5 ? 'Close. You are just outside the reviewed window.' : `That frame is ${off.toFixed(2)} s from the reviewed moment.`, credit, ...(credit < 1 ? { best: `${ex.target.toFixed(2)} s, give or take ${ex.tolerance.toFixed(2)} s` } : {}) }] }
  }
  if (ex.kind === 'branch' && r.kind === 'branch') {
    const f: Feedback[] = []; let node: string | null = ex.start
    for (const step of r.path) {
      if (node !== step.node) throw new Error('Broken branch path')
      const n = ex.nodes.find(x => x.id === step.node)!; const fb = pick(n.options, step.option, n.text); f.push(fb); node = n.options.find(o => o.id === step.option)!.next
    }
    if (node !== null) throw new Error('Unfinished branch')
    return { credit: bucket(f.reduce((a, x) => a + x.credit, 0) / f.length), feedback: f }
  }
  throw new Error('Unsupported exercise')
}
