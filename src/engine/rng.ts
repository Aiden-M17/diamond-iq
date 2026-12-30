export function rng(seed: number): () => number {
  let a = seed >>> 0
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
}
export function shuffled<T>(list: readonly T[], seed: number): T[] {
  const out = [...list]; const next = rng(seed)
  for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(next() * (i + 1)); [out[i], out[j]] = [out[j]!, out[i]!] }
  return out
}
/** An ordering question must never open already solved. */
export function shuffledUnsolved<T>(list: readonly T[], seed: number): T[] {
  const out = shuffled(list, seed)
  return out.every((v, i) => v === list[i]) ? [...out.slice(1), out[0]!] : out
}
export function hash(text: string): number { let h = 2166136261; for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619); return h >>> 0 }
