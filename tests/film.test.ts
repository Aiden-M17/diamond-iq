import { describe, expect, it } from 'vitest'
import { angleAt, estimateRate, looped, matched, pictureRect, stepTime, toBox, toPicture } from '../src/engine/film.ts'

describe('film geometry', () => {
  it('fits a portrait picture inside a wide box', () => { expect(pictureRect(800, 400, 1080, 1920)).toEqual({ x: 287.5, y: 0, w: 225, h: 400 }) })
  it('returns the same spot after a resize, a rotation or a mirror', () => { for (const [w, h] of [[640, 360], [390, 700], [1200, 500]] as const) for (const m of [false, true]) { const r = pictureRect(w, h, 1920, 1080); const p = toBox([0.25, 0.6], r); const back = toPicture(m ? w - p[0] : p[0], p[1], { w, h }, r, m); expect(back[0]).toBeCloseTo(0.25, 6); expect(back[1]).toBeCloseTo(0.6, 6) } })
  it('corrects angles for the picture shape', () => { expect(angleAt([0.1, 0.1], [0.1, 0.5], [0.4, 0.5], 16 / 9)).toBeCloseTo(90); expect(angleAt([0, 0.5], [0.5, 0.5], [0.5 + 0.1, 0.5 - 0.1 * (16 / 9)], 16 / 9)).toBeCloseTo(135); expect(angleAt([0.2, 0.2], [0.2, 0.2], [0.4, 0.4], 1)).toBe(0) })
})
describe('film timing', () => {
  it('steps one frame at a time without sticking, and stays in range', () => { let t = 0; for (let i = 1; i <= 200; i++) { t = stepTime(t, 1, 29.97); expect(Math.floor(t * 29.97)).toBe(i) } for (let i = 199; i >= 150; i--) { t = stepTime(t, -1, 29.97); expect(Math.floor(t * 29.97)).toBe(i) } expect(stepTime(0, -5, 30)).toBe(0); expect(stepTime(9.99, 5, 30, 0, 10)).toBe(10) })
  it('estimates common frame rates and reports uneven recordings', () => { const at = (fps: number, n = 60) => Array.from({ length: n }, (_, i) => i / fps); expect(estimateRate(at(29.97))).toMatchObject({ fps: 29.97, variable: false }); expect(estimateRate(at(240))).toMatchObject({ fps: 240 }); let t = 0; expect(estimateRate(Array.from({ length: 80 }, (_, i) => (t += i % 3 ? 1 / 30 : 1 / 22)))).toMatchObject({ variable: true }); expect(estimateRate([0, 1])).toBeNull() })
  it('ignores dropped frames when estimating', () => { const x = Array.from({ length: 80 }, (_, i) => i / 60).filter((_, i) => i % 9 !== 0); expect(estimateRate(x)?.fps).toBe(60) })
  it('matches two films at one event and loops', () => { expect(matched(4.5, 4, 5)).toBe(5.5); expect(looped(5.1, 4, 5)).toBe(4); expect(looped(4.5, 4, 5)).toBeNull(); expect(looped(9, null, 5)).toBeNull(); expect(looped(9, 6, 5)).toBeNull() })
})
