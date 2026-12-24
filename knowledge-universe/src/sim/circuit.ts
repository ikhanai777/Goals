import { solve } from './linear'
export type PartKind = 'wire' | 'battery' | 'resistor' | 'led' | 'switch'
/** A component between two board points. For batteries and LEDs, `a` is the positive end. */
export interface Part { kind: PartKind; a: number; b: number; value?: number; closed?: boolean }
export const LED = { drop: 1.9, r: 12, max: 0.03, lit: 0.001 }
const RINT = 0.5, RWIRE = 0.01
export interface Result { v: number[]; i: number[]; power: number; short: boolean; burnt: boolean[]; ok: boolean }
/** Nodal analysis. Batteries are Norton equivalents; LEDs switch between off and a fixed drop with series resistance. */
export function solveCircuit(parts: Part[], nodes: number): Result {
  const used = parts.map(p => p.kind !== 'switch' || !!p.closed), on = parts.map(() => false)
  let v = Array(nodes).fill(0), i: number[] = []
  for (let pass = 0; pass < 40; pass++) {
    const G = Array.from({ length: nodes }, (_, k) => Array.from({ length: nodes }, (_, j) => (j === k ? 1e-9 : 0))), I = Array(nodes).fill(0)
    const stamp = (a: number, b: number, g: number, src = 0) => { G[a][a] += g; G[b][b] += g; G[a][b] -= g; G[b][a] -= g; I[a] += src; I[b] -= src }
    parts.forEach((p, k) => {
      if (!used[k]) return
      if (p.kind === 'battery') stamp(p.a, p.b, 1 / RINT, (p.value ?? 9) / RINT)
      else if (p.kind === 'resistor') stamp(p.a, p.b, 1 / (p.value ?? 330))
      else if (p.kind === 'led') on[k] ? stamp(p.a, p.b, 1 / LED.r, LED.drop / LED.r) : stamp(p.a, p.b, 1e-8)
      else stamp(p.a, p.b, 1 / RWIRE)
    })
    const x = solve(G, I, 1e-16)
    if (!x) return { v, i: parts.map(() => 0), power: 0, short: false, burnt: parts.map(() => false), ok: false }
    v = x
    i = parts.map((p, k) => { const d = v[p.a] - v[p.b]; if (!used[k]) return 0; return p.kind === 'battery' ? ((p.value ?? 9) - d) / RINT : p.kind === 'resistor' ? d / (p.value ?? 330) : p.kind === 'led' ? (on[k] ? (d - LED.drop) / LED.r : 0) : d / RWIRE })
    // Flip one inconsistent LED at a time, which avoids cycling between states.
    const wrong = parts.findIndex((p, k) => p.kind === 'led' && (on[k] ? i[k] < -1e-9 : v[p.a] - v[p.b] > LED.drop + 1e-9))
    if (wrong < 0) break
    on[wrong] = !on[wrong]
  }
  const power = parts.reduce((s, p, k) => (p.kind === 'battery' ? s + (p.value ?? 9) * i[k] : s), 0)
  return { v, i, power, short: parts.some((p, k) => p.kind === 'battery' && i[k] > 2), burnt: parts.map((p, k) => p.kind === 'led' && i[k] > LED.max), ok: true }
}
