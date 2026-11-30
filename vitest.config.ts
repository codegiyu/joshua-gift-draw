import { defineConfig } from 'vitest/config'

// Kept separate from vite.config.ts so tests don't boot the Start/Nitro plugins.
export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    environment: 'node',
    projects: [
      {
        extends: true,
        test: {
          name: 'unit',
          include: ['src/**/*.test.ts', 'src/**/*.test.tsx'],
          exclude: ['src/**/*.int.test.ts'],
        },
      },
      {
        extends: true,
        test: {
          name: 'integration',
          include: ['src/**/*.int.test.ts'],
          // Starts a throwaway mongo:8 container (needs Docker), or uses TEST_MONGODB_URI.
          globalSetup: ['./test/mongo-global-setup.ts'],
          setupFiles: ['./test/integration-env.ts'],
          testTimeout: 20_000,
          hookTimeout: 60_000,
        },
      },
    ],
  },
})
