import { env } from './env.server'
import { getPublicDrawInfo } from './services/draw.server'
import type { ShareMeta } from '#/lib/site'

/**
 * The gift date for share previews. A database hiccup must not break every
 * page or the preview, so it degrades to "no date" and says so in the log.
 */
export async function loadShareMeta(): Promise<ShareMeta> {
  try {
    const { giftDayAt } = await getPublicDrawInfo()
    return { appUrl: env.APP_URL, giftDayAt }
  } catch (error) {
    console.error('[share] could not read the gift day', error)
    return { appUrl: env.APP_URL, giftDayAt: null }
  }
}
