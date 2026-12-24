import { defineConfig, devices } from '@playwright/test'
import { existsSync } from 'node:fs'
const chrome = '/opt/pw-browsers/chromium', launchOptions = existsSync(chrome) ? { executablePath: chrome } : {}
/** Tests run against the production build. `npm run build` first. */
export default defineConfig({
  testDir: 'e2e', timeout: 90_000, expect: { timeout: 15_000 }, fullyParallel: true, workers: 3, reporter: 'list',
  use: { baseURL: 'http://localhost:4173', launchOptions, actionTimeout: 10_000 },
  webServer: { command: 'npx vite preview --port 4173 --strictPort', url: 'http://localhost:4173', reuseExistingServer: true },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 } }, testIgnore: /mobile/ },
    { name: 'mobile', use: { ...devices['Pixel 7'] }, testMatch: /mobile/ },
  ],
})
