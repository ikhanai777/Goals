import { gauss, rng } from '@/engine/rng'
export type Dataset = 'line' | 'circle' | 'xor'
export interface Point { x: number; y: number; c: 0 | 1 }
export function makeData(kind: Dataset, n = 120, seed = 4): Point[] {
  const r = rng(seed), out: Point[] = []
  while (out.length < n) {
    const x = r() * 2 - 1, y = r() * 2 - 1, d = kind === 'line' ? x + y * 0.7 : kind === 'circle' ? 0.6 - Math.hypot(x, y) : x * y
    if (Math.abs(d) < 0.06) continue
    if (kind === 'circle' && Math.hypot(x, y) > 1) continue
    out.push({ x, y, c: d > 0 ? 1 : 0 })
  }
  return out
}
const sig = (z: number) => 1 / (1 + Math.exp(-z))
/** 2 → h → 1 network: tanh hidden units and a sigmoid output, trained by full-batch gradient descent on cross-entropy. */
export interface Net { h: number; w: number[]; b: number[]; v: number[]; c: number }
export function makeNet(h: number, seed = 1): Net {
  const r = rng(seed * 101 + h), g = () => gauss(r)
  return { h, w: Array.from({ length: 2 * h }, () => g() * 1.1), b: Array.from({ length: h }, () => g() * 0.4), v: Array.from({ length: h }, () => g() * 0.8), c: 0 }
}
export function forward(n: Net, x: number, y: number) {
  const a: number[] = []; let z = n.c
  for (let i = 0; i < n.h; i++) { const t = Math.tanh(n.w[2 * i] * x + n.w[2 * i + 1] * y + n.b[i]); a.push(t); z += n.v[i] * t }
  return { a, p: sig(z) }
}
export function gradients(n: Net, data: Point[]) {
  const g = { w: n.w.map(() => 0), b: n.b.map(() => 0), v: n.v.map(() => 0), c: 0 }
  for (const d of data) {
    const { a, p } = forward(n, d.x, d.y), e = (p - d.c) / data.length
    g.c += e
    for (let i = 0; i < n.h; i++) { const k = e * n.v[i] * (1 - a[i] * a[i]); g.v[i] += e * a[i]; g.b[i] += k; g.w[2 * i] += k * d.x; g.w[2 * i + 1] += k * d.y }
  }
  return g
}
export function train(n: Net, data: Point[], lr: number, steps = 1) {
  for (let s = 0; s < steps; s++) {
    const g = gradients(n, data)
    for (let i = 0; i < n.w.length; i++) n.w[i] -= lr * g.w[i]
    for (let i = 0; i < n.h; i++) { n.b[i] -= lr * g.b[i]; n.v[i] -= lr * g.v[i] }
    n.c -= lr * g.c
  }
}
export function evaluate(n: Net, data: Point[]) {
  let loss = 0, right = 0
  for (const d of data) { const p = Math.min(1 - 1e-9, Math.max(1e-9, forward(n, d.x, d.y).p)); loss -= d.c ? Math.log(p) : Math.log(1 - p); right += +(p > 0.5 === !!d.c) }
  return { loss: loss / data.length, acc: (100 * right) / data.length }
}
/** A single neuron, for setting weights by hand. */
export const neuron = (w1: number, w2: number, b: number, x: number, y: number) => sig(4 * (w1 * x + w2 * y + b))
