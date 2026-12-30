import { z } from 'zod'
import type { AcademyId } from '../content/schema.ts'
import { AcademyId as Academy, Exercise, Tier } from '../content/schema.ts'
import type { Rating } from '../engine/placement.ts'
import type { Plan } from '../engine/planner.ts'
import type { AssessmentSession, Profile, Response, Confidence } from '../engine/types.ts'

export type Settings = { theme: 'system' | 'light' | 'dark'; motion: 'system' | 'reduced'; textScale: 1 | 1.15 | 1.3; contrast: boolean; timeZone: string; hour: number; reminders: boolean; keepFilm: boolean }
export type Takeaway = { id: string; text: string; lesson: string; at: string }
export type Snapshot = { at: string; reason: 'assessment' | 'weekly'; overall: number; ratings: Rating[] }
export type LessonDraft = { step: number; answers: Record<string, { response: Response; confidence: Confidence }>; version: number; startedAt: string; at: string }
export type Report = { content: string; issue: string; at: string }
export type Values = {
  profile: Profile; settings: Settings; assessment: AssessmentSession; plans: Record<string, Plan>; history: Snapshot[]; takeaways: Takeaway[]; bookmarks: string[]; drafts: Record<string, LessonDraft>; reports: Report[]; seenreveal: string; dismissed: string[]
}
export type Key = keyof Values
export const KEYS: Key[] = ['profile', 'settings', 'assessment', 'plans', 'history', 'takeaways', 'bookmarks', 'drafts', 'reports', 'seenreveal', 'dismissed']
/** Reports stay on the device. Everything else follows the player when sync is on. */
export const SYNCED: Key[] = ['profile', 'settings', 'assessment', 'plans', 'history', 'takeaways', 'bookmarks', 'drafts', 'seenreveal']
export const defaultSettings: Settings = { theme: 'system', motion: 'system', textScale: 1, contrast: false, timeZone: 'America/Toronto', hour: 8, reminders: false, keepFilm: false }

const iso = z.string().max(40).refine(s => !Number.isNaN(Date.parse(s))); const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/)
const Event = z.object({ event_id: z.uuid(), type: z.enum(['attempt_recorded', 'lesson_completed', 'lesson_skipped', 'lesson_abandoned', 'review_completed', 'challenge_passed', 'assessment_completed']), subject: z.string().max(80), occurred_at: iso, week_key: date, payload: z.record(z.string(), z.unknown()) }).superRefine((e, c) => { if (e.type === 'attempt_recorded' && !Attempt.safeParse(e.payload).success) c.addIssue({ code: 'custom', message: 'Bad attempt' }) })
const Attempt = z.object({ exercise: z.string().max(80), version: z.number(), concept: z.string().max(80), academy: Academy, tier: z.number().min(1).max(5), credit: z.union([z.literal(0), z.literal(0.5), z.literal(1)]), confidence: z.enum(['unknown', 'unsure', 'fairly', 'confident']), context: z.enum(['assessment', 'lesson', 'challenge', 'review']), session: z.string().max(80) }).loose()
export const alias = z.string().trim().min(2).max(24).regex(/^[^<>@/\\\p{C}]+$/u, 'Use letters, numbers and spaces only')
export const ProfileSchema = z.object({ alias, positions: z.array(z.enum(['P', 'C', 'IF', 'OF'])), bats: z.enum(['left', 'right', 'switch', 'unset']), throws: z.enum(['left', 'right', 'unset']), experience: z.enum(['new', 'some', 'experienced', 'advanced']), goals: z.array(Academy), strength: Academy.optional(), band: z.enum(['recreational', 'competitive', 'elite']).optional(), minutes: z.array(z.number().int().min(0).max(60)).length(7) })
const SettingsSchema = z.object({ theme: z.enum(['system', 'light', 'dark']), motion: z.enum(['system', 'reduced']), textScale: z.union([z.literal(1), z.literal(1.15), z.literal(1.3)]), contrast: z.boolean(), timeZone: z.string().max(60).refine(t => { try { new Intl.DateTimeFormat('en', { timeZone: t }); return true } catch { return false } }), hour: z.number().int().min(0).max(23), reminders: z.boolean(), keepFilm: z.boolean() })
const Confident = z.enum(['unknown', 'unsure', 'fairly', 'confident']); const short = z.string().max(80); const long = z.string().max(2000); const credit = z.union([z.literal(0), z.literal(0.5), z.literal(1)])
const ResponseSchema = z.discriminatedUnion('kind', [z.object({ kind: z.literal('unknown') }), z.object({ kind: z.literal('choice'), option: short }), z.object({ kind: z.literal('reasoning'), observation: short, reason: short, limit: short }), z.object({ kind: z.literal('order'), order: z.array(short).max(10) }), z.object({ kind: z.literal('frame'), t: z.number() }), z.object({ kind: z.literal('branch'), path: z.array(z.object({ node: short, option: short })).max(10) })])
const Entry = z.looseObject({ domain: Academy, position: z.number().int(), tier: Tier, shuffle: z.number(), exercise: Exercise, state: z.enum(['open', 'skipped', 'answered']), response: ResponseSchema.optional(), confidence: Confident.optional(), credit: credit.optional(), clip: short.optional(), replaced: z.array(z.looseObject({ id: short })).optional() }).refine(e => e.state !== 'answered' || (e.response && e.confidence && e.credit !== undefined))
const everyAcademy = z.record(Academy, z.number().int().min(0).max(40))
const AssessmentSchema = z.object({ id: short, mode: z.enum(['full', 'monthly', 'quarterly']), seed: z.number(), contentVersion: z.number(), startedAt: iso, updatedAt: iso, completedAt: iso.optional(), order: z.array(Academy).length(10), quotas: everyAcademy, entries: z.array(Entry).max(200), recent: z.array(short), breaksSeen: z.array(Academy) })
const Item = z.object({ kind: z.enum(['lesson', 'challenge', 'review']), id: short, minutes: z.number(), academy: Academy })
const PlanSchema = z.looseObject({ week_key: date, startsOn: date, createdAt: iso, updatedAt: iso.optional(), theme: Academy, changes: z.array(long), reason: z.enum(['placement', 'weekly', 'updated']), days: z.array(z.object({ date, budget: z.number(), goal: long, items: z.array(Item).min(1).max(8), why: long, recovery: Item, stretch: Item.nullable(), nextReview: date, repeat: z.boolean() })).length(7) })
const RatingSchema = z.object({ academy: Academy, rating: z.number(), estimate: z.number(), cap: z.number(), provenTier: z.number(), lowEvidence: z.boolean(), items: z.number(), earned: z.number(), accuracy: z.number(), fullByTier: z.array(z.number()), unknown: z.number() })
export const Backup = z.object({
  format: z.literal('diamond-iq-backup'), version: z.literal(1), exportedAt: iso, events: z.array(Event).max(40000),
  values: z.object({ profile: ProfileSchema, settings: SettingsSchema, assessment: AssessmentSchema, plans: z.record(date, PlanSchema), history: z.array(z.looseObject({ at: iso, reason: z.enum(['assessment', 'weekly']), overall: z.number().min(0).max(99), ratings: z.array(RatingSchema).length(10) })), takeaways: z.array(z.object({ id: z.string(), text: z.string().max(500), lesson: z.string(), at: iso })), bookmarks: z.array(z.string().max(80)), drafts: z.record(z.string(), z.object({ step: z.number().int().min(0), answers: z.record(z.string(), z.object({ response: ResponseSchema, confidence: Confident })), version: z.number(), startedAt: iso, at: iso })), reports: z.array(z.object({ content: z.string().max(80), issue: z.string().max(60), at: iso })), seenreveal: z.string(), dismissed: z.array(z.string()) }).partial(),
})
export type Backup = z.infer<typeof Backup>
export type { AcademyId }
