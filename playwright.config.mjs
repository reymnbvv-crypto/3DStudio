import { defineConfig } from '@playwright/test'
import { launchOptions } from './scripts/browser.mjs'

export default defineConfig({
  testDir: 'tests',
  testMatch: '**/*.spec.mjs',
  workers: 1,
  timeout: 150000,
  expect: { timeout: 30000 },
  use: {
    baseURL: 'http://127.0.0.1:4173/',
    viewport: { width: 900, height: 640 },
    launchOptions,
    screenshot: 'only-on-failure',
    actionTimeout: 25000,
  },
  outputDir: 'test-results',
  webServer: {
    command: 'npm run preview -- --host 127.0.0.1 --port 4173 --strictPort --bypass-lock',
    url: 'http://127.0.0.1:4173/',
    reuseExistingServer: false,
  },
})
