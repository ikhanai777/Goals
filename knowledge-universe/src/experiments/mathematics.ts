import type { Experiment } from '@/types'
import { phi } from '@/sim/stats'

const f = (x: number) => 0.4 * x * x + 0.5
/** Phyllotaxis: seed k sits at angle k·turn and radius √k. */
export const seeds = (n: number, turn: number) => Array.from({ length: n }, (_, k) => { const a = (k * turn * Math.PI) / 180, r = Math.sqrt(k + 0.5); return [Math.cos(a) * r, Math.sin(a) * r] as [number, number] })
/** Smallest gap between any two of the outer seeds, relative to an ideal hexagonal packing. */
export function evenness(n: number, turn: number) {
  const s = seeds(n, turn).slice(Math.min(20, n >> 1)); let m = Infinity
  for (let i = 0; i < s.length; i++) for (let j = Math.max(0, i - 90); j < i; j++) m = Math.min(m, Math.hypot(s[i][0] - s[j][0], s[i][1] - s[j][1]))
  return (100 * m) / Math.sqrt((2 / Math.sqrt(3)) * Math.PI)
}
const zOf = (c: number) => { let a = 0, b = 5; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (2 * phi(m) - 1 < c) a = m; else b = m } return a }
export const mathematics: Experiment[] = [
  {
    id: 'geometry', title: 'Scale it up', brief: 'Enlarge a cube or sphere and compare surface with volume.',
    params: [{ key: 'k', label: 'Scale factor', min: 1, max: 10, step: 1, def: 2 }, { key: 'a', label: 'Original size', min: 1, max: 10, step: 1, def: 1, unit: 'cm' }, { key: 'sh', label: 'Shape', min: 0, max: 1, step: 1, def: 0, names: ['Cube', 'Sphere (size = diameter)'] }],
    out: [{ key: 'A', label: 'Surface area', unit: 'cm²', digits: 1 }, { key: 'V', label: 'Volume', unit: 'cm³', digits: 1 }, { key: 'q', label: 'Surface ÷ volume', unit: '1/cm', digits: 2 }],
    model: ({ k, a, sh }) => { const s = k * a, g = sh ? Math.PI / 6 : 1; return { A: 6 * s * s * g, V: s ** 3 * g, q: 6 / s } },
    plot: { kind: 'sweep', x: 'k', y: ['A', 'V'], yLabel: 'cm² and cm³' }, equation: 'area ∝ k²,  volume ∝ k³',
    mission: { text: 'Find a size at which the numbers for surface (cm²) and volume (cm³) are exactly equal.', test: o => Math.abs(o.q - 1) < 1e-9 },
    insight: 'A cube and a sphere of the same width have exactly the same surface-to-volume ratio. The sphere still wins for equal volume.',
    assumes: 'Exact geometry. “Equal numbers” depends on the unit: there is nothing special about 6 cm.',
  },
  {
    id: 'algebra', title: 'Bend the curve', brief: 'Change a, b and c and see what each one does.',
    params: [{ key: 'a', label: 'a', min: -2, max: 2, step: 0.1, def: 0.5 }, { key: 'b', label: 'b', min: -5, max: 5, step: 0.5, def: -1 }, { key: 'c', label: 'c', min: -5, max: 5, step: 0.5, def: -2 }],
    out: [{ key: 'D', label: 'Discriminant', digits: 2 }, { key: 'n', label: 'Real roots', digits: 0 }, { key: 'xv', label: 'Vertex x', digits: 2 }, { key: 'yv', label: 'Vertex y', digits: 2 }],
    model: ({ a, b, c }) => { const D = b * b - 4 * a * c, flat = Math.abs(a) < 1e-9; return { D, n: flat ? (b ? 1 : 0) : Math.abs(D) < 1e-9 ? 1 : D > 0 ? 2 : 0, xv: flat ? NaN : -b / (2 * a), yv: flat ? NaN : c - (b * b) / (4 * a) } },
    plot: { kind: 'series', xLabel: 'x', yLabel: 'y', series: ({ a, b, c }) => [{ name: 'y = ax² + bx + c', points: Array.from({ length: 81 }, (_, i) => { const x = -5 + i / 8; return [x, a * x * x + b * x + c] }) }, { name: 'Zero', points: [[-5, 0], [5, 0]], dashed: true }] },
    equation: 'x = (−b ± √(b² − 4ac)) / 2a',
    mission: { text: 'Make a curve that opens downwards and touches zero exactly once.', test: (o, p) => p.a < -0.05 && o.n === 1 },
    insight: 'Changing b moves the vertex along a parabola of its own, not along a straight line.',
    assumes: 'Exact. When a is 0 the curve is a straight line and has no vertex.',
  },
  {
    id: 'calculus', title: 'Slice the area', brief: 'Fill the area under the curve with rectangles.',
    params: [{ key: 'n', label: 'Rectangles', min: 1, max: 100, step: 1, def: 6 }, { key: 'b', label: 'Right-hand limit', min: 1, max: 3, step: 0.1, def: 3 }, { key: 'how', label: 'Height taken at', min: 0, max: 2, step: 1, def: 0, names: ['Left edge', 'Middle', 'Right edge'] }],
    out: [{ key: 'sum', label: 'Sum of rectangles', digits: 4 }, { key: 'ex', label: 'Exact area', digits: 4 }, { key: 'err', label: 'Error', unit: '%', digits: 3 }],
    model: ({ n, b, how }) => { const w = b / n; let s = 0; for (let i = 0; i < n; i++) s += f((i + how / 2) * w) * w; const ex = (0.4 * b ** 3) / 3 + 0.5 * b; return { sum: s, ex, err: (100 * (s - ex)) / ex } },
    plot: { kind: 'sweep', x: 'n', y: ['sum', 'ex'], yLabel: 'Area' }, equation: '∫₀ᵇ (0.4x² + 0.5) dx = 0.4b³/3 + 0.5b',
    mission: { text: 'Get the error below 0.1% with 20 rectangles or fewer.', test: (o, p) => Math.abs(o.err) < 0.1 && p.n <= 20 && p.b >= 2 },
    insight: 'Taking the height in the middle beats using ten times as many rectangles. A better method is worth more than brute force.',
    assumes: 'Exact arithmetic for one smooth curve.',
  },
  {
    id: 'statistics', title: 'How sure are you?', brief: 'Draw a sample and read off the margin of error.',
    params: [{ key: 'n', label: 'Sample size', min: 5, max: 2000, step: 5, def: 100 }, { key: 'sd', label: 'Spread in the population', min: 1, max: 40, step: 1, def: 15 }, { key: 'c', label: 'Confidence', min: 80, max: 99, step: 1, def: 95, unit: '%' }, { key: 'bias', label: 'Bias in the sampling', min: 0, max: 10, step: 0.5, def: 0 }],
    out: [{ key: 'se', label: 'Standard error', digits: 2 }, { key: 'm', label: 'Margin of error', unit: '±', digits: 2 }, { key: 'cov', label: 'Intervals that contain the truth', unit: '%', digits: 1 }],
    model: ({ n, sd, c, bias }) => { const se = sd / Math.sqrt(n), z = zOf(c / 100); return { se, m: z * se, cov: 100 * (phi(z - bias / se) - phi(-z - bias / se)) } },
    plot: { kind: 'sweep', x: 'n', y: ['m'], yLabel: 'Margin of error (±)' }, equation: 'margin = z·σ/√n',
    mission: { text: 'Show how size can mislead: with a bias of 2 or more, make fewer than 10% of intervals contain the truth.', test: (o, p) => p.bias >= 2 && o.cov < 10 },
    insight: 'With biased sampling, more data makes you more certain of the wrong answer.',
    assumes: 'Random independent draws and a known spread. Normal approximation.',
  },
  {
    id: 'patterns', title: 'Grow a sunflower', brief: 'Choose the turn between one seed and the next. Small changes matter.',
    params: [{ key: 'turn', label: 'Turn per seed', min: 90, max: 180, step: 0.1, def: 120, unit: '°' }, { key: 'n', label: 'Seeds', min: 50, max: 400, step: 10, def: 260 }],
    out: [{ key: 'ev', label: 'Evenness of packing', unit: '%', digits: 0 }, { key: 'gold', label: 'Distance from golden angle', unit: '°', digits: 2 }],
    model: ({ turn, n }) => ({ ev: evenness(n, turn), gold: Math.abs(turn - 137.5078) }),
    plot: { kind: 'series', xLabel: 'Turn per seed (°)', yLabel: 'Evenness (%)', series: ({ n }) => [{ name: 'Evenness', points: Array.from({ length: 91 }, (_, i) => { const t = i === 47 ? 137.5 : 90 + i; return [t, evenness(Math.min(n, 160), t)] }) }] },
    equation: 'seed k: angle = k × turn, radius ∝ √k',
    mission: { text: 'Find a turn that packs with an evenness of at least 85%.', test: o => o.ev >= 85 },
    insight: 'There is a sharp peak, and a tenth of a degree matters. Plants reach it without measuring, because each bud simply grows where there is most room.',
    assumes: 'Equal point-like seeds. Evenness compares the smallest gap among outer seeds with a perfect hexagonal packing.',
  },
]
