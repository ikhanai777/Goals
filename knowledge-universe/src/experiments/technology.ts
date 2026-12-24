import type { Experiment } from '@/types'
import { fitExperiment, polyval, truth } from '@/sim/stats'

export function turtle(n: number, turn: number, grow: number) {
  const pts: [number, number][] = [[0, 0]]
  let a = 0, x = 0, y = 0, s = 1
  for (let i = 0; i < n; i++) { x += Math.cos(a) * s; y += Math.sin(a) * s; pts.push([x, y]); a += (turn * Math.PI) / 180; s *= 1 + grow / 100 }
  return pts
}
const C_FIBRE = 200000
export const technology: Experiment[] = [
  {
    id: 'programming', title: 'Turtle loop', brief: 'repeat N times: forward, turn, grow. Predict the shape before you run it.',
    params: [{ key: 'n', label: 'Repeat', min: 1, max: 80, step: 1, def: 4, unit: 'times' }, { key: 'turn', label: 'Turn', min: 0, max: 180, step: 1, def: 90, unit: '°' }, { key: 'g', label: 'Grow each step', min: 0, max: 12, step: 1, def: 0, unit: '%' }],
    out: [{ key: 'gap', label: 'Distance from start', digits: 2 }, { key: 'turns', label: 'Full rotations', digits: 2 }, { key: 'len', label: 'Path length', digits: 1 }],
    model: ({ n, turn, g }) => { const p = turtle(n, turn, g), e = p[p.length - 1]; let len = 0; for (let i = 1; i < p.length; i++) len += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return { gap: Math.hypot(...e), turns: (n * turn) / 360, len } },
    plot: { kind: 'series', xLabel: 'x', yLabel: 'y', series: ({ n, turn, g }) => [{ name: 'Trail', points: turtle(n, turn, g) }] },
    equation: 'closed when N × turn is a multiple of 360° (and grow = 0)',
    mission: { text: 'Draw a closed five-pointed star with exactly 5 steps.', test: (o, p) => p.n === 5 && p.g === 0 && o.gap < 0.01 && o.turns >= 1.9 },
    insight: 'One number changed turns a square into a spiral galaxy. Simple rules plus repetition give rich results.',
    assumes: 'Exact arithmetic and a flat plane.',
  },
  {
    id: 'algorithms', title: 'Race the searches', brief: 'Grow the list and compare the work.',
    params: [{ key: 'ln', label: 'List size, power of ten', min: 1, max: 9, step: 0.5, def: 6, unit: '(10ˣ)' }, { key: 'q', label: 'Number of searches', min: 1, max: 1000, step: 1, def: 1 }],
    out: [{ key: 'lin', label: 'Scan every item: steps', digits: 0 }, { key: 'bin', label: 'Sort once, then halve: steps', digits: 0 }, { key: 'one', label: 'Steps per binary search', digits: 0 }, { key: 'ratio', label: 'Scan ÷ halving', digits: 2 }],
    model: ({ ln, q }) => { const n = 10 ** ln, one = Math.ceil(Math.log2(n)), lin = (n / 2) * q, bin = n * Math.log2(n) + one * q; return { lin, bin, one, ratio: lin / bin } },
    plot: { kind: 'sweep', x: 'q', y: ['lin', 'bin'], yLabel: 'Total steps' }, equation: 'scan: q·n/2;  sort then search: n·log₂n + q·log₂n',
    mission: { text: 'For a million items, find the smallest number of searches at which sorting first pays off (within 5).', test: (o, p) => p.ln === 6 && o.ratio >= 1 && o.ratio <= 1.13 },
    insight: 'Sorting is wasted on a single search and nearly free over a thousand. The best algorithm depends on how it will be used.',
    assumes: 'Counts comparisons only, on average for scanning and in the worst case for halving.',
  },
  {
    id: 'cybersecurity', title: 'Outlast the guesser', brief: 'Choose a random password. The attacker can guess at the speed you set.',
    params: [
      { key: 'len', label: 'Length', min: 4, max: 24, step: 1, def: 8 }, { key: 'set', label: 'Characters used', min: 0, max: 3, step: 1, def: 0, names: ['a–z (26)', 'a–z and 0–9 (36)', 'Upper, lower, digits (62)', 'All keyboard symbols (94)'] },
      { key: 'lg', label: 'Guesses per second, power of ten', min: 2, max: 14, step: 1, def: 10, unit: '(10ˣ)' },
    ],
    out: [{ key: 'bits', label: 'Entropy', unit: 'bits', digits: 1 }, { key: 'yrs', label: 'Average time to crack', unit: 'years', digits: 3 }],
    model: ({ len, set, lg }) => { const bits = len * Math.log2([26, 36, 62, 94][Math.round(set)]); return { bits, yrs: 2 ** (bits - 1) / 10 ** lg / 3.156e7 } },
    plot: { kind: 'series', xLabel: 'Length', yLabel: 'Entropy (bits)', series: () => [26, 94].map(a => ({ name: a === 26 ? 'a–z only' : 'All symbols', points: Array.from({ length: 21 }, (_, i) => [i + 4, (i + 4) * Math.log2(a)] as [number, number]) })) },
    equation: 'bits = length × log₂(alphabet)',
    mission: { text: 'Using only the letters a–z, survive 10¹² guesses a second for more than 1,000 years.', test: (o, p) => p.set === 0 && p.lg >= 12 && o.yrs > 1000 },
    insight: 'A few more plain letters beat a full set of symbols, and they are easier to remember.',
    assumes: 'Truly random characters. A password a person invents is far weaker than this says.',
  },
  {
    id: 'machine-learning', title: 'Fit or overfit', brief: 'Let the model bend more and watch both errors.',
    params: [{ key: 'deg', label: 'Model flexibility (degree)', min: 1, max: 11, step: 1, def: 1 }, { key: 'noise', label: 'Noise in the data', min: 0, max: 0.6, step: 0.05, def: 0.25 }, { key: 'n', label: 'Training examples', min: 12, max: 120, step: 6, def: 12 }],
    out: [{ key: 'train', label: 'Training error', digits: 3 }, { key: 'test', label: 'Test error', digits: 3 }],
    model: ({ deg, noise, n }) => { const f = fitExperiment(Math.round(deg), noise, Math.round(n)); return { train: f.train, test: Math.min(f.test, 50) } },
    plot: { kind: 'series', xLabel: 'Input', yLabel: 'Output', series: ({ deg, noise, n }) => { const f = fitExperiment(Math.round(deg), noise, Math.round(n)), xs = Array.from({ length: 81 }, (_, i) => -1 + i / 40); return [{ name: 'Model', points: xs.map(x => [x, Math.max(-2.5, Math.min(2.5, polyval(f.c, x)))]) }, { name: 'True pattern', dashed: true, points: xs.map(x => [x, truth(x)]) }] } },
    equation: 'minimise Σ(prediction − example)² over polynomial coefficients',
    mission: { text: 'With 12 examples and noise of at least 0.25, bring the test error below 0.32.', test: (o, p) => p.n === 12 && p.noise >= 0.25 && o.test < 0.32 },
    insight: 'Training error only ever falls as flexibility rises. It cannot warn you. Only unseen data can.',
    assumes: 'Polynomial least squares on simulated data with a fixed random seed. Test data comes from the same pattern.',
  },
  {
    id: 'internet', title: 'Send it across the world', brief: 'Set the distance, line speed and loss.',
    params: [
      { key: 'km', label: 'Cable distance', min: 10, max: 20000, step: 10, def: 6000, unit: 'km' }, { key: 'hops', label: 'Routers on the way', min: 1, max: 30, step: 1, def: 12 },
      { key: 'bw', label: 'Line speed', min: 1, max: 1000, step: 1, def: 100, unit: 'Mbit/s' }, { key: 'loss', label: 'Packet loss', min: 0.001, max: 2, step: 0.001, def: 0.01, unit: '%' },
    ],
    out: [{ key: 'rtt', label: 'Round trip', unit: 'ms', digits: 1 }, { key: 'thr', label: 'Usable speed', unit: 'Mbit/s', digits: 1 }, { key: 't', label: 'Time for a 5 MB photo', unit: 's', digits: 2 }],
    model: ({ km, hops, bw, loss }) => { const rtt = (2 * km / C_FIBRE) * 1000 + hops * 0.5, tcp = ((1460 * 8) / (rtt / 1000)) * (1.22 / Math.sqrt(loss / 100)) / 1e6, thr = Math.min(bw, tcp); return { rtt, thr, t: rtt / 1000 + 40 / thr } },
    plot: { kind: 'sweep', x: 'km', y: ['thr'], yLabel: 'Usable speed (Mbit/s)' }, equation: 'speed ≤ min(line, 1.22·MSS / (RTT·√loss))',
    mission: { text: 'Serve a user 10,000 km from headquarters: get the photo to them in under 0.5 s without touching loss (0.01% or more).', test: (o, p) => o.t < 0.5 && p.loss >= 0.01 },
    insight: 'Buying a faster line did nothing at 10,000 km. Placing a copy nearby, as delivery networks do, solves it.',
    assumes: 'Classic loss-limited TCP, straight fibre and 0.5 ms per router for the round trip.',
  },
  {
    id: 'future-tech', title: 'Keep the qubits alive', brief: 'Add qubits, then gates, and see what error does.',
    params: [{ key: 'n', label: 'Qubits', min: 1, max: 100, step: 1, def: 20 }, { key: 'G', label: 'Gates', min: 10, max: 10000, step: 10, def: 500 }, { key: 'lp', label: 'Error per gate, power of ten', min: -6, max: -1, step: 0.1, def: -2.5, unit: '(10ˣ)' }],
    out: [{ key: 'amp', label: 'Numbers to describe the state' }, { key: 'mem', label: 'Classical memory needed', unit: 'GB' }, { key: 'ok', label: 'Chance of an error-free run', unit: '%', digits: 2 }],
    model: ({ n, G, lp }) => ({ amp: 2 ** n, mem: (2 ** n * 16) / 1e9, ok: 100 * (1 - 10 ** lp) ** G }),
    plot: { kind: 'sweep', x: 'G', y: ['ok'], yLabel: 'Chance of an error-free run (%)' }, equation: 'amplitudes = 2ⁿ,  success ≈ (1 − p)^gates',
    mission: { text: 'Design a run no ordinary memory could store (over 1,000,000 GB) with 1,000 gates or more and at least a 50% chance of no error.', test: (o, p) => o.mem > 1e6 && p.G >= 1000 && o.ok >= 50 },
    insight: 'Adding qubits is the easy half. Without better gates, extra size buys only a bigger pile of noise.',
    assumes: 'Independent gate errors and no error correction.',
  },
]
