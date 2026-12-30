import { readFileSync } from 'node:fs'
import { ACADEMY_IDS, Library, QUOTAS, type Exercise } from '../src/content/schema.ts'
import { unitPlan } from '../src/content/taxonomy.ts'
import { createServer } from 'vite'

/** Loads content exactly as the app does, then checks integrity. Exits 1 on any error. */
const server = await createServer({ configFile: false, server: { middlewareMode: true, ws: false }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true } })
const { library } = (await server.ssrLoadModule('/src/content/library.ts')) as typeof import('../src/content/library.ts')
const { clips } = (await server.ssrLoadModule('/src/content/clips.ts')) as typeof import('../src/content/clips.ts')
await server.close()
const errors: string[] = [], warnings: string[] = []; const err = (s: string) => errors.push(s)
const parsed = Library.safeParse(library); if (!parsed.success) parsed.error.issues.slice(0, 40).forEach(i => err(`${i.path.join('.')}: ${i.message}`))

const ids = new Set<string>(); const uniq = (id: string, what: string) => { if (ids.has(id)) err(`Duplicate id ${id} (${what})`); ids.add(id) }
library.sources.forEach(s => uniq(s.id, 'source')); library.concepts.forEach(c => uniq(c.id, 'concept')); library.clips.forEach(c => uniq(c.id, 'clip')); library.units.forEach(u => uniq(u.id, 'unit')); library.lessons.forEach(l => uniq(l.id, 'lesson'))
const concept = new Map(library.concepts.map(c => [c.id, c])), clip = new Map(library.clips.map(c => [c.id, c])), source = new Set(library.sources.map(s => s.id)); const usedClips = new Map<string, Set<string>>()
const cite = (list: readonly string[], where: string) => list.forEach(s => { if (!source.has(s)) err(`${where}: unknown source ${s}`) })
const film = (id: string | undefined, where: string) => { if (!id) return; if (!clip.has(id)) return err(`${where}: unknown or unreleased clip ${id}`); (usedClips.get(id) ?? usedClips.set(id, new Set()).get(id)!).add(where) }
const prompts = new Map<string, string>(); let lists = 0, longest = 0
const optionList = (o: readonly { id: string; text: string; credit: number }[], where: string) => {
  if (new Set(o.map(x => x.id)).size !== o.length) err(`${where}: repeated option id`); if (new Set(o.map(x => x.text)).size !== o.length) err(`${where}: repeated option text`)
  if (o.filter(x => x.credit === 1).length !== 1) err(`${where}: needs exactly one full-credit option`)
  lists++; const best = o.find(x => x.credit === 1); if (best && o.every(x => x === best || x.text.length < best.text.length)) longest++
}
function exercise(x: Exercise, academy: string) {
  uniq(x.id, 'exercise'); const c = concept.get(x.concept); if (!c) err(`${x.id}: unknown concept`); else if (c.academy !== academy) err(`${x.id}: concept belongs to ${c.academy}`)
  cite(x.sources, x.id); film(x.media?.clip, x.id); const key = x.prompt.toLowerCase().replace(/\W+/g, ' ').trim(); if (prompts.has(key)) err(`${x.id}: same prompt as ${prompts.get(key)}`); prompts.set(key, x.id)
  if (x.kind === 'choice') optionList(x.options, x.id)
  if (x.kind === 'reasoning') { optionList(x.observation, `${x.id}/observation`); optionList(x.reason, `${x.id}/reason`); optionList(x.limit, `${x.id}/limit`) }
  if (x.kind === 'order' && new Set(x.steps.map(s => s.text)).size !== x.steps.length) err(`${x.id}: repeated step`)
  if (x.kind === 'frame') {
    const k = x.media?.clip ? clip.get(x.media.clip) : undefined; if (!k) err(`${x.id}: frame exercise needs a clip`)
    else for (const t of [x.target, ...x.choices.map(o => o.t)]) if (t < k.start || t > k.end) err(`${x.id}: ${t} is outside ${k.id}`)
    if (x.partialTolerance < x.tolerance) err(`${x.id}: tolerance order`); if (x.choices.filter(o => Math.abs(o.t - x.target) <= x.tolerance).length !== 1) err(`${x.id}: exactly one listed frame must be correct`)
  }
  if (x.kind === 'branch') { const n = new Map(x.nodes.map(y => [y.id, y])); const seen = new Set<string>(); const walk = (id: string, path: string[]) => { if (path.includes(id)) return void err(`${x.id}: loop`); const y = n.get(id); if (!y) return void err(`${x.id}: missing node ${id}`); seen.add(id); y.options.forEach(o => { if (o.next) walk(o.next, [...path, id]) }) }; walk(x.start, []); if (seen.size !== n.size) err(`${x.id}: unreachable node`); x.nodes.forEach(y => optionList(y.options, `${x.id}/${y.id}`)) }
}
const bank = new Map(library.bank.map(b => [b.exercise.id, b]))
for (const b of library.bank) {
  exercise(b.exercise, b.academy)
  for (const e of b.equivalent) { const o = bank.get(e); if (!o) err(`${b.exercise.id}: missing equivalent ${e}`); else { if (o.academy !== b.academy) err(`${b.exercise.id}: equivalent in another academy`); if (Math.abs(o.exercise.tier - b.exercise.tier) > 1) err(`${b.exercise.id}: equivalent tier too far`); if (!b.exercise.media?.clip && !o.equivalent.includes(b.exercise.id)) err(`${b.exercise.id}: equivalent ${e} is not symmetric`) } }
  if (b.exercise.media?.clip && !b.equivalent.some(e => !bank.get(e)?.exercise.media?.clip)) err(`${b.exercise.id}: film item needs an equivalent without film`)
}
for (const a of ACADEMY_IDS) {
  const own = library.bank.filter(b => b.academy === a); if (own.length < 2 * QUOTAS[a]) err(`${a}: ${own.length} diagnostic items, needs ${2 * QUOTAS[a]}`); for (let t = 1; t <= 5; t++) if (!own.some(b => b.exercise.tier === t)) err(`${a}: no tier ${t}`)
  if (!own.some(b => b.anchor && b.exercise.tier === 3)) err(`${a}: no anchor`); const u = library.units.find(x => x.academy === a); if (!u) { err(`${a}: no unit`); continue }
  if ([u.id, ...u.lessons].join() !== unitPlan[a].join()) err(`${a}: ids differ from unitPlan`); u.challenge.forEach(x => exercise(x, a)); u.review.forEach(x => exercise(x, a)); if (u.challenge.length < 5 || u.review.length < 5) err(`${u.id}: challenge or review pool too small`)
}
const lesson = new Map(library.lessons.map(l => [l.id, l]))
for (const l of library.lessons) {
  const u = library.units.find(x => x.id === l.unit); if (!u?.lessons.includes(l.id)) { err(`${l.id}: not in its unit`); continue }
  cite(l.goDeeper, l.id); l.concepts.forEach(c => { if (!concept.has(c)) err(`${l.id}: unknown concept ${c}`) }); if (l.steps.filter(s => s.type === 'exercise').length < 2) err(`${l.id}: needs exercises`)
  for (const s of l.steps) {
    if (s.type === 'exercise') { exercise(s.exercise, u.academy); if (s.retry) exercise(s.retry, u.academy); else warnings.push(`${s.exercise.id}: no retry example`) }
    if (s.type === 'read') { cite(s.sources, l.id); film(s.media?.clip, l.id) } if (s.type === 'compare') { film(s.left.clip, l.id); film(s.right.clip, l.id) }
    if (s.type === 'watch') { film(s.clip, l.id); const k = clip.get(s.clip); s.breakdown.forEach(b => { if (k && (b.t < k.start || b.t > k.end)) err(`${l.id}: ${b.t} is outside ${k.id}`) }) }
  }
}
const cycle = (get: (id: string) => readonly string[] | undefined, all: Iterable<string>, what: string) => { const state = new Map<string, 1 | 2>(); const go = (id: string): void => { if (state.get(id) === 2) return; if (state.get(id) === 1) return void err(`${what} cycle at ${id}`); state.set(id, 1); const p = get(id); if (!p) err(`${what}: missing prerequisite ${id}`); p?.forEach(go); state.set(id, 2) }; for (const id of all) go(id) }
cycle(id => lesson.get(id)?.prerequisites, lesson.keys(), 'Lesson'); cycle(id => concept.get(id)?.prerequisites, concept.keys(), 'Concept')
for (const c of library.clips) { if (c.end <= c.start) err(`${c.id}: range`); c.marks.forEach(m => { if (m.t < c.start || m.t > c.end) err(`${c.id}: mark ${m.t}`) }); if (c.alternative && !clip.has(c.alternative)) err(`${c.id}: missing alternative`); if (c.licence.startsWith('CC') && !c.licenceUrl) err(`${c.id}: licence link`); if (!usedClips.has(c.id)) warnings.push(`${c.id}: not used`) }
const files = ['clips.ts', 'library.ts'].map(f => readFileSync(new URL(`../src/content/${f}`, import.meta.url), 'utf8')).join(''); if (/<script|javascript:/i.test(files + JSON.stringify(library))) err('Script-like text in content'); if (/[\u2014\u2013]/.test(JSON.stringify(library))) warnings.push('Long dash in content')
if (longest / lists > 0.4) err(`Best answer is longest in ${Math.round((100 * longest) / lists)}% of lists`)

const withFilm = library.lessons.filter(l => l.steps.some(s => s.type === 'watch')).length; const genuine = library.clips.filter(c => c.genuine).length
console.log(JSON.stringify({ contentVersion: library.version, lessons: library.lessons.length, academies: library.units.length, diagnosticItems: library.bank.length, diagnosticFilmItems: library.bank.filter(b => b.exercise.media?.clip).length, challengeItems: library.units.reduce((n, u) => n + u.challenge.length, 0), reviewItems: library.units.reduce((n, u) => n + u.review.length, 0), lessonExercises: library.lessons.reduce((n, l) => n + l.steps.reduce((m, s) => m + (s.type === 'exercise' ? 1 + (s.retry ? 1 : 0) : 0), 0), 0), sources: library.sources.length, clips: library.clips.length, genuineClips: `${genuine}/${library.clips.length}`, lessonsWithFilm: `${withFilm}/${library.lessons.length}`, unreleasedClips: clips.length - library.clips.length, bestAnswerLongest: `${Math.round((100 * longest) / lists)}%` }, null, 2))
warnings.forEach(w => console.log('warning:', w)); errors.forEach(e => console.error('error:', e)); console.log(errors.length ? `${errors.length} errors` : 'Content is valid.'); process.exit(errors.length ? 1 : 0)
