import type { Concept, World } from '@/types'

const norm = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9 ]+/g, ' ')
const STOP = new Set('a an the of and or to in is are do does how what why when with for on it its about me my i can you explain tell work works'.split(' '))
export const tokens = (s: string) => norm(s).split(/\s+/).filter(t => t && !STOP.has(t))
export const stem = (t: string) => t.length > 4 ? t.replace(/(ier|iest|ies)$/, 'y').replace(/(ations?|ings?|ed|es|s)$/, '') : t

function within1(a: string, b: string) {
  if (Math.abs(a.length - b.length) > 1 || a.length < 4) return false
  let i = 0, j = 0, d = 0
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) { i++; j++; continue }
    if (++d > 1) return false
    if (a.length > b.length) i++
    else if (a.length < b.length) j++
    else if (a[i] === b[j + 1] && a[i + 1] === b[j]) { i += 2; j += 2 }
    else { i++; j++ }
  }
  return d + (a.length - i) + (b.length - j) <= 1
}

export interface Hit { concept: Concept; score: number }

export function makeSearch(concepts: Concept[], worlds: World[]) {
  const idx = concepts.map(c => {
    const w = worlds.find(x => x.id === c.world)!
    const f = (s: string) => tokens(s).map(stem)
    return {
      c,
      fields: [
        [f(c.title), 12], [f(c.topic), 7], [f(w.name), 2],
        [f(c.parts.map(p => p[0]).join(' ')), 5], [f(c.hook + ' ' + c.goal), 3],
        [f(c.levels.join(' ') + ' ' + c.apply.join(' ') + ' ' + c.chain.join(' ')), 1.2],
      ] as [string[], number][],
    }
  })
  return (query: string, limit = 12): Hit[] => {
    const qs = tokens(query).map(stem)
    if (!qs.length) return []
    return idx.map(({ c, fields }) => {
      let score = 0, matched = 0
      for (const q of qs) {
        let best = 0
        for (const [ws, weight] of fields) for (const w of ws) {
          const m = w === q ? 1 : w.startsWith(q) ? 0.75 : q.length > 3 && w.includes(q) ? 0.4 : within1(q, w) ? 0.45 : 0
          best = Math.max(best, m * weight)
        }
        if (best) matched++
        score += best
      }
      return { concept: c, score: (score * matched) / qs.length }
    }).filter(h => h.score > 0.6).sort((a, b) => b.score - a.score).slice(0, limit)
  }
}
