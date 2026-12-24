import type { Experiment } from '@/types'
import { hodgkinHuxley } from '@/sim/neuron'
import { expectedMax } from '@/sim/stats'

/** Retention with reviews: exponential forgetting whose stability grows more when recall was harder. */
export function retention(first: number, gap: number, reviews: number, days: number) {
  let S = first, last = 0
  const pts: [number, number][] = []
  for (let k = 0, at = gap; k <= reviews; k++, at += gap) {
    const end = k === reviews ? days : Math.min(at, days)
    for (let i = 0; i <= 12; i++) { const t = last + ((end - last) * i) / 12; pts.push([t, 100 * Math.exp(-(t - last) / S)]) }
    if (end >= days) break
    const R = Math.exp(-(end - last) / S); S *= 1 + 2.2 * R * (1 - R) * 4 * 0.75 + 0.15; last = end
  }
  return { pts, final: 100 * Math.exp(-(days - last) / S), S }
}
/** Correcting towards a goal using information that arrives `delay` steps late. */
export function delayedLoop(gain: number, delay: number, goal = 38, start = 18, steps = 80) {
  const x = [start]
  for (let i = 0; i < steps; i++) x.push(Math.max(-60, Math.min(140, x[i] + gain * (goal - x[Math.max(0, i - delay)]))))
  return x
}
export const mind: Experiment[] = [
  {
    id: 'neuron', title: 'Make a neuron fire', brief: 'Inject current and see whether the membrane reaches threshold. Then block sodium channels.',
    params: [{ key: 'I', label: 'Injected current', min: 0, max: 40, step: 0.5, def: 10, unit: 'µA/cm²' }, { key: 'na', label: 'Working sodium channels', min: 0, max: 100, step: 5, def: 100, unit: '%' }],
    out: [{ key: 'spikes', label: 'Spikes in 75 ms', digits: 0 }, { key: 'peak', label: 'Highest voltage', unit: 'mV', digits: 0 }],
    model: ({ I, na }) => { const r = hodgkinHuxley(I, na / 100); return { spikes: r.spikes, peak: r.peak } },
    plot: { kind: 'series', xLabel: 'Time (ms)', yLabel: 'Membrane voltage (mV)', series: ({ I, na }) => [{ name: 'Membrane voltage', points: hodgkinHuxley(I, na / 100).trace }] },
    equation: 'C·dV/dt = I − g_Na·m³h(V−E_Na) − g_K·n⁴(V−E_K) − g_L(V−E_L)',
    mission: { text: 'Make the neuron fire at least 6 times in the window.', test: o => o.spikes >= 6 },
    insight: 'Compare the spikes at 10 and 20: more of them, but no taller. Strength is sent as frequency.',
    assumes: 'The 1952 Hodgkin–Huxley equations for a squid axon at 6.3 °C, one patch of membrane, steady current.',
  },
  {
    id: 'psychology', title: 'Just noticeable difference', brief: 'Set a starting level and a change. Would people notice?',
    params: [{ key: 'I', label: 'Starting level', min: 10, max: 1000, step: 10, def: 100 }, { key: 'd', label: 'Added amount', min: 1, max: 100, step: 1, def: 10 }, { key: 'k', label: 'Weber fraction', min: 1, max: 20, step: 1, def: 8, unit: '%' }],
    out: [{ key: 'jnd', label: 'Smallest noticeable change', digits: 1 }, { key: 'pct', label: 'Your change', unit: '%', digits: 1 }, { key: 'ratio', label: 'Change ÷ threshold', digits: 2 }],
    model: ({ I, d, k }) => ({ jnd: (I * k) / 100, pct: (100 * d) / I, ratio: d / ((I * k) / 100) }),
    plot: { kind: 'sweep', x: 'I', y: ['jnd'], yLabel: 'Smallest noticeable change' }, equation: 'ΔI = k·I',
    mission: { text: 'Hide an addition of at least 40 so that it falls below the threshold.', test: (o, p) => p.d >= 40 && o.ratio < 1 },
    insight: 'The same added amount can be glaring or invisible. Only the ratio matters.',
    assumes: 'A constant Weber fraction, which fails for very faint or extreme stimuli.',
  },
  {
    id: 'biases', title: 'The base-rate trap', brief: '1,000 people are tested. How many positives are real?',
    params: [{ key: 'b', label: 'People who have the condition', min: 0.5, max: 50, step: 0.5, def: 1, unit: '%' }, { key: 's', label: 'Test catches the ill', min: 50, max: 100, step: 1, def: 95, unit: '%' }, { key: 'f', label: 'False alarms among the healthy', min: 0.5, max: 30, step: 0.5, def: 5, unit: '%' }],
    out: [{ key: 'ppv', label: 'Chance a positive is truly ill', unit: '%', digits: 1 }, { key: 'tp', label: 'True positives per 1,000', digits: 1 }, { key: 'fp', label: 'False positives per 1,000', digits: 1 }],
    model: ({ b, s, f }) => { const tp = (10 * b * s) / 100, fp = ((1000 - 10 * b) * f) / 100; return { tp, fp, ppv: (100 * tp) / (tp + fp) } },
    plot: { kind: 'sweep', x: 'b', y: ['ppv'], yLabel: 'Chance a positive is truly ill (%)' }, equation: 'P(ill | +) = P(+ | ill)·P(ill) / P(+)',
    mission: { text: 'For a condition affecting 1% or fewer, make a positive result right at least half the time.', test: (o, p) => p.b <= 1 && o.ppv >= 50 },
    insight: 'Catching more of the ill hardly helps. For rare conditions, false alarms decide everything.',
    assumes: 'One test per person, and error rates that are the same for everyone.',
  },
  {
    id: 'memory', title: 'Beat the forgetting curve', brief: 'You will be tested on day 60. Place your reviews.',
    params: [{ key: 'n', label: 'Number of reviews', min: 0, max: 6, step: 1, def: 3 }, { key: 'gap', label: 'Days between reviews', min: 1, max: 20, step: 1, def: 1 }, { key: 'S', label: 'Initial stability', min: 1, max: 10, step: 0.5, def: 3, unit: 'days' }],
    out: [{ key: 'R', label: 'Recall on day 60', unit: '%', digits: 0 }, { key: 'st', label: 'Final stability', unit: 'days', digits: 1 }],
    model: ({ n, gap, S }) => { const r = retention(S, gap, n, 60); return { R: r.final, st: r.S } },
    plot: { kind: 'series', xLabel: 'Day', yLabel: 'Chance of recall (%)', series: ({ n, gap, S }) => [{ name: 'Chance of recall', points: retention(S, gap, n, 60).pts }] },
    equation: 'R = e^(−t/S);  each review multiplies S, most when R ≈ 50%',
    mission: { text: 'Reach at least 60% recall on day 60 using 5 reviews or fewer.', test: (o, p) => o.R >= 60 && p.n <= 5 },
    insight: 'Same number of reviews, very different results. Reviews placed when you have half forgotten do the most work.',
    assumes: 'An illustrative spacing model with exponential forgetting. Shapes follow research; exact numbers do not.',
  },
  {
    id: 'learning', title: 'Practice makes faster', brief: 'Set how you start and how quickly you learn.',
    params: [{ key: 'N', label: 'Practice trials', min: 1, max: 1000, step: 1, def: 50 }, { key: 'B', label: 'First attempt', min: 10, max: 120, step: 5, def: 60, unit: 's' }, { key: 'c', label: 'Learning rate', min: 0.1, max: 0.8, step: 0.05, def: 0.4 }],
    out: [{ key: 'T', label: 'Time per attempt now', unit: 's', digits: 1 }, { key: 'gain', label: 'Total improvement', unit: '%', digits: 0 }, { key: 'next', label: 'Trials to halve it again', digits: 0 }],
    model: ({ N, B, c }) => ({ T: B * N ** -c, gain: 100 * (1 - N ** -c), next: N * 2 ** (1 / c) - N }),
    plot: { kind: 'sweep', x: 'N', y: ['T'], yLabel: 'Time per attempt (s)' }, equation: 'T = B·N^(−c)',
    mission: { text: 'Bring a task of at least 60 s below 6 s using no more than 200 trials.', test: (o, p) => p.B >= 60 && o.T < 6 && p.N <= 200 },
    insight: 'Better practice (a higher learning rate) beats longer practice. Early gains are cheap; every halving costs more than the last.',
    assumes: 'The power law of practice without a floor. Averages follow it better than individuals.',
  },
  {
    id: 'habits', title: 'Grow a habit', brief: 'Choose how simple the action is and how regularly you do it.',
    params: [{ key: 'd', label: 'Days since starting', min: 1, max: 250, step: 1, def: 21 }, { key: 'half', label: 'Repetitions to half-automatic', min: 5, max: 80, step: 1, def: 20 }, { key: 'k', label: 'Days you actually do it', min: 20, max: 100, step: 5, def: 85, unit: '%' }],
    out: [{ key: 'A', label: 'Automaticity', unit: '%', digits: 0 }, { key: 'to95', label: 'Days to 95% automatic', digits: 0 }],
    model: ({ d, half, k }) => ({ A: 100 * (1 - 2 ** ((-d * k) / 100 / half)), to95: (half * Math.log2(20)) / (k / 100) }),
    plot: { kind: 'sweep', x: 'd', y: ['A'], yLabel: 'Automaticity (%)' }, equation: 'A = 1 − 2^(−repetitions / half)',
    mission: { text: 'Reach 95% automaticity in 66 days or fewer while doing it on 80% of days at most.', test: (o, p) => o.to95 <= 66 && p.k <= 80 },
    insight: 'Making the action simpler helps more than never missing a day.',
    assumes: 'An asymptotic curve as in Lally et al. (2010), in which missed days merely delay progress.',
  },
  {
    id: 'creativity', title: 'Best of many', brief: 'Vary how many ideas you produce and how different they are.',
    params: [{ key: 'n', label: 'Number of ideas', min: 1, max: 200, step: 1, def: 10 }, { key: 'mu', label: 'Average quality', min: 0, max: 80, step: 1, def: 40 }, { key: 'sd', label: 'Variety (spread)', min: 1, max: 30, step: 1, def: 10 }],
    out: [{ key: 'best', label: 'Expected best idea', digits: 1 }, { key: 'above', label: 'Expected ideas above 70', digits: 1 }],
    model: ({ n, mu, sd }) => { const z = (70 - mu) / sd; return { best: mu + sd * expectedMax(n), above: n * (1 - (1 / (1 + Math.exp(-1.5976 * z - 0.07056 * z ** 3)))) } },
    plot: { kind: 'sweep', x: 'n', y: ['best'], yLabel: 'Expected quality of the best idea' }, equation: 'best ≈ mean + spread × E[max of n]',
    mission: { text: 'With average quality of 35 or less, get an expected best idea of 80 or more.', test: (o, p) => p.mu <= 35 && o.best >= 80 },
    insight: 'A team with a lower average but more variety often wins, because you only ever use the best idea.',
    assumes: 'Quality is normally distributed and you can recognise the best idea.',
  },
  {
    id: 'critical-thinking', title: 'How surprising is a discovery?', brief: 'Set how many ideas are tested and how good the tests are.',
    params: [
      { key: 'k', label: 'Useless ideas tested', min: 1, max: 60, step: 1, def: 20 }, { key: 'a', label: 'False-positive rate', min: 0.5, max: 20, step: 0.5, def: 5, unit: '%' },
      { key: 'pr', label: 'Ideas that are actually true', min: 1, max: 60, step: 1, def: 10, unit: '%' }, { key: 'pw', label: 'Chance a true effect is found', min: 10, max: 95, step: 5, def: 40, unit: '%' },
    ],
    out: [{ key: 'any', label: 'Chance of at least one fluke', unit: '%', digits: 0 }, { key: 'ppv', label: 'A positive result is true', unit: '%', digits: 0 }],
    model: ({ k, a, pr, pw }) => ({ any: 100 * (1 - (1 - a / 100) ** k), ppv: (100 * pr * pw) / (pr * pw + (100 - pr) * a) }),
    plot: { kind: 'sweep', x: 'k', y: ['any'], yLabel: 'Chance of at least one fluke (%)' }, equation: 'P(fluke) = 1 − (1 − α)ᵏ',
    mission: { text: 'In a field where only 10% of ideas are true, make at least 90% of positive results correct.', test: (o, p) => p.pr <= 10 && o.ppv >= 90 },
    insight: 'A result can be “95% significant” and still more likely wrong than right, if the idea was a long shot to begin with.',
    assumes: 'Independent tests and no deliberate manipulation. The second output does not depend on the first slider.',
  },
  {
    id: 'systems-thinking', title: 'The delayed shower', brief: 'You want 38 °C. Choose how strongly you react and how late you feel the change.',
    params: [{ key: 'g', label: 'Strength of reaction', min: 0.02, max: 0.6, step: 0.01, def: 0.3 }, { key: 'd', label: 'Delay', min: 0, max: 10, step: 1, def: 5, unit: 's' }],
    out: [{ key: 'max', label: 'Hottest moment', unit: '°C', digits: 1 }, { key: 'over', label: 'Overshoot', unit: '°C', digits: 1 }, { key: 'settle', label: 'Time to settle within 1 °C', unit: 's', digits: 0 }],
    model: ({ g, d }) => { const x = delayedLoop(g, d), m = Math.max(...x); let s = x.length; while (s > 0 && Math.abs(x[s - 1] - 38) <= 1) s--; return { max: m, over: Math.max(0, m - 38), settle: s >= x.length ? Infinity : s } },
    plot: { kind: 'series', xLabel: 'Time (s)', yLabel: 'Water temperature (°C)', series: ({ g, d }) => [{ name: 'Temperature', points: delayedLoop(g, d).map((v, i) => [i, v]) }, { name: 'Goal', points: [[0, 38], [80, 38]], dashed: true }] },
    equation: 'T(t+1) = T(t) + gain × (goal − T(t − delay))',
    mission: { text: 'With a delay of at least 5 s, settle within 30 s and never exceed 40 °C.', test: (o, p) => p.d >= 5 && o.settle <= 30 && o.max <= 40 },
    insight: 'With a delay, gentler corrections reach the goal sooner than strong ones.',
    assumes: 'One stock and one fixed delay. Temperatures are limited to between −60 and 140 for display.',
  },
]
