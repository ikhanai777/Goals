import type { Concept, Experiment, QuizItem, Values } from '@/types'
import { defaults, fmt, showParam } from './experiment'
import { hash, rng, shuffle } from './rng'

export type Challenge =
  | { type: 'choice'; id: string; kind: string; q: string; options: { text: string; why: string; right: boolean }[]; change?: { key: string; to: number } }
  | { type: 'identify'; id: string; q: string; parts: Concept['parts']; answer: number; why: string }
  | { type: 'order'; id: string; q: string; items: string[]; correct: string[]; why: string }

const KIND = { idea: 'Reasoning', scenario: 'Scenario', problem: 'Problem', predict: 'Prediction' } as const

export function toChoice(item: QuizItem, id: string, r: () => number): Challenge {
  return {
    type: 'choice', id, kind: KIND[item.kind ?? 'idea'], q: item.q,
    options: shuffle(item.o.map(([text, why], i) => ({ text, why, right: i === 0 })), r),
  }
}

/** Ask what the real model does when one variable changes. The answer is computed, never authored. */
export function makePrediction(e: Experiment, seed: number): Challenge | null {
  const r = rng(seed)
  const pairs = shuffle(e.params.flatMap(p => e.out.map(o => [p, o] as const)), r)
  for (const [p, o] of pairs) {
    const base = defaults(e)
    const hi = p.names ? p.max : p.def + (p.max - p.def) * (0.5 + r() * 0.5)
    const to = p.names ? hi : Math.round(hi / p.step) * p.step
    if (to === p.def) continue
    const a = e.model(base)[o.key], b = e.model({ ...base, [p.key]: to })[o.key]
    if (!Number.isFinite(a) || !Number.isFinite(b)) continue
    const eps = Math.max(Math.abs(a), Math.abs(b), 1e-12) * 0.005
    const dir = Math.abs(b - a) <= eps ? 0 : b > a ? 1 : -1
    // "stays the same" questions are only interesting some of the time
    if (dir === 0 && r() < 0.5) continue
    const unit = o.unit ? ' ' + o.unit : ''
    const fact = `In the model, ${o.label.toLowerCase()} goes from ${fmt(a, o.digits)} to ${fmt(b, o.digits)}${unit}.`
    const label = ['It falls', 'It stays about the same', 'It rises']
    return {
      type: 'choice', id: `predict:${e.id}:${p.key}:${o.key}`, kind: 'Prediction', change: { key: p.key, to },
      q: `${e.title}: everything else is held fixed while “${p.label.toLowerCase()}” changes from ${showParam(e, p.key, p.def)} to ${showParam(e, p.key, to)}. What happens to ${o.label.toLowerCase()}?`,
      options: [2, 1, 0].map(k => ({
        text: label[k], right: k === dir + 1,
        why: k === dir + 1 ? fact : `${fact} Trace it through the relationship: ${e.equation}.`,
      })),
    }
  }
  return null
}

/** A worked numeric problem generated from the same model. */
export function makeProblem(e: Experiment, seed: number): Challenge | null {
  const r = rng(seed)
  for (let tries = 0; tries < 12; tries++) {
    const v: Values = Object.fromEntries(e.params.map(p => {
      if (p.names) return [p.key, p.min + Math.floor(r() * (p.max - p.min + 1))]
      const span = p.max - p.min
      const nice = Math.round((p.min + span * (0.15 + 0.7 * r())) / p.step) * p.step
      return [p.key, Math.min(p.max, Math.max(p.min, +nice.toFixed(6)))]
    }))
    const o = e.out[Math.floor(r() * e.out.length)]
    const a = e.model(v)[o.key]
    if (!Number.isFinite(a) || Math.abs(a) < 1e-9) continue
    const unit = o.unit ? ' ' + o.unit : ''
    const wrong = shuffle([a * 2, a / 2, a * 4, a * 1.5, a * 0.25], r).slice(0, 3)
    const texts = new Set([a, ...wrong].map(x => fmt(x, o.digits)))
    if (texts.size < 4) continue
    const given = e.params.map(p => `${p.label.toLowerCase()} ${showParam(e, p.key, v[p.key])}`).join(', ')
    return {
      type: 'choice', id: `problem:${e.id}`, kind: 'Problem',
      q: `Use ${e.equation}. Given ${given}: what is ${o.label.toLowerCase()}?`,
      options: shuffle([a, ...wrong].map((x, i) => ({
        text: fmt(x, o.digits) + unit, right: i === 0,
        why: i === 0 ? 'That is what the model returns for these inputs.' : `The model returns ${fmt(a, o.digits)}${unit}. This value is off by a factor of ${fmt(x / a, 2)}; check powers and halves in the formula.`,
      })), r),
    }
  }
  return null
}

export function buildChallenge(c: Concept, e: Experiment | undefined, attempt: number): Challenge[] {
  const seed = hash(c.id) + attempt * 7919
  const r = rng(seed)
  const out: Challenge[] = shuffle(c.quiz.map((q, i) => toChoice(q, `${c.id}:${i}`, r)), r)
  if (c.parts.length >= 3) {
    const k = Math.floor(r() * c.parts.length)
    out.splice(1, 0, {
      type: 'identify', id: `${c.id}:part`, parts: c.parts, answer: k,
      q: `Find this in the 3D scene: “${c.parts[k][1]}”`,
      why: `That describes ${c.parts[k][0]}, marker ${k + 1}.`,
    })
  }
  const pred = e && makePrediction(e, seed + 1)
  if (pred) out.push(pred)
  let items = shuffle(c.chain, r)
  if (items.every((x, i) => x === c.chain[i])) items = [...items.slice(1), items[0]]
  out.push({
    type: 'order', id: `${c.id}:order`, q: 'Put this chain of cause and effect in order, first cause at the top.',
    items, correct: c.chain, why: 'Each step depends on the one before it: ' + c.chain.join(' → ') + '.',
  })
  return out
}

export function grade(ch: Challenge, answer: number | string[]): boolean {
  if (ch.type === 'choice') return typeof answer === 'number' && !!ch.options[answer]?.right
  if (ch.type === 'identify') return answer === ch.answer
  return Array.isArray(answer) && answer.length === ch.correct.length && answer.every((x, i) => x === ch.correct[i])
}
