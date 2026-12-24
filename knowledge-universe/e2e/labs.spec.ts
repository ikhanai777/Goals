import type { Page } from '@playwright/test'
import { LABS } from '../src/labs/meta'
import { REGIONS, TASKS } from '../src/sim/brain'
import { EXPORT_PATH, ORGANELLES } from '../src/sim/cell'
import { SCENARIOS } from '../src/sim/decisions'
import { expect, press, slide, start, test } from './kit'

/** Plays each laboratory through its real controls until all three missions are recorded. */
const play: Record<string, (p: Page, done: (n: number) => Promise<void>) => Promise<void>> = {
  async gravity(p, done) {
    await slide(p, 'Mass of the star', 1); await slide(p, 'Starting distance', 2); await slide(p, 'Sideways speed', 21); await press(p, /^Launch/); await done(1)
    await slide(p, 'Starting distance', 0.3); await slide(p, 'Sideways speed', 54); await press(p, /^Launch/); await done(2)
    await slide(p, 'Sideways speed', 110); await press(p, /^Launch/); await done(3)
  },
  async cell(p, done) {
    for (const n of await p.locator('section[aria-label="Controls"] li button').all()) await n.click(); await done(1)
    await press(p, 'Trace the route'); for (const o of EXPORT_PATH) await press(p, new RegExp(ORGANELLES.find(x => x.id === o)!.name))
    await done(2); await press(p, 'Damage test'); await slide(p, /Mitochond/, 0); await done(3)
  },
  async gears(p, done) {
    await slide(p, 'Input gear', 12); await slide(p, 'Output gear', 48); await done(1)
    await press(p, 'With idler'); await slide(p, 'Output gear', 40); await done(2)
    await press(p, 'Compound'); await slide(p, 'Gear 1 (input)', 10); await slide(p, 'Gear 2', 40); await slide(p, /^Gear 3/, 10); await slide(p, /^Gear 4/, 40); await done(3)
  },
  async ['neural-net'](p, done) {
    await slide(p, 'Weight of x', 2); await slide(p, 'Weight of y', 1.4); await slide(p, 'Bias', 0);
    await done(1)
    await press(p, 'Training'); await press(p, 'Crossed'); await slide(p, 'Hidden neurons', 8); await slide(p, 'Learning rate', 1); await press(p, 'Train'); await done(2)
    await press(p, 'Pause training'); await press(p, 'Inference'); for (const x of [-0.5, 0, 0.5]) { await slide(p, 'Probe x', x); await press(p, 'Ask the network') } await done(3)
  },
  async business(p, done) {
    await slide(p, 'Price', 34); await slide(p, 'Units to make', 350); await slide(p, 'Advertising', 2000); for (let i = 0; i < 4; i++) await press(p, 'Run three months'); await done(3)
  },
  async fluids(p, done) {
    await slide(p, 'Flow speed', 0.03); await slide(p, /^Viscosity/, 1); await slide(p, 'Size of the body', 6); await done(1)
    await slide(p, 'Flow speed', 0.1); await slide(p, /^Viscosity/, 0); await slide(p, 'Size of the body', 10); await done(2)
    await slide(p, /^Viscosity/, 0.18); await press(p, 'Streamlined'); await done(3)
  },
  async circuits(p, done) {
    await p.locator('[data-slot="1-2"]').click(); await done(1)
    await press(p, 'Empty board'); await press(p, 'Battery'); await p.locator('[data-slot="0-5"]').click()
    await press(p, 'Wire'); await p.locator('[data-slot="5-6"]').click(); await p.locator('[data-slot="6-7"]').click(); await p.locator('[data-slot="7-8"]').click()
    await press(p, 'Resistor'); await p.locator('[data-slot="0-1"]').click(); await press(p, 'LED'); await p.locator('[data-slot="1-2"]').click(); await p.locator('[data-slot="2-3"]').click()
    await press(p, 'Switch'); await p.locator('[data-slot="3-8"]').click()
    for (const n of ['1-2', '2-3', '0-5']) if (!(await p.getByText('2 LEDs are lit').count())) { await p.locator(`[data-slot="${n}"]`).click(); const t = p.getByRole('button', { name: 'Turn around' }); if (await t.count()) await t.click(); await p.locator('[data-slot="3-8"]').click(); const c = p.getByRole('button', { name: 'Close the switch' }); if (await c.count()) await c.click() }
    await done(2); await p.locator('[data-slot="3-8"]').click(); await press(p, /(Open|Close) the switch/); await done(3)
  },
  async brain(p, done) {
    for (const r of REGIONS) await press(p, new RegExp(r.name)); await done(1)
    await press(p, 'Tasks'); for (const t of TASKS.slice(0, 3)) { await press(p, new RegExp(t.name)); await expect(p.getByRole('button', { name: new RegExp(`watched.*${t.name}|✓.*${t.name}`) })).toBeVisible({ timeout: 25_000 }) } await done(2)
    await press(p, 'Memory'); await slide(p, 'Attention while learning', 100); await slide(p, 'Sleep each night', 8); await slide(p, 'Spaced study sessions', 3); await p.getByRole('switch', { name: /Test yourself/ }).click(); await done(3)
  },
  async evolution(p, done) {
    const run = async (n: number) => { for (let i = 0; i < n; i++) { const b = p.getByRole('button', { name: 'One generation' }); if (!(await b.count())) return; await b.click() } }
    await slide(p, 'Where the ground is heading', 1); await slide(p, 'Speed of the change', 0.02); await slide(p, 'Strength of selection', 0.8); await run(45); await done(2)
    await slide(p, 'Speed of the change', 0.3); await press(p, 'New population'); await run(40); await done(3)
  },
  async structures(p, done) {
    await press(p, 'Timber'); await slide(p, 'Thickness of members', 200); await slide(p, 'Span', 24); await slide(p, 'Load on the bridge', 400); await done(2)
    await p.locator('[data-member]').first().press('Enter'); await done(3)
  },
  async probability(p, done) {
    for (let k = 0; k < 12 && !(await p.getByTestId('missions').getByText('1 of 3').count()); k++) { await press(p, 'Clear'); await press(p, /^10$/); await p.waitForTimeout(1500) } await done(1)
    for (const g of ['Falling balls', 'Dice', 'Coins']) { await press(p, g); await press(p, '10,000'); await p.waitForTimeout(300) } await done(3)
  },
  async decisions(p, done) {
    for (const [i, s] of SCENARIOS.entries()) { await press(p, new RegExp(`^Scenario ${i + 1}`)); await press(p, new RegExp('^' + s.options[0].name)); await press(p, s.bias.name); if (!i) for (const o of s.options) await press(p, `Run: ${o.name}`) } await done(3)
  },
}
for (const lab of LABS) test(`${lab.name}: all three missions`, async ({ page }) => {
  await start(page, `/concept/${lab.concept}/experiment`); const m = page.getByTestId('missions'); await expect(m).toContainText('0 of 3')
  await play[lab.id](page, async n => { await expect(m.getByText(/\d of 3/)).toHaveText(new RegExp(`[${n}-3] of 3`), { timeout: 45_000 }) })
  await expect(m).toContainText('3 of 3'); await page.reload(); await expect(m).toContainText('3 of 3')
  await press(page, 'Reset the laboratory'); await expect(page.getByRole('link', { name: 'Test what you learned' })).toBeVisible()
})
