import { createFileRoute } from '@tanstack/react-router'
import { pingDb } from '#/server/db.server'

/** Liveness + DB readiness for Coolify's health check. Never exposes error details. */
export const Route = createFileRoute('/api/health')({
  server: {
    handlers: {
      GET: async () => {
        const db = await pingDb()
        return Response.json(
          { ok: db, db: db ? 'up' : 'down' },
          {
            status: db ? 200 : 503,
            headers: { 'Cache-Control': 'no-store' },
          },
        )
      },
    },
  },
})
