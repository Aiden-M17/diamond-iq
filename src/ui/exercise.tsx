import { useMemo, useRef, useState } from 'react'
import { sourceById } from '../content/library.ts'
import type { Exercise } from '../content/schema.ts'
import { hash, shuffled, shuffledUnsolved } from '../engine/rng.ts'
import { score } from '../engine/score.ts'
import type { Confidence, Response } from '../engine/types.ts'
import { ClipPlayer, type ClipHandle } from './clip.tsx'
import { Diagram } from './diagrams.tsx'
import { Icon } from './icons.tsx'
import { useStore } from './context.tsx'

type Props = { ex: Exercise; seed?: number; onAnswer: (r: Response, c: Confidence, ms: number) => void; onSkip?: () => void; onUnavailable?: () => void; swapLabel?: string }
type Opt = { id: string; text: string }
const letters = 'ABCDE'
function Options({ legend, name, options, value, onChange, hide }: { legend: string; name: string; options: Opt[]; value: string; onChange: (id: string) => void; hide?: boolean }) {
  return <fieldset className="opts"><legend className={hide ? 'sr' : ''}>{legend}</legend>{options.map((o, i) => <label key={o.id} className="opt"><input type="radio" name={name} value={o.id} checked={value === o.id} onChange={() => onChange(o.id)} /><span><span className="sr">{letters[i]}. </span>{o.text}</span></label>)}</fieldset>
}

/** One question. The confidence buttons are the submit buttons, so an answer takes two taps. */
export function ExerciseView({ ex, seed, onAnswer, onSkip, onUnavailable, swapLabel }: Props) {
  const s = seed ?? hash(ex.id); const [start] = useState(() => performance.now()); const [pick, setPick] = useState<Record<string, string>>({}); const [order, setOrder] = useState<string[]>(() => (ex.kind === 'order' ? shuffledUnsolved(ex.steps.map(x => x.id), s) : [])); const [t, setT] = useState<number | null>(null); const [path, setPath] = useState<{ node: string; option: string }[]>([]); const [sent, setSent] = useState(false); const [live, setLive] = useState(''); const film = useRef<ClipHandle | null>(null); const list = useRef<HTMLOListElement>(null); const branch = useRef<HTMLFieldSetElement>(null)
  const mix = useMemo(() => <T extends Opt>(list: readonly T[], k: string) => shuffled(list, hash(`${s}:${k}`)), [s])
  const r: Response | null = (() => {
    if (ex.kind === 'choice') return pick.a ? { kind: 'choice', option: pick.a } : null
    if (ex.kind === 'reasoning') return pick.o && pick.r && pick.l ? { kind: 'reasoning', observation: pick.o, reason: pick.r, limit: pick.l } : null
    if (ex.kind === 'order') return { kind: 'order', order }
    if (ex.kind === 'frame') return t === null ? null : { kind: 'frame', t }
    const last = path.at(-1); const node = last && ex.nodes.find(n => n.id === last.node); return last && node?.options.find(o => o.id === last.option)?.next === null ? { kind: 'branch', path } : null
  })()
  // A quick second tap from the question before must not answer this one.
  const send = (c: Confidence) => { if (performance.now() - start < 350) return; if (sent || (!r && c !== 'unknown')) return; setSent(true); onAnswer(r ?? { kind: 'unknown' }, c, Math.round(performance.now() - start)) }
  const move = (i: number, by: number) => { const j = i + by; if (j < 0 || j >= order.length) return; const o = [...order]; [o[i], o[j]] = [o[j]!, o[i]!]; setOrder(o); if (ex.kind === 'order') setLive(`${ex.steps.find(x => x.id === o[j])!.text} is now step ${j + 1}`); const other = by < 0 ? j === 0 : j === order.length - 1; if (other) requestAnimationFrame(() => list.current?.querySelectorAll('li')[j]?.querySelector<HTMLElement>('button:not(:disabled)')?.focus()) }
  const media = ex.media; const cur = ex.kind === 'branch' ? (path.length ? ex.nodes.find(n => n.id === path.at(-1)!.node)!.options.find(o => o.id === path.at(-1)!.option)!.next : ex.start) : null; const node = ex.kind === 'branch' ? ex.nodes.find(n => n.id === cur) : undefined
  return <div className="stack">
    <p className="prompt">{ex.prompt}</p>
    {media?.clip && <ClipPlayer id={media.clip} showMarks={false} handle={h => { film.current = h }} {...(onUnavailable ? { onUnavailable, ...(swapLabel ? { swapLabel } : {}) } : {})} {...(ex.kind === 'frame' ? { action: <button className="btn block" onClick={() => setT(Math.round((film.current?.time() ?? 0) * 100) / 100)}>{t === null ? 'Use this frame' : 'Change to this frame'}</button> } : {})} />}
    {media?.diagram && <Diagram id={media.diagram} />}
    {ex.kind === 'choice' && <Options hide legend="Choose one answer" name={ex.id} options={mix(ex.options, 'a')} value={pick.a ?? ''} onChange={a => setPick({ a })} />}
    {ex.kind === 'reasoning' && ([['o', '1 of 3. What do you observe?', ex.observation], ['r', '2 of 3. What is the best reason?', ex.reason], ['l', '3 of 3. What limits that conclusion?', ex.limit]] as const).map(([k, legend, list]) => <Options key={k} legend={legend} name={`${ex.id}-${k}`} options={mix(list, k)} value={pick[k] ?? ''} onChange={x => setPick({ ...pick, [k]: x })} />)}
    {ex.kind === 'order' && <><p className="small mut">Use the arrows to put these in order, first at the top.</p><ol className="order" ref={list}>{order.map((id, i) => { const text = ex.steps.find(x => x.id === id)!.text; return <li key={id}><span className="n num">{i + 1}</span><span className="x">{text}</span><button className="iconbtn" disabled={i === 0} aria-label={`Move up: ${text}`} onClick={() => move(i, -1)}><Icon n="up" /></button><button className="iconbtn" disabled={i === order.length - 1} aria-label={`Move down: ${text}`} onClick={() => move(i, 1)}><Icon n="down" /></button></li> })}</ol><p className="sr" aria-live="polite">{live}</p></>}
    {ex.kind === 'frame' && <><p aria-live="polite" className={t === null ? 'mut' : 'note'}>{t === null ? 'Step or scrub to the moment, then press Use this frame.' : `Your frame is ${t.toFixed(2)} s.`}</p><details><summary>Choose from listed moments instead</summary><Options hide legend="Choose a moment" name={ex.id} options={[...ex.choices].sort((a, b) => a.t - b.t).map((c, i) => ({ id: c.id, text: `Moment ${i + 1}, at ${c.t.toFixed(2)} s` }))} value={ex.choices.find(c => c.t === t)?.id ?? ''} onChange={id => { const c = ex.choices.find(x => x.id === id)!; setT(c.t); film.current?.seek(c.t) }} /></details></>}
    {ex.kind === 'branch' && <>{path.map((p, i) => { const n = ex.nodes.find(x => x.id === p.node)!; return <div key={i} className="note"><p className="small mut">{n.text}</p><p>You chose: {n.options.find(o => o.id === p.option)!.text}</p></div> })}{node && <fieldset key={node.id} ref={branch} tabIndex={-1} className="opts"><legend>{node.text}</legend>{mix(node.options, node.id).map(o => <button key={o.id} type="button" className="opt" onClick={() => { setPath([...path, { node: node.id, option: o.id }]); requestAnimationFrame(() => (branch.current ?? document.querySelector<HTMLElement>('.commit button'))?.focus()) }}>{o.text}</button>)}</fieldset>}{path.length > 0 && !node && <p className="small mut">Choices cannot be changed, because each step shows what happened next.</p>}</>}
    <div className="commit" role="group" aria-label="How sure are you? This submits your answer.">
      <p className="small mut">{r ? 'Submit your answer. How sure are you?' : ex.kind === 'reasoning' ? `${['o', 'r', 'l'].filter(k => pick[k]).length} of 3 parts chosen. Choose one from each to submit.` : ex.kind === 'frame' ? 'Choose a frame to submit.' : 'Choose an answer to submit.'}</p>
      <div className="three"><button className="btn" disabled={!r || sent} onClick={() => send('unsure')}>Unsure</button><button className="btn" disabled={!r || sent} onClick={() => send('fairly')}>Fairly sure</button><button className="btn" disabled={!r || sent} onClick={() => send('confident')}>Confident</button></div>
      <div className="row between"><button className="btn quiet" disabled={sent} onClick={() => send('unknown')}>I don't know</button>{onSkip && <button className="btn quiet" disabled={sent} onClick={onSkip}>Skip for now</button>}</div>
    </div></div>
}

const word = (c: number) => (c === 1 ? ['c1', 'check', 'Well supported'] : c === 0.5 ? ['c5', 'half', 'Partly there'] : ['c0', 'cross', 'Not supported'])
export function Feedback({ ex, response, confidence }: { ex: Exercise; response: Response; confidence: Confidence }) {
  const s = score(ex, response); const [cls, icon, text] = word(s.credit) as [string, string, string]
  const best = ex.kind === 'choice' ? ex.options.find(o => o.credit === 1)!.text : ex.kind === 'order' ? ex.steps.map(x => x.text).join(' → ') : ex.kind === 'frame' ? ex.choices.find(c => Math.abs(c.t - ex.target) <= ex.tolerance)?.label : ex.kind === 'reasoning' ? [ex.observation, ex.reason, ex.limit].map(l => l.find(o => o.credit === 1)!.text).join(' ') : null
  return <section className="stack" aria-label="Feedback" tabIndex={-1}><div className={`fb ${cls}`} role="status"><strong><Icon n={icon} />{response.kind === 'unknown' ? 'Marked for review' : text}{s.credit === 0.5 ? ' (half credit)' : ''}</strong>{response.kind === 'unknown' ? <>{best && <p>Best answer: {best}</p>}</> : confidence === 'confident' && s.credit === 0 ? <p>You felt sure about this one, so a contrasting example will come back soon.</p> : confidence === 'unsure' && s.credit === 1 ? <p>Good reasoning. A fresh example will confirm it.</p> : null}</div>
    {s.feedback.map((f, i) => { const [c] = word(f.credit) as [string]; return <div key={i} className={`fb ${c}`}><p className="small mut">{f.label}</p><p><b>{f.chosen}</b></p><p>{f.why}</p>{f.best && <p><b>Stronger answer:</b> {f.best}</p>}</div> })}
    {ex.kind === 'frame' && ex.media?.clip && <ClipPlayer id={ex.media.clip} labels={false} />}
    <p className="prose">{ex.explanation}</p>{ex.limitation && <p className="note small"><b>Limit:</b> {ex.limitation}</p>}<div className="row"><Sources ids={ex.sources} /><ReportButton content={ex.id} /></div></section>
}
export function Sources({ ids, open }: { ids: readonly string[]; open?: boolean }) {
  const list = ids.map(i => sourceById.get(i)).filter(x => !!x); if (!list.length) return <p className="small mut">This point is coaching judgment and has no research source.</p>
  return <details open={open} style={{ flex: '1 1 100%' }}><summary>Go deeper: {list.length === 1 ? '1 source' : `${list.length} sources`}</summary><ul className="list">{list.map(s => <li key={s.id} style={{ padding: '.7rem 0' }}><a href={s.url} target="_blank" rel="noreferrer"><b>{s.title}</b></a><p className="small mut">{s.publisher}. Checked {s.checked}. Confidence: {s.confidence}.</p><p className="small">{s.paraphrase}</p><p className="small mut">Limits: {s.limitations}</p>{s.disagreement && <p className="small mut">Disagreement: {s.disagreement}</p>}</li>)}</ul></details>
}
const ISSUES = ['The answer looks wrong', 'The explanation is unclear', 'The video does not match', 'The source looks wrong', 'Something does not work']
export function ReportButton({ content }: { content: string }) {
  const store = useStore(); const d = useRef<HTMLDialogElement>(null); const [done, setDone] = useState(false)
  return <><button className="btn quiet small" onClick={() => d.current?.showModal()}><Icon n="flag" />Report a problem</button><dialog ref={d} aria-label="Report a problem"><div className="stack"><h2>What is wrong?</h2>{done ? <p role="status">Saved on this device. You can export your list in Settings and give it to whoever runs the app. Nothing was sent.</p> : <div className="stack sm">{ISSUES.map(i => <button key={i} className="btn block" onClick={() => { store.set('reports', [...(store.state.values.reports ?? []), { content, issue: i, at: store.now().toISOString() }].slice(-200)); setDone(true) }}>{i}</button>)}</div>}<button className="btn" onClick={() => { d.current?.close(); setDone(false) }}>{done ? 'Close' : 'Cancel'}</button></div></dialog></>
}
