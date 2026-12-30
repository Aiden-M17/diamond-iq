/** Pure film geometry and timing. Points are fractions of the picture, so they survive resizing, rotation and mirroring. */
export type Point = [number, number]
export type Rect = { x: number; y: number; w: number; h: number }
/** Where the picture sits inside its box when it is letterboxed. */
export function pictureRect(boxW: number, boxH: number, videoW: number, videoH: number): Rect { if (!videoW || !videoH || !boxW || !boxH) return { x: 0, y: 0, w: boxW, h: boxH }; const k = Math.min(boxW / videoW, boxH / videoH); const w = videoW * k, h = videoH * k; return { x: (boxW - w) / 2, y: (boxH - h) / 2, w, h } }
export function toPicture(px: number, py: number, box: { w: number; h: number }, r: Rect, mirrored: boolean): Point { const x = mirrored ? box.w - px : px; const c = (n: number) => Math.min(1, Math.max(0, n)); return [c((x - r.x) / r.w), c((py - r.y) / r.h)] }
export const toBox = ([x, y]: Point, r: Rect): Point => [r.x + x * r.w, r.y + y * r.h]
/** Two-dimensional angle at the middle point, in degrees. It is measured on the picture, not in the real world. */
export function angleAt(a: Point, b: Point, c: Point, aspect: number): number { const u = [(a[0] - b[0]) * aspect, a[1] - b[1]] as const, v = [(c[0] - b[0]) * aspect, c[1] - b[1]] as const; const m = Math.hypot(...u) * Math.hypot(...v); return m ? (Math.acos(Math.min(1, Math.max(-1, (u[0] * v[0] + u[1] * v[1]) / m))) * 180) / Math.PI : 0 }
/** Moves by whole frames and lands mid-frame, which browsers seek to more reliably than a frame edge. */
export function stepTime(t: number, frames: number, fps: number, start = 0, end = Infinity): number { const f = Math.floor(t * fps + 1e-4) + frames; return Math.min(end, Math.max(start, (f + 0.5) / fps)) }
const COMMON = [23.976, 24, 25, 29.97, 30, 50, 59.94, 60, 100, 119.88, 120, 240]
export type Rate = { fps: number; variable: boolean; samples: number }
/** Estimates the frame rate from presentation times that the browser reports during playback. */
export function estimateRate(times: readonly number[]): Rate | null {
  const d = times.slice(1).map((t, i) => t - times[i]!).filter(x => x > 0.001 && x < 0.5).sort((a, b) => a - b); if (d.length < 12) return null
  const mid = d[Math.floor(d.length / 2)]!; const one = d.filter(x => x < mid * 1.6); const mean = one.reduce((n, x) => n + x, 0) / one.length; const raw = 1 / mean; const near = COMMON.reduce((a, b) => (Math.abs(b - raw) < Math.abs(a - raw) ? b : a))
  return { fps: Math.abs(near - raw) / raw < 0.03 ? near : Math.round(raw * 10) / 10, variable: one.filter(x => Math.abs(x - mean) > Math.max(mean * 0.15, 0.0011)).length > one.length * 0.1, samples: d.length }
}
/** Time in the second film that matches a time in the first, given one matching moment in each. */
export const matched = (t: number, syncA: number, syncB: number) => syncB + (t - syncA)
export const looped = (t: number, a: number | null, b: number | null) => (a !== null && b !== null && b > a && (t >= b || t < a - 0.05) ? a : null)
export const clock = (t: number) => `${Math.floor(Math.max(0, t) / 60)}:${(Math.max(0, t) % 60).toFixed(2).padStart(5, '0')}`
