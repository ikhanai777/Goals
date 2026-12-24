import { CONCEPTS, EDGES, JOURNEYS, SOURCES, WORLDS, conceptOf, conceptsIn, neighbours, pathBetween } from '@/content'
import { EXPERIMENTS, experimentOf } from '@/experiments'
import { buildChallenge, grade, makePrediction, makeProblem } from '@/engine/challenge'
import { defaults, plotSeries, run } from '@/engine/experiment'
import { rng } from '@/engine/rng'
import type { Experiment, Values } from '@/types'

describe('worlds', () => {
  it('has eight worlds and at least one concept for every listed topic', () => {
    expect(WORLDS).toHaveLength(8)
    for (const w of WORLDS) for (const t of w.topics) expect(conceptsIn(w.id).some(c => c.topic === t), `${w.name}: ${t}`).toBe(true)
    for (const c of CONCEPTS) expect(WORLDS.find(w => w.id === c.world)!.topics, c.id).toContain(c.topic)
  })
  it('has twelve signature laboratories', () => expect(new Set(CONCEPTS.flatMap(c => c.lab ?? [])).size).toBe(12))
})

describe.each(CONCEPTS.map(c => [c.id, c] as const))('concept %s', (id, c) => {
  it('is complete', () => {
    expect(CONCEPTS.filter(x => x.id === id)).toHaveLength(1)
    expect(c.levels.every(l => l.length > 120)).toBe(true)
    expect(c.parts.length).toBeGreaterThanOrEqual(3)
    expect(c.chain.length).toBeGreaterThanOrEqual(5)
    expect(new Set(c.chain).size).toBe(c.chain.length)
    expect(c.quiz.length).toBeGreaterThanOrEqual(3)
    expect(c.myths.length).toBeGreaterThanOrEqual(2)
    expect(c.apply.length).toBeGreaterThanOrEqual(3)
    expect(c.goal && c.open && c.example).toBeTruthy()
    for (const s of c.src) expect(SOURCES[s], s).toBeDefined()
    for (const [to] of c.links) { expect(conceptOf(to), to).toBeDefined(); expect(to).not.toBe(id) }
    for (const q of c.quiz) { expect(q.o.length).toBeGreaterThanOrEqual(3); expect(new Set(q.o.map(o => o[0])).size).toBe(q.o.length); expect(q.o.every(o => o[1].length > 5)).toBe(true) }
  })
  it('has a laboratory or an experiment', () => expect(!!c.lab || !!experimentOf(id)).toBe(true))
  it('does not name a part in its own description', () => {
    for (const [n, d] of c.parts) expect(d.toLowerCase().includes(n.toLowerCase()), `${n}: ${d}`).toBe(false)
  })
  it('builds a gradable challenge that explains every option', () => {
    for (let k = 0; k < 4; k++) for (const ch of buildChallenge(c, experimentOf(id), k)) {
      if (ch.type === 'choice') {
        expect(ch.options.filter(o => o.right)).toHaveLength(1)
        expect(ch.options.every(o => o.why)).toBe(true)
        expect(grade(ch, ch.options.findIndex(o => o.right))).toBe(true)
        expect(grade(ch, ch.options.findIndex(o => !o.right))).toBe(false)
      } else if (ch.type === 'order') { expect(grade(ch, ch.correct)).toBe(true); expect(grade(ch, ch.items)).toBe(false) }
      else expect(grade(ch, ch.answer)).toBe(true)
    }
  })
})

/** Search the parameter grid and random points for a setting that completes the mission. */
function solve(e: Experiment): Values | null {
  const r = rng(5)
  const snap = (p: Experiment['params'][number], v: number) => +(p.min + Math.round((v - p.min) / p.step) * p.step).toFixed(6)
  const base = defaults(e)
  const specials = [...e.mission.text.matchAll(/\d[\d,]*\.?\d*/g)].map(m => +m[0].replace(/,/g, ''))
  for (let i = 0; i < 60000; i++) {
    const p = Object.fromEntries(e.params.map(q => {
      const u = r(), sp = specials.length && u < 0.35 ? specials[Math.floor(r() * specials.length)] : NaN
      return [q.key, u > 0.75 ? base[q.key] : sp >= q.min && sp <= q.max ? snap(q, sp) : snap(q, q.min + r() * (q.max - q.min))]
    }))
    if (e.mission.test(run(e, p), p)) return p
  }
  return null
}

describe.each(EXPERIMENTS.map(e => [e.id, e] as const))('experiment %s', (id, e) => {
  const d = defaults(e)
  it('belongs to a concept without a laboratory', () => { expect(conceptOf(id)).toBeDefined(); expect(conceptOf(id)!.lab).toBeUndefined() })
  it('responds to every parameter', () => {
    const sig = (p: Values) => JSON.stringify([e.model(p), plotSeries(e, p).series])
    for (const q of e.params) {
      expect(q.def).toBeGreaterThanOrEqual(q.min); expect(q.def).toBeLessThanOrEqual(q.max)
      expect([q.min, q.max].some(v => sig({ ...d, [q.key]: v }) !== sig(d)), q.key).toBe(true)
    }
  })
  it('gives finite results at its defaults and a drawable plot', () => {
    const o = run(e, d)
    for (const k of e.out) expect(Number.isNaN(o[k.key]), k.key).toBe(false)
    for (const s of plotSeries(e, d).series) { expect(s.points.length).toBeGreaterThan(1); expect(s.points.flat().every(Number.isFinite)).toBe(true) }
  })
  it('has a mission that is reachable but not already done', () => {
    expect(e.mission.test(run(e, d), d)).toBe(false)
    expect(solve(e)).not.toBeNull()
  })
  it('generates correct predictions and problems', () => {
    for (let s = 0; s < 6; s++) for (const ch of [makePrediction(e, s), makeProblem(e, s)])
      if (ch?.type === 'choice') expect(ch.options.filter(o => o.right)).toHaveLength(1)
    expect(makePrediction(e, 1)).not.toBeNull()
  })
})

describe('graph and journeys', () => {
  it('connects every concept to every other', () => {
    for (const c of CONCEPTS) { expect(neighbours(c.id).length, c.id).toBeGreaterThanOrEqual(2); expect(pathBetween('gravity', c.id).length, c.id).toBeGreaterThan(0) }
    expect(EDGES.length).toBeGreaterThan(150)
  })
  it('covers the connections named in the brief', () => {
    const has = (a: string, b: string) => neighbours(a).some(n => n.concept.id === b)
    for (const [a, b] of [['gravity', 'orbits'], ['gravity', 'black-holes'], ['gravity', 'marine'], ['neuron', 'learning'], ['brain', 'memory'], ['brain', 'habits'], ['value-creation', 'decision-making'], ['value-creation', 'revenue-costs']]) expect(has(a, b), `${a}-${b}`).toBe(true)
  })
  it('has journeys whose steps exist and whose finals are answerable', () => {
    expect(JOURNEYS.length).toBeGreaterThanOrEqual(4)
    for (const j of JOURNEYS) { for (const s of j.steps) expect(conceptOf(s.concept), s.concept).toBeDefined(); expect(j.final.questions.length).toBeGreaterThanOrEqual(4) }
  })
})
