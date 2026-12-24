// @vitest-environment node
import { describe, expect, it } from 'vitest'
// @ts-expect-error plain JavaScript module
import { buildApp, toMessages } from '../server/app.mjs'

const fake = (events: unknown[], stop = 'end_turn', calls: unknown[] = []) => ({ beta: { messages: { stream(p: unknown) { calls.push(p); return { async *[Symbol.asyncIterator]() { yield* events }, finalMessage: async () => ({ stop_reason: stop }), abort() {} } } } } })
const text = (t: string) => ({ type: 'content_block_delta', delta: { type: 'text_delta', text: t } }), ask = { method: 'POST' as const, url: '/api/tutor', payload: { question: 'Why do planets orbit?' } }

describe('tutor server', () => {
  it('streams plain text and sends no key to the page', async () => {
    const calls: any[] = [], app = buildApp({ client: fake([text('They fall '), text('and miss.')], 'end_turn', calls), model: 'm' }), r = await app.inject(ask)
    expect(r.statusCode).toBe(200); expect(r.body).toBe('They fall and miss.'); expect(calls[0].messages.at(-1).content).toContain('Why do planets orbit?')
  })
  it('explains when no tutor is configured', async () => { const app = buildApp({ client: null, model: 'm' }); expect((await app.inject(ask)).statusCode).toBe(503); expect((await app.inject('/api/health')).json()).toEqual({ ok: true, tutor: false }) })
  it('handles refusals, bad input and rate limits', async () => {
    const app = buildApp({ client: fake([], 'refusal'), model: 'm', perMinute: 2 })
    expect((await app.inject(ask)).body).toMatch(/something else/)
    expect((await app.inject({ ...ask, payload: { question: ' ' } })).statusCode).toBe(400)
    expect((await app.inject(ask)).statusCode).toBe(429)
  })
  it('builds alternating messages that start and end with the learner', () => {
    const { messages } = toMessages({ question: 'And now?', history: [{ from: 'tutor', text: 'hello' }, { from: 'you', text: 'a' }, { from: 'you', text: 'b' }, { from: 'tutor', text: 'c' }] })
    expect(messages.map((m: any) => m.role)).toEqual(['user', 'assistant', 'user'])
  })
})
