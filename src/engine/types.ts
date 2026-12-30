import type { AcademyId, Exercise } from '../content/schema.ts'

export type Confidence = 'unknown' | 'unsure' | 'fairly' | 'confident'
export type Credit = 0 | 0.5 | 1
export type Response =
  | { kind: 'choice'; option: string }
  | { kind: 'order'; order: string[] }
  | { kind: 'reasoning'; observation: string; reason: string; limit: string }
  | { kind: 'frame'; t: number }
  | { kind: 'branch'; path: { node: string; option: string }[] }
  | { kind: 'unknown' }

/** Independent contexts count toward ratings. Practice inside a lesson does not. */
export type AttemptContext = 'assessment' | 'lesson' | 'challenge' | 'review'
export type AttemptPayload = { exercise: string; version: number; concept: string; academy: AcademyId; tier: number; credit: Credit; confidence: Confidence; context: AttemptContext; session: string; retry?: boolean; ms?: number }

type Base = { event_id: string; occurred_at: string; week_key: string; subject: string }
export type AppEvent =
  | (Base & { type: 'attempt_recorded'; payload: AttemptPayload })
  | (Base & { type: 'lesson_completed'; payload: { version: number; minutes: number } })
  | (Base & { type: 'lesson_skipped' | 'lesson_abandoned'; payload: { reason?: string } })
  | (Base & { type: 'review_completed'; payload: { credits: number; count: number } })
  | (Base & { type: 'challenge_passed'; payload: { credits: number; count: number; testOut: boolean } })
  | (Base & { type: 'assessment_completed'; payload: { mode: AssessmentMode; contentVersion: number } })
export type EventType = AppEvent['type']

export type AssessmentMode = 'full' | 'monthly' | 'quarterly'
export type AssessmentEntry = {
  domain: AcademyId; position: number; tier: number; shuffle: number; exercise: Exercise; clip?: string
  state: 'open' | 'answered' | 'skipped'; response?: Response; credit?: Credit; confidence?: Confidence; at?: string; ms?: number
  replaced?: { id: string; reason: 'media-unavailable' }[]
}
export type AssessmentSession = {
  id: string; mode: AssessmentMode; seed: number; contentVersion: number; startedAt: string; updatedAt: string
  order: AcademyId[]; quotas: Record<AcademyId, number>; entries: AssessmentEntry[]; recent: string[]; completedAt?: string; breaksSeen: AcademyId[]
}

export type Position = 'P' | 'C' | 'IF' | 'OF'
export type Profile = {
  alias: string; positions: Position[]; bats: 'left' | 'right' | 'switch' | 'unset'; throws: 'left' | 'right' | 'unset'
  experience: 'new' | 'some' | 'experienced' | 'advanced'; goals: AcademyId[]; strength?: AcademyId; band?: 'recreational' | 'competitive' | 'elite'
  /** Minutes for Sunday to Saturday. 0 means an optional quick review only. */
  minutes: [number, number, number, number, number, number, number]
}
export type WeekConfig = { timeZone: string; weekday: number; hour: number }
