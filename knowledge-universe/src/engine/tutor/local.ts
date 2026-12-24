import { CONCEPTS, JOURNEYS, WORLDS, conceptOf, neighbours, pathBetween, worldOf } from '@/content'
import { experimentOf } from '@/experiments'
import { makePrediction, makeProblem, toChoice, type Challenge } from '@/engine/challenge'
import { recommend } from '@/engine/learner'
import { bestScore, masteryOf, nextStep } from '@/engine/mastery'
import { rng } from '@/engine/rng'
import { makeSearch, stem, tokens } from '@/engine/search'
import type { Concept } from '@/types'
import type { TutorContext, TutorProvider, TutorReply } from './types'

const search = makeSearch(CONCEPTS, WORLDS)
interface Line { c: Concept; text: string; words: Set<string> }
const LINES: Line[] = CONCEPTS.flatMap(c => {
  const s = [...c.levels.flatMap(l => l.match(/[^.!?]+[.!?]+(?=\s|$)/g) ?? [l]), c.example, c.open, ...c.myths.map(m => `A common mistake: “${m[0]}” In fact: ${m[1]}`), ...c.parts.map(p => `${p[0]}: ${p[1]}`)]
  return s.map(t => ({ c, text: t.trim(), words: new Set(tokens(t).map(stem)) }))
})
const DF = new Map<string, number>(); for (const l of LINES) for (const w of l.words) DF.set(w, (DF.get(w) ?? 0) + 1)
// A word the library never uses counts as the rarest of all, so off-topic questions find no match.
const idf = (w: string) => Math.log(1 + LINES.length / (DF.get(w) ?? 0.5))

/** Point towards the answer without stating it. */
export function hintFor(ch: Challenge, c?: Concept): string {
  if (ch.type === 'order') return `It begins with “${ch.correct[0]}”. Ask of each remaining step: what must already have happened?`
  if (ch.type === 'identify') return `Turn the scene and inspect the markers in the See tab. The name starts with “${ch.parts[ch.answer][0][0]}”.`
  const wrong = ch.options.find(o => !o.right)!
  if (ch.kind === 'Prediction') return 'Look at the relationship in the experiment. Is the changing quantity multiplied, divided or absent? Then decide the direction.'
  if (ch.kind === 'Problem') return 'Write down the relationship, put in the numbers, and check whether anything is squared or halved.'
  return `You can rule out “${wrong.text}”. ${wrong.why}${c ? ` Then think back to this: ${c.levels[0].split('. ')[0]}.` : ''}`
}
/** Best supporting sentences for a free question, drawn only from the written content. */
export function lookUp(q: string, near?: string | null) {
  const qs = [...new Set(tokens(q).map(stem))], total = qs.reduce((s, w) => s + idf(w), 0)
  if (!qs.length) return []
  const titles = new Map(search(q, 6).map((h, i) => [h.concept.id, 1.2 - i * 0.2]))
  // How much of the question the whole concept covers, so one lucky sentence does not win.
  const all = new Map<string, Set<string>>(); for (const l of LINES) { const w = all.get(l.c.id) ?? new Set<string>(); for (const x of l.words) w.add(x); all.set(l.c.id, w) }
  const whole = new Map([...all].map(([id, ws]) => [id, qs.filter(w => ws.has(w)).reduce((s, w) => s + idf(w), 0) / total]))
  return LINES.map(l => { const hit = qs.filter(w => l.words.has(w)), cover = hit.reduce((s, w) => s + idf(w), 0) / total; return { l, cover, score: cover * 3 + (whole.get(l.c.id) ?? 0) * 3 + (cover ? (titles.get(l.c.id) ?? 0) + (l.c.id === near ? 0.35 : 0) : 0) } })
    .filter(x => x.cover >= 0.34 && (whole.get(x.l.c.id) ?? 0) >= 0.6).sort((a, b) => b.score - a.score).slice(0, 3)
}
/** A long title word that only one concept has, such as “photosynthesis”, is enough to name it. */
const RARE = (w: string) => w.length > 6 && CONCEPTS.filter(c => tokens(c.title).includes(w)).length === 1
const named = (q: string) => { const n = ' ' + tokens(q).join(' ') + ' '; return CONCEPTS.filter(c => { const t = tokens(c.title); const has = (w: string) => n.includes(` ${w} `) || n.includes(` ${stem(w)}`); return t.length && (t.every(has) || t.some(w => RARE(w) && has(w))) }) }
let turn = 0

export function answerLocally(q: string, ctx: TutorContext): TutorReply {
  const s = q.toLowerCase(), found = named(q), here = ctx.concept ? conceptOf(ctx.concept) : undefined, c = found[0] ?? here
  const asks = ['Explain it simply', 'Go deeper', 'Give me a practice problem', 'How does this connect to other subjects?']
  const has = (r: RegExp) => r.test(s)
  if (has(/\b(hint|stuck|clue)\b/)) return ctx.challenge ? { text: hintFor(ctx.challenge, here), asks: ['Explain it simply'] } : { text: c ? `No question is open right now. For ${c.title}, start by asking what happens first: “${c.chain[0]}”. What would follow from that?` : 'Open a challenge and ask again. I will point you towards the answer without giving it away.', asks }
  if (has(/\b(my mistake|got.*wrong|was i wrong|why.*wrong|wrong answer)\b/)) {
    const ch = ctx.challenge
    if (ch?.type === 'choice') return { text: `Here is what each choice assumes.\n\n${ch.options.map(o => `${o.right ? '✓' : '✗'} ${o.text}: ${o.why.replace(/^Right\. /, '')}`).join('\n')}\n\nWhich of those assumptions did you make?`, asks: ['Give me a practice problem'] }
    if (ch) return { text: ch.why, asks }
    if (c) return { text: `People often trip over this in ${c.title}: “${c.myths[0][0]}” In fact: ${c.myths[0][1]}`, asks }
  }
  if (has(/\b(practi[cs]e|quiz|test me|problem|question me)\b/) && c) {
    const e = experimentOf(c.id), seed = Date.now() % 1e6 + ++turn, r = rng(seed)
    const quiz = (turn % 3 === 1 && e && makeProblem(e, seed)) || (turn % 3 === 2 && e && makePrediction(e, seed)) || toChoice(c.quiz[Math.floor(r() * c.quiz.length)], `t${seed}`, r)
    return { text: `Try this one on ${c.title}. Decide before you tap.`, quiz, asks: ['Give me another practice problem', 'Explain it simply'] }
  }
  if (has(/\b(what.*next|learning path|recommend|where.*start|study plan|what should i)\b/)) {
    const list = recommend(CONCEPTS, ctx.records, JOURNEYS, ctx.started, 4), t = tokens(q), j = JOURNEYS.find(j => tokens(j.title).some(w => w.length > 4 && t.includes(w)))
    if (j) return { text: `“${j.title}” is a ready path. Take these in order:\n\n${j.steps.map((x, i) => `${i + 1}. ${conceptOf(x.concept)!.title}: ${x.why}`).join('\n')}`, concepts: j.steps.map(x => x.concept) }
    return { text: `Based on what you have done so far:\n\n${list.map(x => `• ${x.concept.title}: ${x.why}`).join('\n')}`, concepts: list.map(x => x.concept.id) }
  }
  if (has(/\b(how am i|my progress|mastery|how.*doing)\b/) && c) { const r = ctx.records[c.id]; return { text: r ? `${c.title}: ${nextStep(c, r)}${r.attempts.length ? ` Best challenge so far: ${Math.round(bestScore(r) * 100)}%.` : ''}` : `You have not opened ${c.title} yet.`, concepts: [c.id] } }
  if (has(/\b(connect|related|relate|relation|link|between|cross|other (subjects|fields))\b/) && c) {
    const other = found.length > 1 ? found[1] : found[0] && here && found[0] !== here ? here : undefined
    if (other) { const p = pathBetween(c.id, other.id); return { text: `From ${c.title} to ${other.title}:\n\n${p.map((x, i) => (i ? `→ ${x.concept.title}: ${x.why}` : x.concept.title)).join('\n')}`, concepts: p.map(x => x.concept.id) } }
    const n = neighbours(c.id).sort((a, b) => +(a.concept.world === c.world) - +(b.concept.world === c.world)).slice(0, 5)
    return { text: `${c.title} reaches into other fields:\n\n${n.map(x => `• ${x.concept.title} (${worldOf(x.concept.world)!.name}): ${x.why}`).join('\n')}`, concepts: n.map(x => x.concept.id) }
  }
  if (c && has(/\b(simpl|beginner|easy|easier|basics?|eli5|child)/)) return { text: `${c.levels[0]}\n\nFor example: ${c.example}`, asks: ['Go deeper', 'Give me a practice problem'], concepts: found.length ? [c.id] : undefined }
  if (c && has(/\b(deeper|advanced|more detail|expert|technical)\b/)) return { text: `${c.levels[2]}\n\nStill open or simplified here: ${c.open}`, asks: ['Give me a practice problem', 'How does this connect to other subjects?'] }
  if (c && has(/\b(example|real[- ]world|real life|used? for|applications?)\b/)) return { text: `${c.example}\n\nIt is also used for:\n${c.apply.map(a => `• ${a}`).join('\n')}`, asks: ['Explain it simply', 'Give me a practice problem'] }
  if (c && has(/\b(myth|misconception|misunderst|mistakes?)\b/)) return { text: c.myths.map(m => `“${m[0]}”\n${m[1]}`).join('\n\n'), asks }
  if (found.length && tokens(q).length <= tokens(found[0].title).length + 1) return { text: `${found[0].hook}\n\n${found[0].levels[masteryOf(found[0], ctx.records[found[0].id]) >= 3 ? 1 : 0]}`, concepts: [found[0].id], asks }
  const hits = lookUp(q, ctx.concept)
  if (hits.length) { const main = hits.filter(h => h.l.c.id === hits[0].l.c.id); return { text: `From ${hits[0].l.c.title}:\n\n${[...new Set(main.map(h => h.l.text))].join(' ')}\n\nCan you say in your own words why that is so?`, concepts: [...new Set(hits.map(h => h.l.c.id))], asks } }
  if (c && has(/\b(this|it|explain|why|how|what)\b/) && tokens(q).length <= 1) return { text: `${c.levels[1]}\n\nWhich step is unclear: ${c.chain.slice(0, 3).map(x => `“${x}”`).join(', ')}?`, asks }
  return { text: 'I could not find that in the library. I work offline by searching the written content, so I will not guess. Try naming a topic such as “gravity” or “memory”, or ask for a hint, an example or a practice problem.', asks: c ? asks : ['Where should I start?'] }
}
export const localTutor: TutorProvider = {
  id: 'local', label: 'Built-in guide', note: 'Rule-based and offline. It searches this app’s own content and is not an AI model.',
  ask: async (q, ctx) => answerLocally(q, ctx),
}
