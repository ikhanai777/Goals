import type { Experiment } from '@/types'

export const MATERIALS = [
  { name: 'Mild steel', E: 200, y: 250, rho: 7850 }, { name: 'Aluminium 6061-T6', E: 69, y: 276, rho: 2700 },
  { name: 'Titanium Ti-6Al-4V', E: 114, y: 880, rho: 4430 }, { name: 'Nylon', E: 2.7, y: 70, rho: 1140 },
]
export const engineering: Experiment[] = [
  {
    id: 'machine-elements', title: 'Move the load', brief: 'Set the arms of a lever and see what your push becomes.',
    params: [
      { key: 'F', label: 'Your push', min: 20, max: 400, step: 10, def: 100, unit: 'N' }, { key: 'La', label: 'Effort arm', min: 0.2, max: 3, step: 0.1, def: 1.5, unit: 'm' },
      { key: 'Lb', label: 'Load arm', min: 0.1, max: 1.5, step: 0.05, def: 0.5, unit: 'm' }, { key: 'eff', label: 'Efficiency', min: 50, max: 100, step: 1, def: 95, unit: '%' },
    ],
    out: [{ key: 'out', label: 'Force on the load', unit: 'N', digits: 0 }, { key: 'ma', label: 'Force multiplied by', unit: '×' }, { key: 'dist', label: 'Your hand travels per cm of lift', unit: 'cm', digits: 1 }],
    model: ({ F, La, Lb, eff }) => ({ out: (F * La * eff) / (Lb * 100), ma: (La / Lb) * (eff / 100), dist: La / Lb }),
    plot: { kind: 'sweep', x: 'Lb', y: ['out'], yLabel: 'Force on the load (N)' }, equation: 'F_load = F × (effort arm / load arm) × efficiency',
    mission: { text: 'Lift a 2,000 N motor while your hand travels no more than 12 cm per cm of lift.', test: o => o.out >= 2000 && o.dist <= 12.0001 },
    insight: 'Shortening the load arm is more powerful than lengthening the handle: force rises without limit as the arm shrinks, until the part breaks.',
    assumes: 'A rigid, weightless lever moving slowly.',
  },
  {
    id: 'robotics', title: 'Reach the target', brief: 'Turn the joints to bring the gripper to the amber target at x = 1.0 m, y = 1.2 m.',
    params: [
      { key: 't1', label: 'Shoulder angle', min: 0, max: 180, step: 1, def: 55, unit: '°' }, { key: 't2', label: 'Elbow angle', min: -150, max: 150, step: 1, def: -45, unit: '°' },
      { key: 'L2', label: 'Forearm length', min: 0.4, max: 1.4, step: 0.05, def: 0.9, unit: 'm' },
    ],
    out: [{ key: 'x', label: 'Gripper x', unit: 'm' }, { key: 'y', label: 'Gripper y', unit: 'm' }, { key: 'reach', label: 'Distance from base', unit: 'm' }, { key: 'err', label: 'Distance from target', unit: 'm' }],
    model: ({ t1, t2, L2 }) => { const a = (t1 * Math.PI) / 180, b = a + (t2 * Math.PI) / 180, x = 1.1 * Math.cos(a) + L2 * Math.cos(b), y = 1.1 * Math.sin(a) + L2 * Math.sin(b); return { x, y, reach: Math.hypot(x, y), err: Math.hypot(x - 1, y - 1.2) } },
    plot: { kind: 'sweep', x: 't2', y: ['reach'], yLabel: 'Distance from base (m)' }, equation: 'x = L₁cosθ₁ + L₂cos(θ₁+θ₂),  y = L₁sinθ₁ + L₂sin(θ₁+θ₂)',
    mission: { text: 'Bring the gripper within 4 cm of the target.', test: o => o.err <= 0.04 },
    insight: 'There is a second solution with the elbow bent the other way. Real robots must choose between them.',
    assumes: 'Upper arm fixed at 1.1 m, motion in one plane, no joint limits or gravity.',
  },
  {
    id: 'materials', title: 'Tensile test', brief: 'Pull a 1 m bar and see how much it stretches and how close it is to yielding.',
    params: [
      { key: 'mat', label: 'Material', min: 0, max: 3, step: 1, def: 0, names: MATERIALS.map(m => m.name) },
      { key: 'F', label: 'Pull', min: 1, max: 100, step: 1, def: 20, unit: 'kN' }, { key: 'd', label: 'Bar diameter', min: 6, max: 40, step: 1, def: 16, unit: 'mm' },
    ],
    out: [{ key: 'stress', label: 'Stress', unit: 'MPa', digits: 0 }, { key: 'strain', label: 'Stretch of a 1 m bar', unit: 'mm' }, { key: 'sf', label: 'Safety factor', unit: '×' }, { key: 'mass', label: 'Mass', unit: 'kg' }],
    model: ({ mat, F, d }) => { const m = MATERIALS[Math.round(mat)], A = (Math.PI * d * d) / 4, s = (F * 1000) / A; return { stress: s, strain: s / m.E, sf: m.y / s, mass: (A / 1e6) * m.rho } },
    plot: { kind: 'sweep', x: 'd', y: ['sf'], yLabel: 'Safety factor' }, equation: 'σ = F/A,  ε = σ/E,  safety = σ_yield/σ',
    mission: { text: 'Carry 50 kN with a safety factor of at least 2 using less than 1.2 kg.', test: (o, p) => p.F >= 50 && o.sf >= 2 && o.mass < 1.2 },
    insight: 'Titanium is not stiffer than steel. It wins on strength for its weight, and stretches more on the way.',
    assumes: 'Uniform stress and typical room-temperature values. Stretch is only valid while the safety factor is above 1.',
  },
  {
    id: 'manufacturing', title: 'Price the part', brief: 'Choose tooling, volume and yield. Find when an expensive mould pays.',
    params: [
      { key: 'setup', label: 'Tooling cost', min: 0, max: 50000, step: 500, def: 12000, unit: '$' }, { key: 'n', label: 'Quantity', min: 50, max: 20000, step: 50, def: 1000 },
      { key: 'c', label: 'Process cost per part', min: 0.2, max: 30, step: 0.1, def: 2, unit: '$' }, { key: 'y', label: 'Yield', min: 50, max: 100, step: 1, def: 95, unit: '%' },
    ],
    out: [{ key: 'unit', label: 'Cost per good part', unit: '$' }, { key: 'good', label: 'Good parts', digits: 0 }, { key: 'be', label: 'Good parts to beat 3D printing at $18', digits: 0 }],
    model: ({ setup, n, c, y }) => { const g = (n * y) / 100; return { unit: (setup + n * c) / g, good: g, be: c / (y / 100) < 18 ? setup / (18 - c / (y / 100)) : Infinity } },
    plot: { kind: 'sweep', x: 'n', y: ['unit'], yLabel: 'Cost per good part ($)' }, equation: 'unit cost = (tooling + quantity × process cost) / good parts',
    mission: { text: 'With tooling of at least $20,000, bring the cost of a good part to $5 or less.', test: (o, p) => p.setup >= 20000 && o.unit <= 5 },
    insight: 'At high volume tooling almost vanishes and yield takes over. The problem changes from buying a mould to controlling a process.',
    assumes: 'One setup, constant yield, scrap has no value.',
  },
  {
    id: 'cad', title: 'Rebuild the bracket', brief: 'Change parameters of an aluminium bracket. The solid, its mass and its stiffness update together.',
    params: [
      { key: 'w', label: 'Width', min: 20, max: 100, step: 1, def: 50, unit: 'mm' }, { key: 't', label: 'Thickness', min: 2, max: 20, step: 0.5, def: 6, unit: 'mm' },
      { key: 'L', label: 'Length', min: 60, max: 250, step: 5, def: 150, unit: 'mm' }, { key: 'h', label: 'Hole diameter', min: 0, max: 18, step: 1, def: 10, unit: 'mm' },
    ],
    out: [{ key: 'mass', label: 'Mass', unit: 'g', digits: 0 }, { key: 'defl', label: 'Tip deflection under 50 N', unit: 'mm', digits: 3 }, { key: 'k', label: 'Stiffness', unit: 'N/mm', digits: 1 }],
    model: ({ w, t, L, h }) => { const k = (3 * 69000 * ((w * t ** 3) / 12)) / L ** 3; return { mass: (w * t * L - (Math.PI * h * h * t) / 4) * 0.0027, k, defl: 50 / k } },
    plot: { kind: 'sweep', x: 't', y: ['defl'], yLabel: 'Tip deflection (mm)' }, equation: 'δ = F·L³ / (3E·w·t³/12)',
    mission: { text: 'Keep a bracket at least 150 mm long under 0.5 mm deflection and under 160 g.', test: (o, p) => p.L >= 150 && o.defl <= 0.5 && o.mass <= 160 },
    insight: 'The winning bracket is narrow and thick, not wide and thin. Material far from the bending axis does the most work.',
    assumes: 'Cantilever with an end load. The hole affects mass only.',
  },
  {
    id: 'product-design', title: 'Plan the test rounds', brief: 'Split your testers into rounds. Fixes between rounds let hidden problems surface.',
    params: [
      { key: 'n', label: 'Users per round', min: 1, max: 20, step: 1, def: 5 }, { key: 'r', label: 'Rounds', min: 1, max: 5, step: 1, def: 1 },
      { key: 'p', label: 'Chance a user hits a given problem', min: 5, max: 60, step: 1, def: 31, unit: '%' }, { key: 'fresh', label: 'New problems each fix creates', min: 0, max: 40, step: 5, def: 20, unit: '%' },
    ],
    out: [{ key: 'left', label: 'Problems left of 100', digits: 0 }, { key: 'found', label: 'Found in the first round', unit: '%', digits: 0 }, { key: 'cost', label: 'Users needed', digits: 0 }],
    model: ({ n, r, p, fresh }) => { const f = 1 - (1 - p / 100) ** n; let left = 100; for (let i = 0; i < r; i++) left = left * (1 - f) + left * f * (fresh / 100); return { left, found: 100 * f, cost: n * r } },
    plot: { kind: 'sweep', x: 'n', y: ['found'], yLabel: 'Problems found in the first round (%)' }, equation: 'found = 1 − (1 − p)ⁿ per round',
    mission: { text: 'With 15 users or fewer, get down to 5 problems or fewer while each fix creates 20% new ones.', test: (o, p) => o.cost <= 15 && o.left <= 5 && p.fresh >= 20 },
    insight: 'One round of 15 leaves about 20 problems, because nobody checks the fixes. Three rounds of 5 leave only a few.',
    assumes: 'Equal, independent problems. All found problems are fixed.',
  },
]
