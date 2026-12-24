import type { Experiment, Values } from '@/types'

/** Predator–prey model with logistic prey growth, integrated with RK4. */
export function predatorPrey({ r, a, K }: Values, T = 60, dt = 0.02) {
  const f = (x: number, y: number) => [r * x * (1 - x / K) - a * x * y, 0.01 * y * x * a * 10 - 0.5 * y] as const
  let x = 40, y = 9
  const prey: [number, number][] = [], pred: [number, number][] = []
  let minX = x, minY = y, sx = 0, n = 0
  for (let i = 0; i <= T / dt; i++) {
    if (i % 15 === 0) { prey.push([i * dt, x]); pred.push([i * dt, y]) }
    minX = Math.min(minX, x); minY = Math.min(minY, y); if (i * dt > T / 2) { sx += y; n++ }
    const [a1, b1] = f(x, y), [a2, b2] = f(x + a1 * dt / 2, y + b1 * dt / 2), [a3, b3] = f(x + a2 * dt / 2, y + b2 * dt / 2), [a4, b4] = f(x + a3 * dt, y + b3 * dt)
    x = Math.max(0, x + (dt * (a1 + 2 * a2 + 2 * a3 + a4)) / 6); y = Math.max(0, y + (dt * (b1 + 2 * b2 + 2 * b3 + b4)) / 6)
  }
  return { prey, pred, minX, minY, avgY: sx / n }
}
export const nature: Experiment[] = [
  {
    id: 'ecosystems', title: 'Rabbits and foxes', brief: 'Change breeding, hunting and the food supply. Try to keep both species.',
    params: [{ key: 'r', label: 'Rabbit growth rate', min: 0.2, max: 2, step: 0.05, def: 1, unit: 'per month' }, { key: 'a', label: 'Hunting success', min: 0.01, max: 0.3, step: 0.005, def: 0.2 }, { key: 'K', label: 'Rabbits the land can feed', min: 20, max: 300, step: 5, def: 200 }],
    out: [{ key: 'minX', label: 'Fewest rabbits', digits: 1 }, { key: 'minY', label: 'Fewest foxes', digits: 2 }, { key: 'avgY', label: 'Average foxes later on', digits: 1 }],
    model: p => { const s = predatorPrey(p); return { minX: s.minX, minY: s.minY, avgY: s.avgY } },
    plot: { kind: 'series', xLabel: 'Months', yLabel: 'Population', series: p => { const s = predatorPrey(p); return [{ name: 'Rabbits', points: s.prey }, { name: 'Foxes', points: s.pred }] } },
    equation: 'x′ = rx(1 − x/K) − axy,  y′ = 0.1axy − 0.5y',
    mission: { text: 'Keep at least 25 rabbits and 6 foxes alive at all times.', test: o => o.minX >= 25 && o.minY >= 6 },
    insight: 'Better hunters are not better off. High hunting success crashes the rabbits and starves the foxes.',
    assumes: 'Two species, no seasons, no hiding places, no chance events.',
  },
  {
    id: 'marine', title: 'Descend', brief: 'Go down and watch light and pressure. Then make the water murkier.',
    params: [{ key: 'z', label: 'Depth', min: 0, max: 1000, step: 5, def: 50, unit: 'm' }, { key: 'k', label: 'Murkiness', min: 0.02, max: 0.5, step: 0.01, def: 0.03, unit: 'per m' }],
    out: [{ key: 'light', label: 'Light left', unit: '%' }, { key: 'atm', label: 'Pressure', unit: 'atm', digits: 1 }, { key: 'eu', label: 'Sunlit zone reaches', unit: 'm', digits: 0 }],
    model: ({ z, k }) => ({ light: 100 * Math.exp(-k * z), atm: 1 + z / 10.06, eu: Math.log(100) / k }),
    plot: { kind: 'series', xLabel: 'Depth (m)', yLabel: 'Light left (%)', series: ({ k }) => [{ name: 'Light left', points: Array.from({ length: 61 }, (_, i) => [i * 5, 100 * Math.exp(-k * i * 5)]) }] },
    equation: 'I = I₀·e^(−kz)',
    mission: { text: 'A reef at 60 m or deeper needs at least 5% light. Find water clear enough.', test: (o, p) => p.z >= 60 && o.light >= 5 },
    insight: 'A small rise in murkiness costs an enormous amount of habitat. That is why run-off from land can kill reefs.',
    assumes: 'One attenuation rate for all colours and sea water of constant density.',
  },
  {
    id: 'geology', title: 'Open an ocean', brief: 'Choose a spreading rate and let time pass.',
    params: [{ key: 'v', label: 'Spreading rate (total)', min: 1, max: 16, step: 0.5, def: 2.5, unit: 'cm/yr' }, { key: 't', label: 'Time', min: 1, max: 200, step: 1, def: 60, unit: 'million years' }],
    out: [{ key: 'w', label: 'Width of the ocean', unit: 'km', digits: 0 }, { key: 'dep', label: 'Depth of the oldest floor', unit: 'km', digits: 2 }, { key: 'life', label: 'Moves in 80 years', unit: 'm', digits: 1 }],
    model: ({ v, t }) => ({ w: v * t * 10, dep: t <= 80 ? 2.5 + 0.35 * Math.sqrt(t) : 6.4 - 3.2 * Math.exp(-t / 62.8), life: v * 0.8 }),
    plot: { kind: 'sweep', x: 't', y: ['dep'], yLabel: 'Depth of the oldest floor (km)' }, equation: 'width = rate × time;  depth ≈ 2.5 + 0.35√age',
    mission: { text: 'Recreate the Atlantic: about 4,500 km wide (±200) after 180 million years.', test: (o, p) => p.t === 180 && Math.abs(o.w - 4500) <= 200 },
    insight: 'A motion too slow to notice in a lifetime adds up to an ocean. Deep time makes slow things powerful.',
    assumes: 'A constant rate and no subduction. Depth follows the Parsons–Sclater cooling curves.',
  },
  {
    id: 'climate', title: 'Balance the planet', brief: 'Change sunlight, reflectivity and CO₂. The temperature moves until energy balances.',
    params: [
      { key: 'S', label: 'Sunlight', min: 1200, max: 1500, step: 1, def: 1361, unit: 'W/m²' }, { key: 'al', label: 'Reflectivity (albedo)', min: 0.1, max: 0.6, step: 0.01, def: 0.3 },
      { key: 'co2', label: 'Carbon dioxide', min: 180, max: 1200, step: 10, def: 280, unit: 'ppm' }, { key: 'ecs', label: 'Warming per CO₂ doubling', min: 1.2, max: 5, step: 0.1, def: 3, unit: '°C' },
    ],
    out: [{ key: 'T', label: 'Surface temperature', unit: '°C', digits: 1 }, { key: 'bare', label: 'With no greenhouse gases', unit: '°C', digits: 1 }, { key: 'dT', label: 'Warming from CO₂', unit: '°C', digits: 1 }],
    model: ({ S, al, co2, ecs }) => { const q = (S * (1 - al)) / 4, dT = ecs * Math.log2(co2 / 280); return { bare: (q / 5.67e-8) ** 0.25 - 273.15, dT, T: (q / (0.6095 * 5.67e-8)) ** 0.25 - 273.15 + dT } },
    plot: { kind: 'sweep', x: 'co2', y: ['T'], yLabel: 'Surface temperature (°C)' }, equation: 'S(1 − α)/4 = εσT⁴;  ΔT = sensitivity × log₂(CO₂/280)',
    mission: { text: 'Keep the surface below 15.5 °C at 560 ppm or more, using reflectivity alone (leave sunlight and sensitivity as they were).', test: (o, p) => p.co2 >= 560 && o.T < 15.5 && p.S === 1361 && p.ecs === 3 },
    insight: 'A change in reflectivity of just two or three points offsets a doubling of CO₂. That is why clouds matter so much for projections.',
    assumes: 'A single global average and final equilibrium. It shows no regions, no oceans and no timing. The mission is a thought experiment, not a proposal.',
  },
  {
    id: 'plants', title: 'Find the limiting factor', brief: 'Raise one factor at a time. Notice when it stops helping.',
    params: [{ key: 'L', label: 'Light', min: 0, max: 2000, step: 10, def: 200, unit: 'µmol/m²/s' }, { key: 'C', label: 'Carbon dioxide', min: 50, max: 1500, step: 10, def: 420, unit: 'ppm' }, { key: 'T', label: 'Temperature', min: 5, max: 45, step: 1, def: 18, unit: '°C' }],
    out: [{ key: 'A', label: 'Rate of photosynthesis', unit: '% of maximum', digits: 0 }, { key: 'fl', label: 'Light satisfied', unit: '%', digits: 0 }, { key: 'fc', label: 'CO₂ satisfied', unit: '%', digits: 0 }, { key: 'ft', label: 'Temperature suited', unit: '%', digits: 0 }],
    model: ({ L, C, T }) => { const fl = L / (L + 250), fc = Math.max(0, (C - 50) / (C + 250)), ft = Math.exp(-(((T - 27) / 11) ** 2)); return { fl: 100 * fl, fc: 100 * fc, ft: 100 * ft, A: 100 * fl * fc * ft } },
    plot: { kind: 'sweep', x: 'L', y: ['A'], yLabel: 'Rate (% of maximum)' }, equation: 'rate = f(light) × f(CO₂) × f(temperature)',
    mission: { text: 'Reach 60% of the maximum with light no higher than 1,200.', test: (o, p) => o.A >= 60 && p.L <= 1200 },
    insight: 'The curve for light flattens because something else has become the limit. Improve that, and light matters again.',
    assumes: 'A generic C3 leaf, well watered. Response curves are typical shapes, not a specific species.',
  },
  {
    id: 'animal-behaviour', title: 'How big should the group be?', brief: 'Balance safety against shared food.',
    params: [{ key: 'n', label: 'Group size', min: 1, max: 60, step: 1, def: 4 }, { key: 'p', label: 'Each looks up', min: 2, max: 60, step: 1, def: 20, unit: '% of time' }, { key: 'food', label: 'Food in the patch', min: 5, max: 100, step: 5, def: 40 }],
    out: [{ key: 'det', label: 'Predator noticed in time', unit: '%', digits: 0 }, { key: 'risk', label: 'My risk in an attack', unit: '%', digits: 1 }, { key: 'eat', label: 'My food', unit: '% of need', digits: 0 }, { key: 'fit', label: 'Overall success', digits: 0 }],
    model: ({ n, p, food }) => { const det = 1 - (1 - p / 100) ** n, risk = (1 - det) / n, eat = (1 - p / 100) * Math.min(1, food / n); return { det: 100 * det, risk: 100 * risk, eat: 100 * eat, fit: 100 * (1 - risk) ** 3 * eat } },
    plot: { kind: 'sweep', x: 'n', y: ['fit'], yLabel: 'Overall success' }, equation: 'noticed = 1 − (1 − p)ⁿ;  risk = (1 − noticed)/n',
    mission: { text: 'With 40 units of food, find a strategy with overall success of 88 or more.', test: (o, p) => p.food === 40 && o.fit >= 88 },
    insight: 'In a larger group each animal can look up less and still be safer. Vigilance is shared, so more time is left for food.',
    assumes: 'Independent looks, three attacks, equal sharing. No relatives and no hierarchy.',
  },
]
