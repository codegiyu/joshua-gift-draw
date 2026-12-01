import { HeadContent, Scripts, createRootRoute } from '@tanstack/react-router'
import { TanStackRouterDevtoolsPanel } from '@tanstack/react-router-devtools'
import { TanStackDevtools } from '@tanstack/react-devtools'
import { NotFound } from '#/components/NotFound'
import {
  DESCRIPTION,
  SHORT_NAME,
  SITE_NAME,
  THEME_COLOR,
  shareImageUrl,
} from '#/lib/site'
import type { ShareMeta } from '#/lib/site'
import { getShareMeta } from '#/server/functions/share.functions'

import appCss from '../styles.css?url'

/** Open Graph (WhatsApp, iMessage, Facebook) and Twitter/X preview tags. */
function shareTags(meta: ShareMeta) {
  const image = shareImageUrl(meta)
  const alt = 'The Joshua Family Gift Draw: a wrapped gift under fairy lights'
  return [
    { property: 'og:type', content: 'website' },
    { property: 'og:site_name', content: SHORT_NAME },
    { property: 'og:locale', content: 'en_NG' },
    { property: 'og:title', content: SITE_NAME },
    { property: 'og:description', content: DESCRIPTION },
    { property: 'og:url', content: meta.appUrl },
    { property: 'og:image', content: image },
    { property: 'og:image:type', content: 'image/png' },
    { property: 'og:image:width', content: '1200' },
    { property: 'og:image:height', content: '630' },
    { property: 'og:image:alt', content: alt },
    { name: 'twitter:card', content: 'summary_large_image' },
    { name: 'twitter:title', content: SITE_NAME },
    { name: 'twitter:description', content: DESCRIPTION },
    { name: 'twitter:image', content: image },
    { name: 'twitter:image:alt', content: alt },
  ]
}

export const Route = createRootRoute({
  loader: () => getShareMeta(),
  // Share tags matter on the first, server-rendered load; no need to refetch.
  staleTime: Infinity,
  head: ({ loaderData }) => ({
    meta: [
      { charSet: 'utf-8' },
      { name: 'viewport', content: 'width=device-width, initial-scale=1' },
      { title: SITE_NAME },
      { name: 'description', content: DESCRIPTION },
      // Private family app: keep names and photos out of search engines.
      { name: 'robots', content: 'noindex, nofollow' },
      { name: 'theme-color', content: THEME_COLOR },
      { name: 'apple-mobile-web-app-title', content: 'Gift Draw' },
      ...(loaderData ? shareTags(loaderData) : []),
    ],
    links: [
      { rel: 'stylesheet', href: appCss },
      { rel: 'icon', href: '/favicon.ico', sizes: '32x32' },
      { rel: 'icon', href: '/icon.svg', type: 'image/svg+xml' },
      { rel: 'apple-touch-icon', href: '/apple-touch-icon.png' },
      { rel: 'manifest', href: '/manifest.webmanifest' },
    ],
  }),
  notFoundComponent: NotFound,
  shellComponent: RootDocument,
})

function RootDocument({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-NG">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <TanStackDevtools
          config={{ position: 'bottom-right' }}
          plugins={[
            {
              name: 'Tanstack Router',
              render: <TanStackRouterDevtoolsPanel />,
            },
          ]}
        />
        <Scripts />
      </body>
    </html>
  )
}
