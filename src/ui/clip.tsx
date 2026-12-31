import { useEffect, useRef, useState, type ReactNode } from 'react'
import { clipById } from '../content/library.ts'
import type { Clip } from '../content/schema.ts'
import { Icon } from './icons.tsx'
import { useOnline } from './context.tsx'

export type ClipHandle = { time: () => number; seek: (t: number) => void }
type Props = { id: string; onUnavailable?: () => void; handle?: (h: ClipHandle) => void; showMarks?: boolean; onTime?: (t: number) => void; action?: ReactNode; labels?: boolean; swapLabel?: string }
const SPEEDS = [0.25, 0.5, 1]

/** Streams a licensed clip. All controls sit below the picture. Time is always original-file time. */
export function ClipPlayer({ id, onUnavailable, handle, showMarks = true, onTime, action, labels = true, swapLabel = 'Use a question without video' }: Props) {
  const c = clipById.get(id); const v = useRef<HTMLVideoElement>(null); const [t, setT] = useState(c?.start ?? 0); const [playing, setPlaying] = useState(false); const [speed, setSpeed] = useState(1); const [state, setState] = useState<'loading' | 'ready' | 'slow' | 'error'>('loading'); const [n, setN] = useState(0); const online = useOnline()
  const cb = useRef(onTime); useEffect(() => { cb.current = onTime })
  useEffect(() => {
    const el = v.current; if (!el || !c) return; let raf = 0; let ready = false
    const slow = setTimeout(() => { if (!ready) setState(s => (s === 'loading' ? 'slow' : s)) }, 5000)
    const meta = () => { ready = true; el.currentTime = c.start; setState('ready') }
    const tick = () => { if (el.currentTime >= c.end) { el.pause(); if (el.currentTime > c.end + 0.05) el.currentTime = c.end } setT(el.currentTime); cb.current?.(el.currentTime); if (!el.paused) raf = requestAnimationFrame(tick) }
    const play = () => { setPlaying(true); raf = requestAnimationFrame(tick) }, pause = () => { setPlaying(false); tick() }, fail = () => setState('error'); const sources = [...el.querySelectorAll('source')]
    // Browsers skip formats they do not know without an error event, so ask the player whether anything is left to try.
    const check = () => { setTimeout(() => { if (el.networkState === HTMLMediaElement.NETWORK_NO_SOURCE) fail() }, 50) }
    el.addEventListener('loadedmetadata', meta); el.addEventListener('play', play); el.addEventListener('pause', pause); el.addEventListener('seeked', tick); el.addEventListener('error', fail); sources.forEach(x => x.addEventListener('error', check)); check(); if (el.readyState >= 1) meta()
    return () => { clearTimeout(slow); cancelAnimationFrame(raf); el.removeEventListener('loadedmetadata', meta); el.removeEventListener('play', play); el.removeEventListener('pause', pause); el.removeEventListener('seeked', tick); el.removeEventListener('error', fail); sources.forEach(x => x.removeEventListener('error', check)); el.pause() }
  }, [c, n])
  const seek = (x: number) => { const el = v.current; if (!el || !c) return; el.pause(); el.currentTime = Math.min(c.end, Math.max(c.start, x)) }
  useEffect(() => { handle?.({ time: () => v.current?.currentTime ?? c?.start ?? 0, seek }) })  
  useEffect(() => { if (v.current) v.current.playbackRate = speed }, [speed, state])
  if (!c) return <div className="film"><div className="err"><p>This clip is not in the current library.</p>{onUnavailable && <button className="btn" onClick={onUnavailable}>Use another question</button>}</div></div>
  const toggle = () => { const el = v.current; if (!el) return; if (!el.paused) return el.pause(); if (el.currentTime >= c.end - 0.05 || el.currentTime < c.start - 0.05) el.currentTime = c.start; void el.play().catch(() => setState('error')) }
  if (state === 'error' || !online) return <div className="film"><div className="err" role="status"><h3>{online ? 'This video will not play right now' : 'You are offline, and this video needs a connection'}</h3>{(showMarks || !onUnavailable) && <p>{c.textAlternative}</p>}{onUnavailable && <p className="mut small">A video problem never counts as a miss.</p>}<div className="row"><button className="btn" onClick={() => { setState('loading'); setN(x => x + 1) }}>Try again</button>{onUnavailable && <button className="btn" onClick={onUnavailable}>{swapLabel}</button>}</div></div></div>
  return <div className="film">
    <video key={n} ref={v} playsInline preload="metadata" muted aria-label={showMarks ? `${c.title}. ${c.textAlternative}` : c.title} onClick={toggle}>{c.files.map(f => <source key={f.src} src={`${f.src}#t=${c.start}`} type={f.type} />)}</video>
    <div className="bar">
      {state === 'slow' && <div className="row small" role="status"><span>Still loading. Full game film can take up to 20 seconds the first time.</span><button className="btn" onClick={() => { setState('loading'); setN(x => x + 1) }}>Reload the video</button>{onUnavailable && <button className="btn" onClick={onUnavailable}>{swapLabel}</button>}</div>}
      <input type="range" aria-label="Position in clip" min={c.start} max={c.end} step={0.01} value={Math.min(c.end, Math.max(c.start, t))} aria-valuetext={`${t.toFixed(2)} seconds, from ${c.start} to ${c.end}`} onChange={e => seek(Number(e.target.value))} />
      <div className="row between"><div className="row" style={{ gap: '.1rem' }}>
        <button className="iconbtn" aria-label="Back one step" onClick={() => seek((v.current?.currentTime ?? t) - 1 / c.fps)}><Icon n="back" /></button>
        <button className="iconbtn" aria-label={playing ? 'Pause' : 'Play'} onClick={toggle}><Icon n={playing ? 'pause' : 'play'} fill={!playing} /></button>
        <button className="iconbtn" aria-label="Forward one step" onClick={() => seek((v.current?.currentTime ?? t) + 1 / c.fps)}><Icon n="next" /></button>
        <button className="iconbtn" aria-label="Replay from the start" onClick={() => { seek(c.start); void v.current?.play().catch(() => {}) }}><Icon n="replay" /></button><span className="num small" data-testid="clip-time">{t.toFixed(2)} s</span></div>
        <div className="chips" role="group" aria-label="Playback speed">{SPEEDS.map(s => <button key={s} className="chip" aria-pressed={speed === s} onClick={() => setSpeed(s)}>{s === 1 ? 'Full' : `${s}×`}</button>)}</div></div>
      {showMarks && c.marks.length > 0 && <div className="chips" role="group" aria-label="Jump to a moment">{c.marks.map(m => <button key={m.t} className="chip small" onClick={() => seek(m.t)}>{m.label}</button>)}</div>}
      {action}
      {labels && <p className="credit">{c.slowMotion ? 'Slowed footage. ' : ''}Steps are approximate. Video: <a href={c.sourceUrl} target="_blank" rel="noreferrer">{c.creator}</a>, {c.licenceUrl ? <a href={c.licenceUrl} target="_blank" rel="noreferrer">{c.licence}</a> : c.licence}.</p>}
      {labels && <details className="small"><summary>What this angle can and cannot show</summary><p>{c.camera} {c.cannotShow && <>It cannot show: {lower(c.cannotShow)}</>}</p><p style={{ marginTop: '.4rem' }}>In words: {showMarks ? c.textAlternative : 'the full description is available after you answer.'}</p></details>}
    </div></div>
}
const lower = (s: string) => s.charAt(0).toLowerCase() + s.slice(1)
export const clipInfo = (id: string): Clip | undefined => clipById.get(id)
