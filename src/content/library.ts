import { ACADEMY_IDS, CONTENT_VERSION, type BankItem, type Lesson, type Library, type Source, type Unit } from './schema.ts'
import { academies, concepts } from './taxonomy.ts'
import { clips } from './clips.ts'
import { videoBank } from './bank/video.ts'

const src = import.meta.glob<{ sources: Source[] }>('./sources/*.ts', { eager: true })
const bank = import.meta.glob<{ bank: BankItem[] }>(['./bank/*.ts', '!./bank/video.ts'], { eager: true })
const units = import.meta.glob<{ unit: Unit; lessons: Lesson[] }>('./units/*.ts', { eager: true })
const ok = <T extends { status: string }>(x: T) => x.status === 'verified'
const list = Object.values(units).sort((a, b) => ACADEMY_IDS.indexOf(a.unit.academy) - ACADEMY_IDS.indexOf(b.unit.academy))

/** Drafts and quarantined entries never reach the app. */
export const library: Library = {
  version: CONTENT_VERSION, academies, concepts, sources: Object.values(src).flatMap(m => m.sources), clips: clips.filter(c => c.review.status === 'verified'),
  bank: [...Object.values(bank).flatMap(m => m.bank), ...videoBank].filter(b => ok(b.exercise)),
  units: list.map(m => ({ ...m.unit, challenge: m.unit.challenge.filter(ok), review: m.unit.review.filter(ok) })), lessons: list.flatMap(m => m.lessons).filter(ok),
}
export const lessonById = new Map(library.lessons.map(l => [l.id, l])); export const unitById = new Map(library.units.map(u => [u.id, u])); export const clipById = new Map(library.clips.map(c => [c.id, c]))
export const sourceById = new Map(library.sources.map(s => [s.id, s])); export const conceptById = new Map(library.concepts.map(c => [c.id, c])); export const academyById = new Map(library.academies.map(a => [a.id, a])); export const unitByAcademy = new Map(library.units.map(u => [u.academy, u]))
