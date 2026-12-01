import { createFileRoute } from '@tanstack/react-router'
import { detectImageType } from '#/server/uploads/image-check'
import { localStore } from '#/server/uploads/storage.server'

/** Serves locally stored photos (development and tests). 404 in production. */
export const Route = createFileRoute('/uploads/$id')({
  server: {
    handlers: {
      GET: async ({ params }) => {
        const bytes = await localStore?.read(params.id)
        const type = bytes ? detectImageType(bytes) : null
        if (!bytes || !type) return new Response('Not found', { status: 404 })
        return new Response(bytes, {
          headers: {
            'Content-Type': type,
            'Cache-Control': 'private, max-age=3600',
          },
        })
      },
    },
  },
})
