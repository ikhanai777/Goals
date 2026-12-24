import { expect, test as base, type Page } from '@playwright/test'
/** Every test fails on any console error or uncaught exception. */
export const test = base.extend<{ page: Page }>({
  page: async ({ page }, use) => {
    const errors: string[] = []
    page.on('console', m => m.type() === 'error' && errors.push(m.text())); page.on('pageerror', e => errors.push(e.message))
    await use(page); expect(errors, 'console errors').toEqual([])
  },
})
export { expect }
/** Light graphics and no opening, so tests spend their time on behaviour. */
export const start = async (page: Page, hash: string) => {
  await page.addInitScript(() => { localStorage.setItem('knowledge-universe/quality', 'low'); localStorage.setItem('knowledge-universe/calm', '1') })
  await page.goto('/#' + hash)
}
export const slide = async (page: Page, name: string | RegExp, v: number) => { const s = page.getByRole('slider', { name }).first(); await s.press('ArrowRight'); await s.fill(String(v)) }
export const press = (page: Page, name: string | RegExp) => page.getByRole('button', typeof name === 'string' ? { name, exact: true } : { name }).first().click()
export const profile = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('knowledge-universe/profile') ?? '{}'))
