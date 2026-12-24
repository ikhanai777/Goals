export function choose(n: number, k: number) { let c = 1; for (let i = 0; i < k; i++) c = (c * (n - i)) / (i + 1); return c }
export const binomial = (n: number, p: number) => Array.from({ length: n + 1 }, (_, k) => choose(n, k) * p ** k * (1 - p) ** (n - k))
/** Exact distribution of the sum of n dice, by repeated convolution. Index 0 is a sum of n. */
export function diceSum(n: number, sides = 6) { let d = [1]; for (let i = 0; i < n; i++) { const e = Array(d.length + sides - 1).fill(0); d.forEach((x, j) => { for (let s = 0; s < sides; s++) e[j + s] += x / sides }); d = e } return d }
export type Game = 'galton' | 'dice' | 'coins'
export const theory = (g: Game, n: number, p: number) => (g === 'dice' ? diceSum(n) : binomial(n, p))
export const label = (g: Game, n: number, i: number) => (g === 'dice' ? i + n : i)
export function trial(g: Game, n: number, p: number, r: () => number) { let k = 0; for (let i = 0; i < n; i++) k += g === 'dice' ? Math.floor(r() * 6) : r() < p ? 1 : 0; return k }
/** Total variation distance: the share of trials that would have to move for the results to match the theory. */
export const mismatch = (counts: number[], th: number[]) => { const n = counts.reduce((a, b) => a + b, 0); return n ? 50 * counts.reduce((s, c, i) => s + Math.abs(c / n - th[i]), 0) : 100 }
