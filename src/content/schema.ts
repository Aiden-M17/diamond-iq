import { z } from 'zod'

/** Versioned, machine-validated content. Text is always rendered as plain text, never as HTML. */
export const CONTENT_VERSION = 1
export const ACADEMY_IDS = ['hitting', 'pitching', 'infield', 'outfield', 'baserunning', 'iq', 'athletic', 'recovery', 'mental', 'analytics'] as const
export const AcademyId = z.enum(ACADEMY_IDS)
export type AcademyId = z.infer<typeof AcademyId>
export const QUOTAS: Record<AcademyId, number> = { hitting: 12, pitching: 12, infield: 8, outfield: 6, baserunning: 6, iq: 10, athletic: 8, recovery: 6, mental: 5, analytics: 7 }

const id = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/)
const text = z.string().trim().min(1).max(1200)
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/)
export const Tier = z.number().int().min(1).max(5)
export const ReviewStatus = z.enum(['verified', 'draft', 'quarantined'])

export const Source = z.strictObject({
  id, title: text, publisher: text, url: z.url({ protocol: /^https$/ }), checked: isoDate,
  /** What the source says, in our own words. */
  paraphrase: text, confidence: z.enum(['high', 'moderate', 'low']), limitations: text, disagreement: text.optional(),
})
export type Source = z.infer<typeof Source>

export const Clip = z.strictObject({
  id, title: text, 
  /** Streamed from the licensed original on Wikimedia Commons, in preference order. Never cached by the app. */
  files: z.array(z.strictObject({ src: z.url({ protocol: /^https$/, hostname: /^upload\.wikimedia\.org$/ }), type: z.enum(['video/webm', 'video/mp4', 'video/quicktime']) })).min(1),
  sourceUrl: z.url({ protocol: /^https$/ }), creator: text, licence: z.enum(['CC0', 'Public domain', 'CC BY 3.0', 'CC BY 4.0', 'CC BY-SA 3.0', 'CC BY-SA 4.0']), licenceUrl: z.url().optional(), 
  /** Range in the original file, in seconds. All marks use original-file time. */
  start: z.number().min(0), end: z.number().positive(), fps: z.number().positive(), slowMotion: z.boolean(),
  camera: text, observed: text, cannotShow: text, textAlternative: text,
  marks: z.array(z.strictObject({ t: z.number().min(0), label: text })),
  genuine: z.boolean(), review: z.strictObject({ method: text, on: isoDate, status: ReviewStatus }), alternative: id.optional(),
})
export type Clip = z.infer<typeof Clip>

export const DIAGRAMS = ['strike-zone', 'count-leverage', 'spray-field', 'relay-lines', 'route-angles', 'hop-timing', 'lead-distance', 'sequence-chain', 'sample-size', 'movement-plot', 'launch-angle', 'workload-week', 'attention-reset'] as const
const Media = z.strictObject({ clip: id.optional(), diagram: z.enum(DIAGRAMS).optional() })
const Option = z.strictObject({ id, text, credit: z.union([z.literal(0), z.literal(0.5), z.literal(1)]), why: text })
const base = { id, version: z.number().int().positive(), concept: id, tier: Tier, prompt: text, media: Media.optional(), sources: z.array(id), explanation: text, limitation: text.optional(), status: ReviewStatus }

/** Every scored format has an explicit rubric. */
export const Exercise = z.discriminatedUnion('kind', [
  z.strictObject({ ...base, kind: z.literal('choice'), format: z.enum(['prediction', 'observation', 'scenario', 'myth', 'missing-evidence', 'alternative', 'scouting', 'pitch-recognition']), options: z.array(Option).min(3).max(5) }),
  z.strictObject({ ...base, kind: z.literal('order'), steps: z.array(z.strictObject({ id, text })).min(3).max(6), partial: text }),
  z.strictObject({ ...base, kind: z.literal('reasoning'), observation: z.array(Option).min(3).max(4), reason: z.array(Option).min(3).max(4), limit: z.array(Option).min(3).max(4) }),
  z.strictObject({ ...base, kind: z.literal('frame'), target: z.number().min(0), tolerance: z.number().positive(), partialTolerance: z.number().positive(), choices: z.array(z.strictObject({ id, t: z.number().min(0), label: text })).min(3).max(6) }),
  z.strictObject({ ...base, kind: z.literal('branch'), start: id, nodes: z.array(z.strictObject({ id, text, options: z.array(z.strictObject({ id, text, next: id.nullable(), credit: z.union([z.literal(0), z.literal(0.5), z.literal(1)]), why: text })).min(2).max(4) })).min(2).max(5) }),
])
export type Exercise = z.infer<typeof Exercise>
export type ExerciseKind = Exercise['kind']

export const BankItem = z.strictObject({ academy: AcademyId, anchor: z.boolean(), equivalent: z.array(id), exercise: Exercise })
export type BankItem = z.infer<typeof BankItem>

export const Step = z.discriminatedUnion('type', [
  z.strictObject({ type: z.literal('read'), title: text, body: z.array(text).min(1).max(4), media: Media.optional(), sources: z.array(id) }),
  z.strictObject({ type: z.literal('watch'), title: text, clip: id, prompt: text, breakdown: z.array(z.strictObject({ t: z.number().min(0), note: text })) }),
  z.strictObject({ type: z.literal('compare'), title: text, left: Media, right: Media, prompt: text, confounder: text }),
  z.strictObject({ type: z.literal('exercise'), exercise: Exercise, retry: Exercise.optional() }),
  z.strictObject({ type: z.literal('explain'), title: text, prompt: text, model: text, rubric: z.array(text).min(2).max(4) }),
])
export type Step = z.infer<typeof Step>

export const Lesson = z.strictObject({
  id, version: z.number().int().positive(), unit: id, title: text, objective: text, concepts: z.array(id).min(1), prerequisites: z.array(id), minutes: z.number().int().min(4).max(40), positions: z.array(z.enum(['P', 'C', 'IF', 'OF'])),
  steps: z.array(Step).min(5), takeaway: text, goDeeper: z.array(id).min(1), stretch: text, status: ReviewStatus,
})
export type Lesson = z.infer<typeof Lesson>

export const Unit = z.strictObject({ id, academy: AcademyId, title: text, summary: text, lessons: z.array(id).min(3), challenge: z.array(Exercise).min(4), review: z.array(Exercise).min(3) })
export type Unit = z.infer<typeof Unit>
export const Concept = z.strictObject({ id, academy: AcademyId, name: text, prerequisites: z.array(id) })
export type Concept = z.infer<typeof Concept>
export const Academy = z.strictObject({ id: AcademyId, name: text, tagline: text, roadmap: z.array(text) })
export type Academy = z.infer<typeof Academy>

export const Library = z.strictObject({ version: z.number().int(), academies: z.array(Academy).length(10), concepts: z.array(Concept), sources: z.array(Source), clips: z.array(Clip), bank: z.array(BankItem), units: z.array(Unit), lessons: z.array(Lesson) })
export type Library = z.infer<typeof Library>
