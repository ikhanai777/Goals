import { expect, start, test } from './kit'
const pages = ['/', '/world/nature', '/concept/gravity/experiment', '/concept/heart/challenge', '/graph', '/labs', '/journeys/universe', '/dashboard']
test('no page scrolls sideways and controls are large enough to touch', async ({ page }) => {
  await start(page, '/labs')
  for (const p of pages) {
    await page.goto('/#' + p); await page.waitForTimeout(1200)
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), p).toBeLessThanOrEqual(0)
    const small = await page.evaluate(() => [...document.querySelectorAll('nav a, header button, .btn')].filter(e => { const r = e.getBoundingClientRect(); return r.width && r.height && r.height < 32 }).map(e => e.textContent)); expect(small, p).toEqual([])
  }
})
test('travel by touch: world, concept, tab, back', async ({ page }) => {
  await start(page, '/world/science'); await page.getByRole('region', { name: 'Science' }).getByRole('button', { name: /^Gravity/ }).tap(); await expect(page.getByRole('heading', { level: 1, name: 'Gravity' })).toBeVisible()
  await page.getByRole('link', { name: 'Experiment', exact: true }).tap(); await page.getByRole('button', { name: /Launch/ }).tap(); await expect(page.getByText('Launch again')).toBeVisible()
  await page.getByRole('link', { name: 'Progress' }).last().tap(); await expect(page.getByRole('heading', { name: 'Your progress' })).toBeVisible()
})
