import type { Concept, Journey, LabId, World } from '@/types'
import { bestScore, masteryOf, PASS, type ConceptRecord } from './mastery'

export type Records = Record<string, ConceptRecord>

export const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

/** Consecutive learning days ending today, or yesterday if today has no activity yet. */
export function streak(days: string[], today = new Date()): number {
  const set = new Set(days)
  const d = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 12)
  if (!set.has(dayKey(d))) d.setDate(d.getDate() - 1)
  let n = 0
  while (set.has(dayKey(d))) { n++; d.setDate(d.getDate() - 1) }
  return n
}

export function weakAreas(concepts: Concept[], recs: Records) {
  return concepts
    .filter(c => recs[c.id]?.attempts.length)
    .map(c => ({ concept: c, score: recs[c.id].attempts.at(-1)!.score }))
    .filter(x => x.score < 0.8)
    .sort((a, b) => a.score - b.score)
}

/** Rule-based recommendations; every suggestion carries the reason it was chosen. */
export function recommend(concepts: Concept[], recs: Records, journeys: Journey[], started: string[], n = 4) {
  const byId = new Map(concepts.map(c => [c.id, c]))
  const out = new Map<string, { concept: Concept; why: string; score: number }>()
  const add = (id: string, why: string, score: number) => {
    const concept = byId.get(id)
    if (!concept || masteryOf(concept, recs[id]) === 5) return
    const cur = out.get(id)
    if (!cur || score > cur.score) out.set(id, { concept, why, score })
  }
  for (const w of weakAreas(concepts, recs)) if (w.score < PASS) add(w.concept.id, `Your last score was ${Math.round(w.score * 100)}%. Another look will pay off.`, 90 - w.score * 10)
  for (const j of journeys.filter(j => started.includes(j.id))) {
    const next = j.steps.find(s => bestScore(recs[s.concept]) < PASS)
    if (next) add(next.concept, `Next step in “${j.title}”.`, 85)
  }
  for (const c of concepts) {
    const m = masteryOf(c, recs[c.id])
    if (m === 4) add(c.id, 'One strong challenge away from mastery.', 70)
    else if (m === 3) add(c.id, 'You understand it. Now apply it in the experiment.', 68)
    else if (m === 2) add(c.id, 'You explored it. Test yourself next.', 60)
    else if (m === 1) add(c.id, 'You opened this and can pick it up again.', 50)
    if (m >= 3) for (const [to, why] of c.links) if (!recs[to]) add(to, `Builds on ${c.title}: ${why}`, 65)
  }
  if (out.size < n) for (const id of ['gravity', 'memory', 'evolution', 'decision-making', 'neural-networks', 'gears']) if (!recs[id]) add(id, 'A good first exploration with a full laboratory.', 10 - out.size)
  return [...out.values()].sort((a, b) => b.score - a.score).slice(0, n)
}

export interface Achievement { id: string; name: string; how: string; got: (s: LearnerState) => boolean }
export interface LearnerState { recs: Records; days: string[]; concepts: Concept[]; worlds: World[]; journeysDone: string[]; labsDone: LabId[] }
const count = (s: LearnerState, lv: number) => s.concepts.filter(c => masteryOf(c, s.recs[c.id]) >= lv).length
export const ACHIEVEMENTS: Achievement[] = [
  { id: 'first', name: 'First light', how: 'Open your first concept', got: s => count(s, 1) >= 1 },
  { id: 'hands', name: 'Hands on', how: 'Complete an experiment mission', got: s => Object.values(s.recs).some(r => r.experimentDone) },
  { id: 'understood', name: 'It clicked', how: 'Reach Understood in a concept', got: s => count(s, 3) >= 1 },
  { id: 'worlds', name: 'Grand tour', how: 'Open a concept in all eight worlds', got: s => s.worlds.every(w => s.concepts.some(c => c.world === w.id && s.recs[c.id]?.opened)) },
  { id: 'oracle', name: 'Good forecaster', how: 'Get 10 experiment predictions right', got: s => Object.values(s.recs).reduce((n, r) => n + r.predictions.right, 0) >= 10 },
  { id: 'labs', name: 'Lab veteran', how: 'Complete six signature laboratories', got: s => s.labsDone.length >= 6 },
  { id: 'streak', name: 'Regular orbit', how: 'Learn on three days in a row', got: s => streak(s.days) >= 3 },
  { id: 'journey', name: 'Pathfinder', how: 'Finish a guided journey', got: s => s.journeysDone.length >= 1 },
  { id: 'master', name: 'Mastery', how: 'Master one concept', got: s => count(s, 5) >= 1 },
  { id: 'polymath', name: 'Polymath', how: 'Reach Understood in five worlds', got: s => new Set(s.concepts.filter(c => masteryOf(c, s.recs[c.id]) >= 3).map(c => c.world)).size >= 5 },
]
