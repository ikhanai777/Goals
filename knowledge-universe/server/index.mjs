import Anthropic from '@anthropic-ai/sdk'
import { fileURLToPath } from 'node:url'
import { buildApp } from './app.mjs'

const env = process.env, on = !!(env.ANTHROPIC_API_KEY || env.ANTHROPIC_AUTH_TOKEN || env.ANTHROPIC_PROFILE || env.KU_TUTOR === 'on')
const app = buildApp({ client: on ? new Anthropic() : null, model: env.KU_TUTOR_MODEL || 'claude-opus-5-6', dist: fileURLToPath(new URL('../dist', import.meta.url)), logger: { level: env.LOG_LEVEL || 'warn' } })
const port = Number(env.PORT) || 8787, host = env.HOST || '127.0.0.1'
await app.listen({ port, host })
console.log(`Knowledge Universe: http://localhost:${port}\nTutor: ${on ? 'AI tutor connected' : 'built-in guide (no credentials found, see README)'}`)
