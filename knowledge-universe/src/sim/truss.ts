import { solve } from './linear'
export const MATERIALS = [
  { n: 'Steel', E: 200e9, t: 250e6, c: 250e6, rho: 7850, co2: 1.9, color: '#9fb4dd' },
  { n: 'Aluminium', E: 69e9, t: 240e6, c: 240e6, rho: 2700, co2: 8.6, color: '#d5def5' },
  { n: 'Timber', E: 11e9, t: 18e6, c: 21e6, rho: 480, co2: 0.3, color: '#d8a878' },
  { n: 'Plain concrete', E: 30e9, t: 2.5e6, c: 25e6, rho: 2400, co2: 0.13, color: '#a9adb8' },
]
export interface Design { span: number; height: number; panels: number; mat: number; size: number; load: number; removed: string[] }
export interface Member { id: string; a: number; b: number; kind: 'bottom' | 'top' | 'post' | 'brace' }
export function layout(d: Design) {
  const p = d.span / d.panels, nodes: [number, number][] = []
  for (let i = 0; i <= d.panels; i++) nodes.push([i * p, 0])
  for (let i = 1; i < d.panels; i++) nodes.push([i * p, d.height])
  const T = (i: number) => d.panels + i, ms: Member[] = [], add = (a: number, b: number, kind: Member['kind']) => ms.push({ id: `${a}-${b}`, a, b, kind })
  for (let i = 0; i < d.panels; i++) add(i, i + 1, 'bottom')
  for (let i = 1; i < d.panels - 1; i++) add(T(i), T(i + 1), 'top')
  add(0, T(1), 'top'); add(d.panels, T(d.panels - 1), 'top')
  for (let i = 1; i < d.panels; i++) add(i, T(i), 'post')
  // Braces lean outwards at the top, so most are in tension (Pratt arrangement).
  for (let i = 1; i < d.panels - 1; i++) i < d.panels / 2 ? add(T(i), i + 1, 'brace') : add(i, T(i + 1), 'brace')
  return { nodes, members: ms }
}
/** Pin-jointed truss by the direct stiffness method, with yield, tension and Euler buckling checks for solid square bars. */
export function analyse(d: Design) {
  const { nodes, members } = layout(d), M = MATERIALS[d.mat], s = d.size / 1000, A = s * s, I = s ** 4 / 12, n = nodes.length * 2
  const live = members.filter(m => !d.removed.includes(m.id)), K = Array.from({ length: n }, () => Array(n).fill(0)), F = Array(n).fill(0), scale = (M.E * A) / 5
  const geo = (m: Member) => { const [x1, y1] = nodes[m.a], [x2, y2] = nodes[m.b], L = Math.hypot(x2 - x1, y2 - y1); return { L, c: (x2 - x1) / L, s: (y2 - y1) / L } }
  let mass = 0
  for (const m of live) {
    const g = geo(m), k = (M.E * A) / g.L / scale, w = [g.c, g.s, -g.c, -g.s], ix = [2 * m.a, 2 * m.a + 1, 2 * m.b, 2 * m.b + 1], wt = A * g.L * M.rho
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) K[ix[i]][ix[j]] += k * w[i] * w[j]
    mass += wt; F[2 * m.a + 1] -= (wt * 9.81) / 2; F[2 * m.b + 1] -= (wt * 9.81) / 2
  }
  for (let i = 1; i < d.panels; i++) F[2 * i + 1] -= (d.load * 1000) / (d.panels - 1)
  // Supports: pin at the left end, roller at the right end
  const free = Array.from({ length: n }, (_, i) => i).filter(i => i !== 0 && i !== 1 && i !== 2 * d.panels + 1 && (Math.floor(i / 2) <= d.panels || live.some(m => m.a === i >> 1 || m.b === i >> 1)))
  const u = solve(free.map(i => free.map(j => K[i][j])), free.map(i => F[i] / scale), 1e-9)
  const co2 = mass * M.co2
  if (!u || u.some(x => Math.abs(x) > 1e3)) return { nodes, members, stable: false, holds: false, forces: {} as Record<string, number>, use: {} as Record<string, number>, disp: nodes.map(() => [0, 0] as [number, number]), sag: Infinity, mass, co2, worst: null, worstUse: Infinity, mode: 'mechanism' as const }
  const U = Array(n).fill(0); free.forEach((i, k) => (U[i] = u[k]))
  const forces: Record<string, number> = {}, use: Record<string, number> = {}, modes: Record<string, 'tension' | 'crushing' | 'buckling'> = {}
  for (const m of live) {
    const g = geo(m), N = ((M.E * A) / g.L) * ((U[2 * m.b] - U[2 * m.a]) * g.c + (U[2 * m.b + 1] - U[2 * m.a + 1]) * g.s)
    forces[m.id] = N
    if (N >= 0) { use[m.id] = N / (A * M.t); modes[m.id] = 'tension' }
    else { const cr = A * M.c, bu = (Math.PI ** 2 * M.E * I) / g.L ** 2; use[m.id] = -N / Math.min(cr, bu); modes[m.id] = bu < cr ? 'buckling' : 'crushing' }
  }
  const worst = Object.keys(use).reduce((a, b) => (use[b] > use[a] ? b : a))
  return { nodes, members, stable: true, holds: use[worst] <= 1, forces, use, disp: nodes.map((_, i) => [U[2 * i], U[2 * i + 1]] as [number, number]), sag: Math.max(...nodes.map((_, i) => -U[2 * i + 1])) * 1000, mass, co2, worst, worstUse: use[worst], mode: modes[worst] }
}
