import type { Plugin } from 'vite'

/** Locally stored photos, served by an app route (no file extension). */
const LOCAL_PHOTO = /^\/uploads\/[^/?.]+(?:\?|$)/

/**
 * Development only. Nitro's dev server hands any image request to Vite's static
 * files unless the route is one of its own, so `<img>` tags pointing at the
 * uploads route get a 404. Presenting them as plain fetches sends them to the
 * app. Must be listed before `nitro()`.
 */
export function devAppImages(): Plugin {
  return {
    name: 'dev-app-images',
    apply: 'serve',
    enforce: 'pre',
    configureServer(server) {
      server.middlewares.use((req, _res, next) => {
        if (LOCAL_PHOTO.test(req.url ?? '')) {
          req.headers['sec-fetch-dest'] = 'empty'
        }
        next()
      })
    },
  }
}
