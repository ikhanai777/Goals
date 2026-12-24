import { AU_YR, energy, launch, orbit, stepBody } from '@/sim/gravity'
import { healthy, secretion } from '@/sim/cell'
import { gearTrain } from '@/sim/gears'
import { evaluate, forward, gradients, makeData, makeNet, train } from '@/sim/nn'
import { advance, bestPrice, newFirm, type Decision } from '@/sim/business'
import { solveCircuit, type Part } from '@/sim/circuit'
import { analyse, layout, type Design } from '@/sim/truss'
import { CAP, generation, newWorld } from '@/sim/evolution'
import { binomial, diceSum, mismatch, theory, trial } from '@/sim/probability'
import { recall } from '@/sim/brain'
import { SCENARIOS, expected, live } from '@/sim/decisions'
import { hodgkinHuxley } from '@/sim/neuron'
import { rng } from '@/engine/rng'

const sum = (x: number[]) => x.reduce((a, b) => a + b, 0)

describe('gravity', () => {
  it('reproduces Earth’s orbit', () => { const o = orbit(1, 1, 1); expect(o.period).toBeCloseTo(1, 6); expect(o.vCirc).toBeCloseTo(29.78, 1); expect(o.e).toBeCloseTo(0, 5); expect(AU_YR).toBeCloseTo(4.74, 2) })
  it('escapes at √2 times circular speed', () => { expect(orbit(1, 1, 1.4).bound).toBe(true); expect(orbit(1, 1, 1.42).bound).toBe(false) })
  it('conserves energy and matches the predicted closest distance', () => {
    const b = launch(1, 1, 0.8), E = energy(b, 1); let min = 9
    for (let i = 0; i < 20000; i++) { stepBody(b, 1, 0.0005); min = Math.min(min, Math.hypot(b.x, b.y)) }
    expect(Math.abs(energy(b, 1) / E - 1)).toBeLessThan(1e-4); expect(min).toBeCloseTo(orbit(1, 1, 0.8).near, 3)
  })
})
describe('cell', () => it('is limited by its slowest step', () => {
  expect(secretion(healthy()).out).toBe(100); expect(secretion({ ...healthy(), golgi: 30 })).toMatchObject({ bottleneck: 'golgi', out: 30 })
  expect(secretion({ ...healthy(), mitochondria: 40 })).toMatchObject({ bottleneck: 'ribosomes', limitedByEnergy: true })
}))
describe('gears', () => {
  it('trades speed for torque', () => { const g = gearTrain('pair', [20, 60], 300, 10); expect(g.out).toBeCloseTo(-100); expect(g.torque).toBeCloseTo(29.4); expect(g.same).toBe(false) })
  it('an idler changes direction but not ratio', () => { const g = gearTrain('idler', [20, 33, 60], 300, 10); expect(g.ratio).toBeCloseTo(3); expect(g.same).toBe(true) })
  it('compound stages multiply', () => expect(gearTrain('compound', [12, 48, 12, 48], 160, 1).ratio).toBeCloseTo(16))
  it('never creates power', () => { const g = gearTrain('compound', [12, 48, 12, 48], 160, 1); expect((g.torque * Math.abs(g.out) * 2 * Math.PI) / 60).toBeCloseTo(g.powerOut); expect(g.powerOut).toBeLessThan(g.power) })
})
describe('neural network', () => {
  it('has correct gradients (finite differences)', () => {
    const d = makeData('xor', 30), n = makeNet(3), g = gradients(n, d), h = 1e-5
    n.w[2] += h; const a = evaluate(n, d).loss; n.w[2] -= 2 * h; const b = evaluate(n, d).loss
    expect((a - b) / (2 * h)).toBeCloseTo(g.w[2], 5)
  })
  it('learns XOR with four hidden units, which one unit cannot', () => {
    const d = makeData('xor'), n = makeNet(4), one = makeNet(1)
    train(n, d, 1.5, 4000); train(one, d, 1.5, 4000)
    expect(evaluate(n, d).acc).toBeGreaterThan(93); expect(evaluate(one, d).acc).toBeLessThan(80); expect(forward(n, 0.5, 0.5).p).toBeGreaterThan(0.5)
  })
})
describe('business', () => {
  const play = (d: Decision, n = 12) => { let f = newFirm(); for (let i = 0; i < n; i++) f = advance(f, d); return f }
  it('keeps goods and money accounted for', () => {
    const d = { price: 32, make: 260, ads: 1500 }, f = play(d); expect(f.months).toHaveLength(12)
    expect(sum(f.months.map(m => m.sold)) + f.stock).toBe(260 * 12)
    // Cash + money owed + stock at cost = starting cash + total profit
    expect(f.cash + f.owed + f.stock * 14).toBeCloseTo(18000 + sum(f.months.map(m => m.profit)), 4)
  })
  it('can go bankrupt while selling at a margin', () => { const f = play({ price: 30, make: 900, ads: 4000 }); expect(f.bankrupt).toBe(true) })
  it('has a textbook best price', () => expect(bestPrice()).toBeCloseTo(31.5))
})
describe('circuit', () => {
  const loop = (r: number, flip = false): Part[] => [{ kind: 'battery', a: 0, b: 3, value: 9 }, { kind: 'resistor', a: 0, b: 1, value: r }, flip ? { kind: 'led', a: 2, b: 1 } : { kind: 'led', a: 1, b: 2 }, { kind: 'wire', a: 2, b: 3 }]
  it('drives an LED at the expected current', () => { const s = solveCircuit(loop(470), 4); expect(s.i[2]).toBeCloseTo(7.1 / (470 + 12 + 0.5 + 0.01), 5); expect(s.burnt[2]).toBe(false) })
  it('burns an LED without enough resistance, and blocks reverse current', () => { expect(solveCircuit(loop(100), 4).burnt[2]).toBe(true); expect(Math.abs(solveCircuit(loop(470, true), 4).i[2])).toBeLessThan(1e-6) })
  it('obeys Kirchhoff’s current law in parallel branches', () => {
    const s = solveCircuit([{ kind: 'battery', a: 0, b: 1, value: 9 }, { kind: 'resistor', a: 0, b: 1, value: 100 }, { kind: 'resistor', a: 0, b: 1, value: 300 }], 2)
    expect(s.i[0]).toBeCloseTo(s.i[1] + s.i[2], 6)
  })
  it('detects shorts and open switches', () => {
    expect(solveCircuit([{ kind: 'battery', a: 0, b: 1 }, { kind: 'wire', a: 0, b: 1 }], 2).short).toBe(true)
    expect(solveCircuit([{ kind: 'battery', a: 0, b: 2 }, { kind: 'switch', a: 0, b: 1 }, { kind: 'resistor', a: 1, b: 2, value: 100 }], 3).i[2]).toBeCloseTo(0, 6)
  })
})
describe('truss', () => {
  const D: Design = { span: 24, height: 4, panels: 6, mat: 0, size: 120, load: 300, removed: [] }
  it('is in equilibrium and matches the method of sections', () => {
    const r = analyse({ ...D, load: 3000 }); expect(r.stable).toBe(true)
    // Midspan bottom chord force ≈ moment / height for five equal loads of 600 kN (self-weight is small)
    const M = 1500 * 12 - 600 * 8 - 600 * 4, mid = Math.max(...Object.entries(r.forces).filter(([k]) => layout(D).members.find(m => m.id === k)?.kind === 'top').map(([, v]) => -v))
    expect(mid / 1000 / (M / 4)).toBeGreaterThan(0.95); expect(mid / 1000 / (M / 4)).toBeLessThan(1.12)
  })
  it('collapses as a mechanism without a brace', () => { const b = layout(D).members.find(m => m.kind === 'brace')!; expect(analyse({ ...D, removed: [b.id] }).stable).toBe(false) })
  it('gets lighter but weaker with thin bars', () => { const a = analyse(D), b = analyse({ ...D, size: 40 }); expect(b.mass).toBeLessThan(a.mass); expect(b.worstUse).toBeGreaterThan(a.worstUse); expect(b.mode).toBe('buckling') })
})
describe('evolution', () => {
  const go = (p: { target: number; rate: number; mutation: number; selection: number }, n: number, seed = 1) => { let w = newWorld(0.2, seed); for (let i = 0; i < n; i++) w = generation(w, p); return w }
  it('adapts to a slow change', () => { const w = go({ target: 0.8, rate: 0.01, mutation: 0.04, selection: 0.6 }, 120); expect(w.pop.length).toBeGreaterThan(CAP * 0.7); expect(Math.abs(w.history.at(-1)!.mean - 0.8)).toBeLessThan(0.1) })
  it('dies out when change is sudden and variation small', () => expect(go({ target: 0.95, rate: 0.5, mutation: 0.005, selection: 0.9 }, 40).pop).toHaveLength(0))
  it('cannot adapt without new variation', () => expect(go({ target: 0.8, rate: 0.005, mutation: 0, selection: 0.3 }, 200).history.at(-1)!.mean || 0).toBeLessThan(0.6))
})
describe('probability', () => {
  it('has distributions that sum to one', () => { expect(sum(binomial(12, 0.3))).toBeCloseTo(1); expect(diceSum(2)[5]).toBeCloseTo(1 / 6); expect(sum(diceSum(4))).toBeCloseTo(1) })
  it('converges towards theory', () => {
    const r = rng(2), run = (n: number) => { const th = theory('coins', 10, 0.5), c = th.map(() => 0); for (let i = 0; i < n; i++) c[trial('coins', 10, 0.5, r)]++; return mismatch(c, th) }
    expect(run(20)).toBeGreaterThan(run(20000)); expect(run(20000)).toBeLessThan(2)
  })
})
describe('brain and mind', () => {
  it('fires repeatedly only above threshold', () => { expect(hodgkinHuxley(2).spikes).toBeLessThanOrEqual(1); expect(hodgkinHuxley(15).spikes).toBeGreaterThan(4) })
  it('rewards attention, sleep, spacing and testing', () => {
    const b = { attention: 60, sleep: 6, sessions: 2, testing: false }, w = recall(b).week
    for (const x of [{ attention: 90 }, { sleep: 8 }, { sessions: 4 }, { testing: true }]) expect(recall({ ...b, ...x }).week).toBeGreaterThan(w)
  })
})
describe('decisions', () => {
  it('uses valid probabilities, and samples what it states', () => {
    const r = rng(1)
    for (const s of SCENARIOS) for (const o of s.options) {
      expect(sum(o.outcomes.map(x => x[0]))).toBeCloseTo(1, 6)
      const n = 20000, m = sum(Array.from({ length: n }, () => live(o, r))) / n, spread = Math.max(...o.outcomes.map(x => x[1])) - Math.min(...o.outcomes.map(x => x[1]))
      expect(Math.abs(m - expected(o))).toBeLessThanOrEqual(spread * 0.02 + 1e-9)
    }
    expect(expected(SCENARIOS[2].options[0])).toBeCloseTo(1300); expect(expected(SCENARIOS[0].options[0])).toBeCloseTo(-10); expect(expected(SCENARIOS[0].options[1])).toBeCloseTo(8)
  })
})
