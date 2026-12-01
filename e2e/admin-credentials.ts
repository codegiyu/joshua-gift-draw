/** Test-only sign-in for the throwaway server started by scripts/e2e-serve.ts. */
export const E2E_ADMIN_EMAIL = 'admin@example.test'
export const E2E_ADMIN_PASSWORD = 'e2e-only-not-a-real-password'
/** Fixed so tests can age a session's PIN time. Never used outside e2e. */
export const E2E_SESSION_SECRET =
  'e2e-only-session-secret-not-for-real-use-0000'
