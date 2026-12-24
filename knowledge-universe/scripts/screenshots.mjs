// Regenerates docs/screenshots. Build first, then: npm run screenshots
import { spawn } from 'node:child_process'
import { existsSync, mkdirSync } from 'node:fs'
import { chromium } from '@playwright/test'

const out = new URL('../docs/screenshots/', import.meta.url).pathname, base = 'http://localhost:4175', chrome = '/opt/pw-browsers/chromium'
mkdirSync(out, { recursive: true })
const server = spawn('node', ['server/index.mjs'], { env: { ...process.env, PORT: '4175', ANTHROPIC_API_KEY: '', KU_TUTOR: '' }, stdio: 'ignore' })
const wide = { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 }, phone = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }
const SHOTS = [
  ['universe', '/', wide], ['world-science', '/world/science', wide], ['concept-heart', '/concept/heart', wide], ['experiment-climate', '/concept/climate', wide],
  ['lab-gravity', '/concept/gravity/experiment', wide], ['lab-cell', '/concept/cell/experiment', wide], ['lab-gears', '/concept/gears/experiment', wide], ['lab-fluids', '/concept/fluids/experiment', wide],
  ['lab-neural-net', '/concept/neural-networks/experiment', wide, 'Training|Train'], ['lab-structures', '/concept/structures/experiment', wide], ['graph', '/graph?at=probability', wide], ['dashboard', '/dashboard', wide],
  ['mobile-universe', '/', phone], ['mobile-lab', '/concept/gravity/experiment', phone],
]
// Sample progress so that the dashboard has something to show. Only for the pictures.
const now = Date.now(), day = i => { const d = new Date(now - i * 864e5); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` }
const rec = (parts, levels, scores, done, missions = []) => ({ opened: now, parts, levels, predictions: { right: 1, total: 2 }, missions, experimentDone: done, attempts: scores.map((s, i) => ({ at: now - (scores.length - i) * 864e5, score: s, right: Math.round(s * 6), total: 6 })) })
const profile = { version: 1, introSeen: true, tourDone: true, updated: now, journeys: { thinker: { started: now } }, days: [0, 1, 2, 4, 5, 9].map(day), records: { heart: rec(['Right atrium', 'Right ventricle', 'Left atrium'], [0, 1], [0.5, 0.83, 1, 1], true), gravity: rec(['a', 'b', 'c'], [0, 1, 2], [0.67, 0.83], true, ['circle', 'fast', 'escape']), memory: rec(['a', 'b', 'c'], [0, 1], [0.33], false), pricing: rec(['a'], [0], [], false), evolution: rec(['a', 'b', 'c'], [0, 1], [0.67], false) } }
try {
  for (let i = 0; i < 50; i++) { if (await fetch(base + '/api/health').then(r => r.ok, () => false)) break; await new Promise(r => setTimeout(r, 100)) }
  const b = await chromium.launch(existsSync(chrome) ? { executablePath: chrome } : {}), queue = [...SHOTS]
  await Promise.all([1, 2, 3].map(async () => { while (queue.length) {
    const [name, hash, view, clicks] = queue.shift(), c = await b.newContext(view), p = await c.newPage()
    await p.addInitScript(([d, full]) => { localStorage.setItem('knowledge-universe/quality', 'high'); localStorage.setItem('knowledge-universe/profile', JSON.stringify(full ? d : { ...d, records: {}, days: [], journeys: {} })) }, [profile, name === 'dashboard'])
    await p.goto(`${base}/#${hash}`); for (const x of clicks?.split('|') ?? []) await p.getByRole('button', { name: x, exact: true }).click()
    await p.waitForTimeout(7000); await p.screenshot({ path: `${out}${name}.jpg`, type: 'jpeg', quality: 82, timeout: 60000 }); console.log(name); await c.close()
  } }))
  await b.close()
} finally { server.kill() }
