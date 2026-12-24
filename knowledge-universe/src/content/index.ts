import type { Concept, WorldId } from '@/types'
import { science } from './science'
import { engineering } from './engineering'
import { business } from './business'
import { mind } from './mind'
import { technology } from './technology'
import { nature } from './nature'
import { history } from './history'
import { mathematics } from './mathematics'

export { WORLDS, worldOf } from './worlds'
export { SOURCES } from './sources'
export { JOURNEYS } from './journeys'

export const CONCEPTS: Concept[] = [...science, ...engineering, ...business, ...mind, ...technology, ...nature, ...history, ...mathematics]
const byId = new Map(CONCEPTS.map(c => [c.id, c]))
export const conceptOf = (id: string) => byId.get(id)
export const conceptsIn = (w: WorldId) => CONCEPTS.filter(c => c.world === w)

export interface Edge { a: string; b: string; why: string }
/** Undirected edges of the knowledge graph, taken from every concept's links. */
export const EDGES: Edge[] = (() => {
  const seen = new Map<string, Edge>()
  for (const c of CONCEPTS) for (const [to, why] of c.links) {
    const k = [c.id, to].sort().join('|')
    if (!seen.has(k)) seen.set(k, { a: c.id, b: to, why })
  }
  return [...seen.values()]
})()
/** All neighbours, including concepts that link here without being linked back. */
export function neighbours(id: string): { concept: Concept; why: string }[] {
  const out = new Map<string, string>()
  for (const [to, why] of byId.get(id)?.links ?? []) out.set(to, why)
  for (const e of EDGES) {
    if (e.b === id && !out.has(e.a)) out.set(e.a, `it links here: ${e.why}`)
    if (e.a === id && !out.has(e.b)) out.set(e.b, `it links here: ${e.why}`)
  }
  return [...out].map(([k, why]) => ({ concept: byId.get(k)!, why })).filter(x => x.concept)
}
/** Shortest chain of related ideas between two concepts. */
export function pathBetween(a: string, b: string): { concept: Concept; why: string }[] {
  const prev = new Map<string, { from: string; why: string }>([[a, { from: '', why: '' }]])
  const q = [a]
  while (q.length) {
    const x = q.shift()!
    if (x === b) break
    for (const n of neighbours(x)) if (!prev.has(n.concept.id)) { prev.set(n.concept.id, { from: x, why: n.why }); q.push(n.concept.id) }
  }
  if (!prev.has(b)) return []
  const out = []
  for (let k = b; k; k = prev.get(k)!.from) out.unshift({ concept: byId.get(k)!, why: prev.get(k)!.why })
  return out
}
