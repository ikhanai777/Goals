import { CONCEPTS, JOURNEYS, WORLDS, conceptOf } from '../src/content'
import { expect, press, profile, slide, start, test } from './kit'

test('first visit: opening, tour, first question', async ({ page }) => {
  await page.goto('/'); await press(page, 'Skip the opening'); const tour = page.getByRole('dialog', { name: 'Tour' }); await expect(tour).toBeVisible()
  await tour.getByRole('button', { name: 'Next' }).click(); await page.getByRole('navigation', { name: 'Worlds' }).getByText('Nature').click()
  await expect(page).toHaveURL(/world\/nature/); await expect(page.getByRole('heading', { level: 1, name: 'Nature' })).toBeVisible()
  await page.getByRole('button', { name: /put a planet into orbit/ }).click(); await expect(page).toHaveURL(/gravity\/experiment/)
  await page.goto('/'); await expect(page.getByRole('heading', { name: 'Where do you want to go?' })).toBeVisible(); await expect(tour).toHaveCount(0)
})
test('every world lists its concepts and links onward', async ({ page }) => {
  await start(page, '/world/science')
  for (const w of WORLDS) { await page.goto(`/#/world/${w.id}`); await expect(page.getByRole('heading', { level: 1, name: w.name })).toBeVisible(); for (const c of CONCEPTS.filter(c => c.world === w.id)) await expect(page.getByRole('region', { name: w.name }).getByRole('button').filter({ has: page.getByText(c.title, { exact: true }) })).toBeAttached() }
  await page.getByRole('region').getByRole('button').first().click(); await expect(page).toHaveURL(/concept\//)
})
test('explore, read, answer and reach Understood, then keep it after a refresh', async ({ page }) => {
  test.slow(); await start(page, '/concept/heart'); const c = conceptOf('heart')!
  for (const p of c.parts) await press(page, new RegExp(p[0]))
  await page.getByRole('link', { name: 'Understand', exact: true }).click(); await page.waitForTimeout(13_500); await page.getByRole('button', { name: /Intermediate/ }).click(); await expect.poll(async () => (await profile(page)).records.heart.levels.length, { timeout: 25_000 }).toBe(2)
  await page.getByRole('link', { name: 'Challenge', exact: true }).click()
  const right = new Set(c.quiz.map(q => q.o[0][0]))
  for (let i = 0; i < 8; i++) {
    const g = page.getByRole('group', { name: /.+/ }).and(page.locator('[aria-labelledby="question"]')); if (!(await g.count())) break
    let hit = false; for (const b of await g.getByRole('button').all()) if (right.has((await b.innerText()).trim())) { await b.click(); hit = true; break }
    const check = page.getByRole('button', { name: 'Check answer' }); if (!hit && await check.isDisabled()) await g.getByRole('button').first().click()
    await check.click(); await expect(page.getByText(/^(Correct|Not quite)/).first()).toBeVisible(); await page.getByRole('button', { name: /^(Next|See)/ }).click()
  }
  await expect(page.getByText(/^\d of \d$/).first()).toBeVisible(); const before = await profile(page); expect(before.records.heart.attempts).toHaveLength(1)
  await page.reload(); expect((await profile(page)).records.heart).toEqual(before.records.heart)
  await page.goto('/#/dashboard'); await expect(page.getByRole('heading', { name: 'Recommended next' })).toBeVisible()
})
test('experiment: slider, comparison and reset', async ({ page }) => {
  await start(page, '/concept/heart/experiment'); const s = page.getByRole('slider').first(), was = await s.inputValue()
  await press(page, /Save|Compare|Keep/); await s.press('End'); expect(await s.inputValue()).not.toBe(was); await press(page, /Reset the experiment/); await expect(page.getByRole('slider').first()).toHaveValue(was)
})
test('search forgives typing errors and opens with the keyboard', async ({ page }) => {
  await start(page, '/labs'); await expect(page.getByRole('heading', { name: 'Laboratories' })).toBeVisible(); await page.keyboard.press('/'); await page.keyboard.type('photosyntesis'); await expect(page.getByRole('option').first()).toContainText('photosynthesis'); await page.keyboard.press('Enter'); await expect(page).toHaveURL(/concept\/plants/)
})
test('graph: choose an idea, follow a connection, open it', async ({ page }) => {
  await start(page, '/graph'); await page.getByRole('combobox').selectOption('probability'); await expect(page).toHaveURL(/at=probability/)
  await page.getByRole('button', { name: /Statistics and sampling/ }).last().click(); await expect(page).toHaveURL(/at=statistics/); await page.getByRole('link', { name: 'Open this concept' }).click(); await expect(page.getByRole('heading', { level: 1, name: 'Statistics and sampling' })).toBeVisible()
})
test('journeys start and list their steps', async ({ page }) => {
  await start(page, '/journeys'); for (const j of JOURNEYS) await expect(page.getByText(j.title).first()).toBeVisible()
  await page.goto('/#/journeys/thinker'); await page.getByRole('link', { name: 'Begin the journey' }).click(); await expect.poll(async () => Object.keys((await profile(page)).journeys ?? {})).toContain('thinker')
})
test('tutor: honest label, answers, practice', async ({ page }) => {
  await start(page, '/concept/gravity'); await page.getByRole('button', { name: /tutor|guide/i }).first().click(); const t = page.getByRole('dialog', { name: 'Tutor' }); await expect(t).toContainText('not an AI model')
  await t.getByRole('button', { name: 'Give me a practice problem' }).click(); await expect(t).toContainText('Decide before you tap'); await t.getByRole('textbox').fill('Who is the president of France?'); await t.getByRole('textbox').press('Enter'); await expect(t).toContainText('could not find')
})
test('settings persist, and reset asks first', async ({ page }) => {
  await page.goto('/#/concept/gravity'); await page.getByRole('button', { name: /settings/i }).first().click(); const d = page.getByRole('dialog', { name: 'Settings' }); await d.getByRole('button', { name: 'Light' }).click(); await d.getByRole('switch', { name: /Calm motion/ }).click()
  await page.reload(); await page.getByRole('button', { name: /settings/i }).first().click(); await expect(d.getByRole('button', { name: 'Light' })).toHaveAttribute('aria-pressed', 'true'); await expect(d.getByRole('switch', { name: /Calm motion/ })).toBeChecked()
  await d.getByRole('button', { name: /^Reset/ }).click(); await expect.poll(async () => !!(await profile(page)).records?.gravity).toBe(true); await d.getByRole('button', { name: /erase|yes|delete/i }).click(); await expect.poll(async () => Object.keys((await profile(page)).records).length).toBeLessThanOrEqual(1)
})
test('unknown address and unknown concept give a way back', async ({ page }) => { await start(page, '/nowhere'); await expect(page.getByRole('main').getByRole('link').first()).toBeVisible(); await page.goto('/#/concept/nope'); await expect(page.getByText(/not on the map/)).toBeVisible() })
test('visiting many scenes in turn frees graphics memory', async ({ page }) => {
  test.slow(); const lost: string[] = []; page.on('console', m => /context lost|too many active/i.test(m.text()) && lost.push(m.text())); await start(page, '/')
  for (const c of CONCEPTS.filter((_, i) => i % 3 === 0)) { await page.goto(`/#/concept/${c.id}`); await expect(page.locator('canvas').first()).toBeVisible(); await page.waitForTimeout(500) }
  await page.goto('/#/world/science'); await expect(page.locator('canvas')).toHaveCount(1); expect(lost.filter(x => /too many/i.test(x))).toEqual([])
})
test('works without WebGL', async ({ page }) => {
  await page.addInitScript(() => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, t: string, ...a: unknown[]) { return /webgl/.test(t) ? null : (g as any).call(this, t, ...a) } as never })
  await start(page, '/world/science'); await expect(page.getByRole('heading', { level: 1, name: 'Science' })).toBeVisible(); await page.goto('/#/concept/gears'); await expect(page.getByText(/3D is not available/)).toBeVisible(); await page.goto('/#/concept/heart/experiment'); await slide(page, /.+/, 60)
})
test('blocked storage still works and says so', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('denied', 'SecurityError') } }))
  await page.goto('/#/concept/heart'); await press(page, /Right atrium/); await page.goto('/#/dashboard'); await expect(page.getByText(/blocks storage/)).toBeVisible(); await expect(page.getByText('concepts opened')).toBeVisible()
})
test('graphics become light by themselves when frames stay slow', async ({ page }) => {
  await page.addInitScript(() => { const raf = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = f => raf(() => setTimeout(() => f(performance.now()), 70)) as never })
  await page.goto('/#/concept/gravity'); await page.waitForTimeout(12_000); await page.getByRole('button', { name: 'Settings' }).click()
  await expect(page.getByRole('dialog', { name: 'Settings' }).getByRole('button', { name: 'Light' })).toHaveAttribute('aria-pressed', 'true')
})
