import { createServerFn } from '@tanstack/react-start'
import { loadShareMeta } from '../share-meta.server'

/** Public: only the site's own address and the gift date. */
export const getShareMeta = createServerFn({ method: 'GET' }).handler(() =>
  loadShareMeta(),
)
