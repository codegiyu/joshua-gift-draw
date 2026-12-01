import { createFileRoute } from '@tanstack/react-router'
import { shareImage } from '#/server/share-image.server'
import { loadShareMeta } from '#/server/share-meta.server'

/** The 1200×630 picture shown when the link is shared. */
export const Route = createFileRoute('/og.png')({
  server: {
    handlers: {
      GET: async () => {
        const { giftDayAt } = await loadShareMeta()
        return new Response(await shareImage(giftDayAt), {
          headers: {
            'Content-Type': 'image/png',
            'Cache-Control': 'public, max-age=3600',
          },
        })
      },
    },
  },
})
