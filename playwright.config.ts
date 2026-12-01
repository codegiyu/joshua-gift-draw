import { defineConfig, devices } from '@playwright/test'

const PORT = 3200

/** Run with `npm run test:e2e` (builds first; needs Docker for MongoDB). */
export default defineConfig({
  testDir: './e2e',
  fullyParallel: false, // one shared seeded draw; tests build on each other's state
  workers: 1,
  retries: 0,
  reporter: [['list']],
  globalTeardown: './e2e/global-teardown.ts',
  use: {
    baseURL: `http://localhost:${PORT}`,
    ...devices['Pixel 7'], // the family will mostly use phones
    trace: 'retain-on-failure',
    // Exercises the reduced-motion path (no shuffle, instant reveal) and keeps runs fast.
    reducedMotion: 'reduce',
  },
  webServer: {
    command: 'npx tsx scripts/e2e-serve.ts',
    url: `http://localhost:${PORT}/api/health`,
    env: { E2E_PORT: String(PORT) },
    reuseExistingServer: false,
    timeout: 120_000,
    stdout: 'pipe',
  },
})
