import { conceptOf } from '@/content'
import { experimentOf } from '@/experiments'
import { masteryOf, MASTERY } from '@/engine/mastery'
import { answerLocally } from './local'
import type { TutorProvider } from './types'

/** Talks to our own server, which holds the API key. Nothing secret ever reaches the browser. */
export const remoteTutor = (base: string): TutorProvider => ({
  id: 'remote', label: 'Claude tutor', note: 'Answers come from an AI model through your server. It can make mistakes, so check anything important.',
  async ask(question, ctx, history, onText) {
    const c = ctx.concept ? conceptOf(ctx.concept) : undefined, e = c && experimentOf(c.id), ch = ctx.challenge
    const context = {
      concept: c && { title: c.title, goal: c.goal, levels: c.levels, myths: c.myths, open: c.open, mastery: MASTERY[masteryOf(c, ctx.records[c.id])] },
      experiment: e && { title: e.title, equation: e.equation, assumes: e.assumes },
      challenge: ch && { question: ch.q, options: ch.type === 'choice' ? ch.options.map(o => o.text) : undefined },
    }
    try {
      const r = await fetch(`${base}/tutor`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ question, context, history: history.slice(-10) }) })
      if (!r.ok || !r.body) throw new Error((await r.json().catch(() => null))?.error ?? `The tutor server answered with status ${r.status}.`)
      const rd = r.body.getReader(), dec = new TextDecoder(); let text = ''
      for (;;) { const { done, value } = await rd.read(); if (done) break; text += dec.decode(value, { stream: true }); onText?.(text) }
      if (!text.trim()) throw new Error('The tutor sent an empty answer.')
      return { text }
    } catch (err) {
      const local = answerLocally(question, ctx)
      return { ...local, text: `The AI tutor could not be reached (${(err as Error).message}) Here is the built-in guide instead.\n\n${local.text}` }
    }
  },
})
/** The server adds this tag to the page only when a tutor is configured, so static hosting never probes for one. */
export function configuredTutor(): string | null {
  return document.querySelector<HTMLMetaElement>('meta[name="ku-tutor"]')?.content || import.meta.env.VITE_TUTOR_URL || null
}
