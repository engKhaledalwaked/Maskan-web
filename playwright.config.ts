import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: './tests',
  // Vitest owns tests/unit; keep Playwright on the e2e specs only.
  testIgnore: ['**/unit/**'],
  timeout: 30_000,
  retries: process.env.CI ? 2 : 0,
  use: {
    baseURL: process.env.PLAYWRIGHT_BASE_URL || 'http://localhost:3000',
    trace: 'retain-on-failure',
    locale: 'ar-JO',
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
  ],
  webServer: process.env.PLAYWRIGHT_BASE_URL
    ? undefined
    : {
        command: 'npm run dev',
        port: 3000,
        reuseExistingServer: !process.env.CI,
        timeout: 120_000,
      },
})
