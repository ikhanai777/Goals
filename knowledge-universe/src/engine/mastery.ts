import type { Concept } from '@/types'

export interface QuizAttempt { at: number; score: number; right: number; total: number }

/** Everything we record about one concept. Only real activity writes to this. */
export interface ConceptRecord {
  opened: number
  levels: number[]
  parts: string[]
  predictions: { right: number; total: number }
  missions: string[]
  experimentDone: boolean
  attempts: QuizAttempt[]
}

export const emptyRecord = (at = 0): ConceptRecord => ({
  opened: at, levels: [], parts: [], predictions: { right: 0, total: 0 }, missions: [], experimentDone: false, attempts: [],
})

export const MASTERY = ['Not started', 'Discovered', 'Explored', 'Understood', 'Applied', 'Mastered'] as const
export type MasteryLevel = 0 | 1 | 2 | 3 | 4 | 5

export const PASS = 0.6
export const HIGH = 0.85

export const bestScore = (r?: ConceptRecord) => (r?.attempts.length ? Math.max(...r.attempts.map(a => a.score)) : 0)

/**
 * 1 Discovered  opened the concept
 * 2 Explored    inspected at least half the 3D parts and read two explanation levels
 * 3 Understood  explored, and scored 60%+ on a challenge
 * 4 Applied     understood, and completed the experiment mission
 * 5 Mastered    applied, and scored 85%+ on two separate challenges (retrieval practice)
 */
export function masteryOf(c: Pick<Concept, 'parts'>, r?: ConceptRecord): MasteryLevel {
  if (!r || !r.opened) return 0
  const explored = r.parts.length >= Math.ceil(c.parts.length / 2) && r.levels.length >= 2
  if (!explored) return 1
  if (bestScore(r) < PASS) return 2
  if (!r.experimentDone) return 3
  if (r.attempts.filter(a => a.score >= HIGH).length < 2) return 4
  return 5
}

export function nextStep(c: Pick<Concept, 'parts'>, r?: ConceptRecord): string {
  switch (masteryOf(c, r)) {
    case 0: return 'Open it to discover it.'
    case 1: {
      const need = Math.max(0, Math.ceil(c.parts.length / 2) - (r?.parts.length ?? 0))
      const lv = Math.max(0, 2 - (r?.levels.length ?? 0))
      return [need && `inspect ${need} more part${need > 1 ? 's' : ''} in See`, lv && `read ${lv} more explanation level${lv > 1 ? 's' : ''} in Understand`]
        .filter(Boolean).join(' and ').replace(/^./, s => s.toUpperCase()) + ' to reach Explored.'
    }
    case 2: return 'Score 60% or more on the challenge to reach Understood.'
    case 3: return 'Complete the experiment mission to reach Applied.'
    case 4: return 'Score 85% or more on two challenges to reach Mastered.'
    default: return 'Mastered. Return in a few days to keep it.'
  }
}
