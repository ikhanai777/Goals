import { CONCEPTS, EDGES, WORLDS, conceptOf, conceptsIn } from '@/content'
import type { V3 } from '@/three/kit'
import type { WorldId } from '@/types'

export const RADIUS = 1.55
/** Worlds sit on a tilted ellipse in wide views and in two staggered columns on tall screens. */
export function worldPosition(i: number, tall: boolean): V3 {
  if (tall) { const row = Math.floor(i / 2), side = i % 2 ? 1 : -1; return [side * 2.75, 7.6 - row * 4.6 - (side > 0 ? 1.5 : 0), side * 0.4] }
  const a = ((i + 0.5) / WORLDS.length) * Math.PI * 2 + Math.PI
  return [Math.cos(a) * 12, [2.6, 3.1, 2.9, 2.2, -1.5, -2, -1.8, -1.7][i], Math.sin(a) * 7.8]
}
export function nodePositions(w: WorldId): V3[] {
  const n = conceptsIn(w).length
  return Array.from({ length: n }, (_, k) => { const a = Math.PI / 2 - ((k + 0.5) / n) * Math.PI * 2, r = 2.75 + (k % 2) * 0.3; return [Math.cos(a) * r, Math.sin(a) * r * 0.95, Math.sin(k * 2.4) * 0.5] })
}
/** How many concept links join each pair of worlds. These counts set the weight of the arcs. */
export const BRIDGES = (() => {
  const m = new Map<string, number>()
  for (const e of EDGES) { const a = WORLDS.findIndex(w => w.id === conceptOf(e.a)!.world), b = WORLDS.findIndex(w => w.id === conceptOf(e.b)!.world); if (a !== b) { const k = `${Math.min(a, b)}-${Math.max(a, b)}`; m.set(k, (m.get(k) ?? 0) + 1) } }
  return [...m].map(([k, n]) => { const [a, b] = k.split('-').map(Number); return { a, b, n } })
})()
/** Deterministic force layout of the whole knowledge graph, seeded by world so subjects cluster. */
export const GRAPH: Record<string, V3> = (() => {
  const idx = new Map(CONCEPTS.map((c, i) => [c.id, i])), P = CONCEPTS.map((c, i) => { const w = WORLDS.findIndex(x => x.id === c.world), a = (w / 8) * Math.PI * 2; return [Math.cos(a) * 6 + Math.sin(i * 12.9) * 1.6, Math.sin(a) * 4 + Math.cos(i * 7.7) * 1.6, Math.sin(i * 3.1) * 2.6] })
  const E = EDGES.map(e => [idx.get(e.a)!, idx.get(e.b)!, conceptOf(e.a)!.world === conceptOf(e.b)!.world ? 1 : 0.35])
  for (let s = 0; s < 260; s++) {
    const F = P.map(p => p.map(x => -x * 0.012)), k = 1 - s / 300
    for (let i = 0; i < P.length; i++) for (let j = 0; j < i; j++) { const d = [0, 1, 2].map(q => P[i][q] - P[j][q]), r2 = d[0] ** 2 + d[1] ** 2 + d[2] ** 2 + 0.05, f = 0.55 / r2; for (let q = 0; q < 3; q++) { F[i][q] += d[q] * f; F[j][q] -= d[q] * f } }
    for (const [a, b, w] of E) { const d = [0, 1, 2].map(q => P[b][q] - P[a][q]), r = Math.hypot(...d), f = (0.05 * w * (r - 1.7)) / (r + 0.01); for (let q = 0; q < 3; q++) { P[a][q] += d[q] * f * k; P[b][q] -= d[q] * f * k } }
    P.forEach((p, i) => { for (let q = 0; q < 3; q++) p[q] += Math.max(-0.4, Math.min(0.4, F[i][q])) * k })
  }
  for (let q = 0; q < 3; q++) { const m = P.reduce((s, p) => s + p[q], 0) / P.length; P.forEach(p => { p[q] -= m }) }
  const far = Math.max(...P.map(p => Math.hypot(...p))), k = 7.2 / far
  return Object.fromEntries(CONCEPTS.map((c, i) => [c.id, [P[i][0] * k, P[i][1] * k * 0.82, P[i][2] * k] as V3]))
})()

/** While one world is open, the others move away so its concepts have room. */
export const spread = (p: V3, c: V3): V3 => [c[0] + (p[0] - c[0]) * 2.3, c[1] + (p[1] - c[1]) * 2.3, c[2] + (p[2] - c[2]) * 2.3 - 9]
