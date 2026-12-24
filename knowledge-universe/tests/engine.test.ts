import { beforeEach, describe, expect, it } from 'vitest'
import { CONCEPTS, JOURNEYS, WORLDS, conceptOf } from '@/content'
import { buildChallenge, grade } from '@/engine/challenge'
import { sig } from '@/engine/experiment'
import { recommend, streak, weakAreas } from '@/engine/learner'
import { emptyRecord, masteryOf } from '@/engine/mastery'
import { makeSearch } from '@/engine/search'
import { answerLocally, hintFor } from '@/engine/tutor/local'
import { experimentOf } from '@/experiments'
import { LABS } from '@/labs/meta'
import { connectRepository, useProgress } from '@/store/progress'
import { LocalRepository, parseProfile } from '@/store/repository'
import { GRAPH, worldPosition } from '@/universe/layout'

const c = conceptOf('gravity')!, find = makeSearch(CONCEPTS, WORLDS), ctx = { concept: 'gravity', challenge: null, records: {}, started: [] }
describe('mastery', () => {
  it('rises only through real activity', () => {
    const r = emptyRecord(1); expect(masteryOf(c)).toBe(0); expect(masteryOf(c, r)).toBe(1)
    r.parts = c.parts.map(p => p[0]); r.levels = [0, 1]; expect(masteryOf(c, r)).toBe(2)
    r.attempts = [{ at: 1, score: 0.7, right: 4, total: 6 }]; expect(masteryOf(c, r)).toBe(3)
    r.experimentDone = true; expect(masteryOf(c, r)).toBe(4)
    r.attempts.push({ at: 2, score: 1, right: 6, total: 6 }); expect(masteryOf(c, r)).toBe(4)
    r.attempts.push({ at: 3, score: 1, right: 6, total: 6 }); expect(masteryOf(c, r)).toBe(5)
  })
  it('does not reward opening pages alone', () => expect(masteryOf(c, { ...emptyRecord(1), missions: ['x'], experimentDone: true })).toBe(1))
})
describe('challenges', () => {
  it('builds a varied, answerable set for every concept', () => {
    for (const k of CONCEPTS) for (const round of [0, 1]) {
      const xs = buildChallenge(k, experimentOf(k.id), round); expect(xs.length, k.id).toBeGreaterThanOrEqual(4)
      for (const x of xs) if (x.type === 'choice') { expect(x.options.filter(o => o.right), `${k.id} ${x.id}`).toHaveLength(1); expect(x.options.every(o => o.why.length > 3), x.id).toBe(true); expect(grade(x, x.options.findIndex(o => o.right))).toBe(true); expect(grade(x, x.options.findIndex(o => !o.right))).toBe(false) }
    }
  })
})
describe('search', () => {
  it.each([['gravty', 'gravity'], ['lever', 'machine-elements'], ['piston', 'thermodynamics'], ['photosynthesis', 'plants'], ['encryption', 'cybersecurity'], ['habit', 'habits']])('%s finds %s', (q, id) => expect(find(q, 5).map(h => h.concept.id)).toContain(id))
  it('returns nothing for nonsense', () => expect(find('zzqqxx', 5)).toHaveLength(0))
})
describe('learner', () => {
  it('counts a streak across days and forgives today', () => { const t = new Date(2026, 4, 10); expect(streak(['2026-05-07', '2026-05-08', '2026-05-09'], t)).toBe(3); expect(streak(['2026-05-07'], t)).toBe(0) })
  it('finds weak areas and always has a next step', () => { const recs = { gravity: { ...emptyRecord(1), attempts: [{ at: 1, score: 0.3, right: 2, total: 6 }] } }; expect(weakAreas(CONCEPTS, recs)[0].concept.id).toBe('gravity'); expect(recommend(CONCEPTS, recs, JOURNEYS, [], 4)).toHaveLength(4); expect(recommend(CONCEPTS, {}, JOURNEYS, [], 3)).toHaveLength(3) })
})
describe('storage', () => {
  beforeEach(() => localStorage.clear())
  it('saves progress and restores it', async () => {
    await connectRepository(new LocalRepository()); useProgress.getState().open('gravity'); useProgress.getState().mission('gravity', 'circle', false); await Promise.resolve()
    await connectRepository(new LocalRepository()); expect(useProgress.getState().records.gravity.missions).toEqual(['circle']); expect(useProgress.getState().records.gravity.experimentDone).toBe(false)
  })
  it('survives damaged data and blocked storage', async () => {
    expect(parseProfile('{broken')).toBeNull(); expect(parseProfile('{"version":1}')).not.toBeUndefined()
    const real = Storage.prototype.setItem; Storage.prototype.setItem = () => { throw new Error('denied') }
    const r = new LocalRepository(); await connectRepository(r); useProgress.getState().open('heart'); await Promise.resolve(); expect(r.unavailable).toBe(true); expect(useProgress.getState().records.heart).toBeTruthy(); Storage.prototype.setItem = real
  })
})
describe('built-in tutor', () => {
  it('uses the concept in view and never leaks an answer in a hint', () => {
    expect(answerLocally('Explain it simply', ctx).text).toContain(c.levels[0].slice(0, 30)); expect(answerLocally('Give me a practice problem', ctx).quiz).toBeTruthy()
    for (const x of buildChallenge(c, experimentOf('gravity'), 0)) if (x.type === 'choice') expect(hintFor(x, c)).not.toContain(x.options.find(o => o.right)!.text)
  })
  it('finds other topics by name and admits what it does not know', () => { expect(answerLocally('What is photosynthesis?', ctx).concepts).toContain('plants'); expect(answerLocally('Who won the 1950 world cup?', { ...ctx, concept: null }).text).toMatch(/not|don’t|no /i) })
})
describe('built-in tutor on free questions', () => {
  it.each([['Why is the sky dark at night compared to a football stadium?'], ['Best pizza in Naples?'], ['Who is the president of France?']])('does not guess: %s', q => expect(answerLocally(q, { ...ctx, concept: null }).text).toMatch(/could not find/))
  it.each([['Why do heavy and light objects fall at the same rate?', /gravity|forces/], ['What happens to supply when price rises?', /microeconomics|supply|economics/], ['How do neurons send signals?', /neuro|brain|memory|learning/]])('answers: %s', (q, id) => expect((answerLocally(q, { ...ctx, concept: null }).concepts ?? []).join(' ')).toMatch(id))
})
describe('structure', () => {
  it('has twelve labs with three explained missions, one per lab concept', () => { expect(LABS).toHaveLength(12); expect(new Set(CONCEPTS.filter(x => x.lab).map(x => x.lab))).toEqual(new Set(LABS.map(l => l.id))); for (const l of LABS) { expect(conceptOf(l.concept)!.lab).toBe(l.id); expect(l.missions).toHaveLength(3); expect(l.missions.every(m => m.why)).toBe(true) } })
  it('places worlds and graph nodes apart', () => {
    for (const tall of [true, false]) for (let i = 0; i < 8; i++) for (let j = 0; j < i; j++) expect(Math.hypot(...worldPosition(i, tall).map((v, k) => v - worldPosition(j, tall)[k]))).toBeGreaterThan(3)
    expect(Object.keys(GRAPH)).toHaveLength(72); expect(Object.values(GRAPH).flat().every(Number.isFinite)).toBe(true)
  })
  it('rounds to significant digits', () => { expect(sig(232.657)).toBe('233'); expect(sig(0.0123456, 2)).toBe('0.012'); expect(sig(-1234.5)).toBe('−1,230') })
})
