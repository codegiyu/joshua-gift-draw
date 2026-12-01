import { createCsrfMiddleware, createStart } from '@tanstack/react-start'

/**
 * CSRF guard for every state-changing request (server functions and routes).
 * Checks Sec-Fetch-Site, then Origin, then Referer, and rejects requests that
 * carry none of them. The origin is pinned to APP_URL (validated at boot)
 * rather than trusted from the Host header, which a proxy may rewrite.
 */
const csrf = createCsrfMiddleware({
  filter: ({ request }) =>
    request.method !== 'GET' && request.method !== 'HEAD',
  origin: (value) => value === new URL(process.env.APP_URL ?? '').origin,
})

export const startInstance = createStart(() => ({
  requestMiddleware: [csrf],
}))
