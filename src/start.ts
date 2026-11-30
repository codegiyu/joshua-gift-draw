import { createMiddleware, createStart } from '@tanstack/react-start'

/**
 * CSRF guard: every state-changing request must come from our own origin.
 * SameSite=Lax cookies cover most of this; the Origin check covers the rest
 * (e.g. a sibling subdomain). APP_URL is validated at boot.
 */
const sameOriginMutations = createMiddleware().server(
  async ({ next, request }) => {
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      const origin = request.headers.get('origin')
      const expected = new URL(process.env.APP_URL ?? '').origin
      if (!origin || origin !== expected) {
        return new Response('Forbidden', { status: 403 })
      }
    }
    return next()
  },
)

export const startInstance = createStart(() => ({
  requestMiddleware: [sameOriginMutations],
}))
