import { defineConfig } from 'vitest/config'

// Unit tests only. End-to-end specs live alongside them but are run by
// Playwright (npm run test:e2e); vitest is scoped to tests/unit to avoid
// importing Playwright's runner.
export default defineConfig({
  test: {
    include: ['tests/unit/**/*.spec.ts'],
    environment: 'node',
  },
})
