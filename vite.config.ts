import { defineConfig } from 'vite'
import { devtools } from '@tanstack/devtools-vite'

import { tanstackStart } from '@tanstack/react-start/plugin/vite'

import viteReact from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { nitro } from 'nitro/vite'
import { routeRules } from './security-headers.ts'
import { devAppImages } from './dev-app-images.ts'

const config = defineConfig({
  resolve: { tsconfigPaths: true },
  // Server-only, with a native binary: the dev pre-bundler can't load it.
  optimizeDeps: { exclude: ['@resvg/resvg-js'] },
  plugins: [
    devtools(),
    devAppImages(),
    nitro({
      rollupConfig: { external: [/^@sentry\//] },
      plugins: ['./src/server/plugins/validate-env.ts'],
      routeRules,
    }),
    tailwindcss(),
    tanstackStart(),
    viteReact(),
  ],
})

export default config
