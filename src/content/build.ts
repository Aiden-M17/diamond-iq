import type { Exercise, Lesson, Step } from './schema.ts'

/** Small authoring helpers. Options are listed as [text, credit, why]. */
export type Opt = [text: string, credit: 0 | 0.5 | 1, why: string]
type Media = { clip?: string; diagram?: NonNullable<NonNullable<Exercise['media']>['diagram']> }
type Common = { id: string; concept: string; tier: number; prompt: string; explanation: string; limitation?: string; sources?: string[] } & Media
type Format = Extract<Exercise, { kind: 'choice' }>['format']
const ids = ['a', 'b', 'c', 'd', 'e'] as const
const opts = (list: Opt[]) => list.map(([text, credit, why], i) => ({ id: ids[i]!, text, credit, why }))
const base = ({ sources = [], clip, diagram, limitation, ...c }: Common) => ({ ...c, version: 1, sources, status: 'verified' as const, ...(limitation ? { limitation } : {}), ...(clip || diagram ? { media: { ...(clip ? { clip } : {}), ...(diagram ? { diagram } : {}) } } : {}) })

export const choice = (format: Format, c: Common, options: Opt[]): Exercise => ({ ...base(c), kind: 'choice', format, options: opts(options) })
/** Steps are written in the correct order. The app shuffles them. */
export const order = (c: Common, steps: string[]): Exercise => ({ ...base(c), kind: 'order', steps: steps.map((text, i) => ({ id: `step-${i + 1}`, text })), partial: 'Half credit when one swap of two neighbouring steps would give the correct order.' })
export const reasoning = (c: Common, observation: Opt[], reason: Opt[], limit: Opt[]): Exercise => ({ ...base(c), kind: 'reasoning', observation: opts(observation), reason: opts(reason), limit: opts(limit) })
/** choices are the non-drag alternative to scrubbing. Times are in original-file seconds. */
export const frame = (c: Common & { clip: string }, target: number, tolerance: number, partialTolerance: number, choices: [t: number, label: string][]): Exercise => ({ ...base(c), kind: 'frame', target, tolerance, partialTolerance, choices: choices.map(([t, label], i) => ({ id: ids[i]!, t, label })) })
export type Node = [id: string, text: string, options: [...Opt, next: string | null][]]
export const branch = (c: Common, nodes: Node[]): Exercise => ({ ...base(c), kind: 'branch', start: nodes[0]![0], nodes: nodes.map(([id, text, options]) => ({ id, text, options: options.map(([t, credit, why, next], i) => ({ id: ids[i]!, text: t, credit, why, next })) })) })

export const read = (title: string, body: string[], sources: string[] = [], media?: Media): Step => ({ type: 'read', title, body, sources, ...(media ? { media } : {}) })
export const watch = (title: string, clip: string, prompt: string, breakdown: [t: number, note: string][]): Step => ({ type: 'watch', title, clip, prompt, breakdown: breakdown.map(([t, note]) => ({ t, note })) })
export const compare = (title: string, left: Media, right: Media, prompt: string, confounder: string): Step => ({ type: 'compare', title, left, right, prompt, confounder })
export const ask = (exercise: Exercise, retry?: Exercise): Step => ({ type: 'exercise', exercise, ...(retry ? { retry } : {}) })
export const explain = (title: string, prompt: string, model: string, rubric: string[]): Step => ({ type: 'explain', title, prompt, model, rubric })
export const lesson = (l: Omit<Lesson, 'version' | 'status'>): Lesson => ({ ...l, version: 1, status: 'verified' })
