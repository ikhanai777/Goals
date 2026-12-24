import { gauss, rng } from '@/engine/rng'

/** Least-squares polynomial fit by normal equations with a tiny ridge for stability. Inputs should lie in [−1, 1]. */
export function polyfit(xs: number[], ys: number[], degree: number, ridge = 1e-9): number[] {
  const n = degree + 1
  const A = Array.from({ length: n }, (_, i) => [...Array.from({ length: n }, (_, j) => xs.reduce((s, x) => s + x ** (i + j), 0) + (i === j ? ridge : 0)), xs.reduce((s, x, k) => s + ys[k] * x ** i, 0)])
  for (let c = 0; c < n; c++) {
    let p = c
    for (let r = c + 1; r < n; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r
    ;[A[c], A[p]] = [A[p], A[c]]
    for (let r = 0; r < n; r++) if (r !== c) { const f = A[r][c] / A[c][c]; for (let k = c; k <= n; k++) A[r][k] -= f * A[c][k] }
  }
  return A.map((r, i) => r[n] / r[i])
}
export const polyval = (c: number[], x: number) => c.reduceRight((s, a) => s * x + a, 0)

/** The hidden pattern the machine-learning experiment tries to recover. */
export const truth = (x: number) => 0.9 * Math.sin(2.6 * x) + 0.3 * x
export function sample(n: number, noise: number, seed: number) {
  const r = rng(seed)
  const xs = Array.from({ length: n }, (_, i) => -1 + (2 * (i + 0.5)) / n + (r() - 0.5) * (1.2 / n))
  return { xs, ys: xs.map(x => truth(x) + noise * gauss(r)) }
}
export function fitExperiment(degree: number, noise: number, n: number) {
  const tr = sample(n, noise, 11), te = sample(60, noise, 97), c = polyfit(tr.xs, tr.ys, Math.min(degree, n - 1))
  const rmse = (d: { xs: number[]; ys: number[] }) => Math.sqrt(d.xs.reduce((s, x, i) => s + (polyval(c, x) - d.ys[i]) ** 2, 0) / d.xs.length)
  return { c, tr, te, train: rmse(tr), test: rmse(te) }
}

/** Standard normal cumulative distribution (Abramowitz and Stegun 7.1.26). */
export function phi(z: number) {
  const x = Math.abs(z) / Math.SQRT2, t = 1 / (1 + 0.3275911 * x)
  const erf = 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x)
  return z >= 0 ? 0.5 * (1 + erf) : 0.5 * (1 - erf)
}
/** Expected maximum of n standard normal draws, by integrating 1 − Φⁿ. */
export function expectedMax(n: number) {
  let s = 0
  for (let z = -8; z < 8; z += 0.02) { const F = phi(z) ** n; s += (z >= 0 ? 1 - F : -F) * 0.02 }
  return s
}
