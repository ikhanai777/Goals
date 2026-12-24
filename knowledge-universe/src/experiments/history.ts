import type { Experiment } from '@/types'

export const ENGINES = [{ n: 'Newcomen, 1712', e: 0.5 }, { n: 'Smeaton’s improved, 1770s', e: 1.2 }, { n: 'Watt, 1780s', e: 3 }, { n: 'High-pressure Cornish, 1840s', e: 10 }, { n: 'Triple expansion, 1890s', e: 16 }]
export const history: Experiment[] = [
  {
    id: 'ancient-civs', title: 'Feed a city', brief: 'How many people can each farmer support, and how many are free to build?',
    params: [
      { key: 'ha', label: 'Land per farmer', min: 0.5, max: 5, step: 0.1, def: 1.5, unit: 'ha' }, { key: 'y', label: 'Harvest', min: 300, max: 2000, step: 50, def: 400, unit: 'kg/ha' },
      { key: 'loss', label: 'Seed and storage losses', min: 10, max: 60, step: 1, def: 35, unit: '%' }, { key: 'pop', label: 'Population', min: 1000, max: 500000, step: 1000, def: 50000 },
    ],
    out: [{ key: 'fed', label: 'People fed per farmer', digits: 2 }, { key: 'free', label: 'Share free for other work', unit: '%', digits: 0 }, { key: 'spec', label: 'Specialists', digits: 0 }],
    model: ({ ha, y, loss, pop }) => { const fed = (ha * y * (1 - loss / 100)) / 250, free = Math.max(0, 1 - 1 / fed); return { fed, free: 100 * free, spec: pop * free } },
    plot: { kind: 'sweep', x: 'y', y: ['free'], yLabel: 'Share free for other work (%)' }, equation: 'share free = 1 − 1/(people fed per farmer)',
    mission: { text: 'Free at least 20,000 specialists from a population of 50,000 or fewer, with a harvest of no more than 800 kg/ha.', test: (o, p) => p.pop <= 50000 && p.y <= 800 && o.spec >= 20000 },
    insight: 'Below one person fed per farmer nothing is possible. Just above it, a small gain in yield or storage releases thousands.',
    assumes: '250 kg of grain per person a year. Only full-time farmers and no trade or animals.',
  },
  {
    id: 'inventions', title: 'Scribe or press?', brief: 'Compare hours of work per book.',
    params: [
      { key: 'n', label: 'Copies wanted', min: 1, max: 1000, step: 1, def: 10 }, { key: 'pg', label: 'Pages', min: 20, max: 800, step: 10, def: 200 },
      { key: 'set', label: 'Hours to set one page', min: 1, max: 12, step: 0.5, def: 5 }, { key: 'scr', label: 'Pages a scribe copies per hour', min: 0.2, max: 2, step: 0.1, def: 0.5 },
    ],
    out: [{ key: 'press', label: 'Press: hours per book', unit: 'h', digits: 1 }, { key: 'scribe', label: 'Scribe: hours per book', unit: 'h', digits: 0 }, { key: 'cross', label: 'Copies at which the press wins', digits: 0 }],
    model: ({ n, pg, set, scr }) => ({ press: (pg * set) / n + pg * 0.02, scribe: pg / scr, cross: Math.ceil(set / (1 / scr - 0.02)) }),
    plot: { kind: 'sweep', x: 'n', y: ['press', 'scribe'], yLabel: 'Hours per book' }, equation: 'press = pages × setting / copies + pages × 0.02 h',
    mission: { text: 'Bring a book of 300 pages or more to under 10 hours of work per copy.', test: (o, p) => p.pg >= 300 && o.press < 10 },
    insight: 'The press wins after only a few copies. What limited printers was finding enough readers, not speed.',
    assumes: 'Round illustrative rates. Paper, type casting and binding are left out.',
  },
  {
    id: 'industrial-revolution', title: 'Feed the engine', brief: 'Choose an engine and see how much coal it needs.',
    params: [{ key: 'eng', label: 'Engine', min: 0, max: 4, step: 1, def: 0, names: ENGINES.map(e => e.n) }, { key: 'kw', label: 'Power needed', min: 2, max: 200, step: 1, def: 15, unit: 'kW' }, { key: 'price', label: 'Price of coal', min: 2, max: 60, step: 1, def: 10, unit: 'shillings/tonne' }],
    out: [{ key: 'coal', label: 'Coal a day', unit: 'tonnes', digits: 2 }, { key: 'cost', label: 'Fuel cost a day', unit: 'shillings', digits: 1 }, { key: 'eff', label: 'Efficiency', unit: '%', digits: 1 }],
    model: ({ eng, kw, price }) => { const eff = ENGINES[Math.round(eng)].e, coal = (kw * 86400) / (28e6 * (eff / 100)); return { eff, coal, cost: coal * price } },
    plot: { kind: 'sweep', x: 'eng', y: ['coal'], yLabel: 'Coal a day (tonnes)' }, equation: 'coal = power × time / (28 MJ/kg × efficiency)',
    mission: { text: 'A mill far from any mine pays 40 shillings a tonne or more. Give it at least 15 kW for under 70 shillings a day.', test: (o, p) => p.price >= 40 && p.kw >= 15 && o.cost < 70 },
    insight: 'Moving the same engine from the mine to the city could ruin it. Efficiency decided where steam could go.',
    assumes: 'Running day and night at full power. Efficiencies are typical rounded values.',
  },
  {
    id: 'discoveries', title: 'Shadows in two cities', brief: 'Enter the shadow angle and distance as Eratosthenes did.',
    params: [{ key: 'ang', label: 'Difference in shadow angle', min: 1, max: 30, step: 0.1, def: 12, unit: '°' }, { key: 'd', label: 'Distance between cities', min: 100, max: 3000, step: 10, def: 800, unit: 'km' }],
    out: [{ key: 'c', label: 'Circumference', unit: 'km', digits: 0 }, { key: 'r', label: 'Radius', unit: 'km', digits: 0 }, { key: 'err', label: 'Difference from modern value', unit: '%', digits: 1 }],
    model: ({ ang, d }) => { const c = (d * 360) / ang; return { c, r: c / (2 * Math.PI), err: (100 * (c - 40008)) / 40008 } },
    plot: { kind: 'sweep', x: 'ang', y: ['c'], yLabel: 'Circumference (km)' }, equation: 'circumference = distance × 360° / angle',
    mission: { text: 'Use 800 km and find the angle that gives the true circumference to within 1%.', test: (o, p) => p.d === 800 && Math.abs(o.err) <= 1 },
    insight: 'At small angles, a tiny measuring error matters a lot. A greater distance between cities makes the method much more forgiving.',
    assumes: 'Parallel rays, a sphere, and cities exactly north and south of each other.',
  },
  {
    id: 'architecture', title: 'Shape an arch', brief: 'Change the span and rise. Watch the sideways push.',
    params: [
      { key: 'L', label: 'Span', min: 4, max: 40, step: 1, def: 16, unit: 'm' }, { key: 'f', label: 'Rise', min: 1, max: 20, step: 0.5, def: 5, unit: 'm' },
      { key: 'w', label: 'Load', min: 10, max: 120, step: 5, def: 40, unit: 'kN/m' }, { key: 't', label: 'Thickness', min: 0.3, max: 2, step: 0.1, def: 0.8, unit: 'm' },
    ],
    out: [{ key: 'H', label: 'Outward thrust', unit: 'kN', digits: 0 }, { key: 'V', label: 'Weight on each support', unit: 'kN', digits: 0 }, { key: 'sig', label: 'Stress in the stone', unit: 'MPa', digits: 2 }],
    model: ({ L, f, w, t }) => { const H = (w * L * L) / (8 * f), V = (w * L) / 2; return { H, V, sig: Math.hypot(H, V) / t / 1000 } },
    plot: { kind: 'sweep', x: 'f', y: ['H'], yLabel: 'Outward thrust (kN)' }, equation: 'H = wL² / 8f',
    mission: { text: 'Span at least 24 m under 40 kN/m or more with a thrust of 400 kN or less.', test: (o, p) => p.L >= 24 && p.w >= 40 && o.H <= 400 },
    insight: 'Stress in the stone is tiny compared with its strength of 20 MPa or more. Arches fail by losing their shape, not by crushing.',
    assumes: 'A parabolic arch, 1 m wide, with uniform load along the span.',
  },
  {
    id: 'civilization', title: 'Compound people', brief: 'Pick a growth rate and wait.',
    params: [{ key: 'r', label: 'Growth rate', min: 0.02, max: 3, step: 0.01, def: 0.5, unit: '% a year' }, { key: 't', label: 'Years', min: 10, max: 500, step: 5, def: 100 }, { key: 'P', label: 'Starting population', min: 1, max: 1000, step: 1, def: 100, unit: 'million' }],
    out: [{ key: 'end', label: 'Population', unit: 'million', digits: 0 }, { key: 'x', label: 'Multiplied by', unit: '×', digits: 2 }, { key: 'dbl', label: 'Doubling time', unit: 'years', digits: 0 }],
    model: ({ r, t, P }) => { const x = (1 + r / 100) ** t; return { x, end: P * x, dbl: Math.log(2) / Math.log(1 + r / 100) } },
    plot: { kind: 'sweep', x: 't', y: ['end'], yLabel: 'Population (million)' }, equation: 'P(t) = P₀(1 + r)ᵗ',
    mission: { text: 'World population went from about 1,000 million to 8,000 million in 220 years. Find the average rate (7,600 to 8,400 million).', test: (o, p) => p.P === 1000 && p.t === 220 && o.end >= 7600 && o.end <= 8400 },
    insight: 'Less than 1% a year was enough for an eightfold rise. Small rates, kept up, transform everything.',
    assumes: 'A constant rate. Real rates rose until the 1960s and have fallen since.',
  },
]
