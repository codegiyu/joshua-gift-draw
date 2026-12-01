/** Names and copy shared by page titles, share previews and the share image. */
export const SITE_NAME = 'The Joshua Family Gift Draw'
export const SHORT_NAME = 'Joshua Gift Draw'
export const DESCRIPTION =
  'Draw a name, keep the secret, and count down to gift day. The Joshua family’s end-of-year gift exchange.'
export const THEME_COLOR = '#1b1440'

export const pageTitle = (page: string): string => `${page} · ${SHORT_NAME}`

const shareDate = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Africa/Lagos',
  weekday: 'long',
  day: 'numeric',
  month: 'long',
})

/**
 * A fixed date, never "12 days left": chat apps cache share previews for days.
 */
export function giftDayLabel(giftDayAt: string | null): string {
  return giftDayAt
    ? `Gift day: ${shareDate.format(new Date(giftDayAt)).replace(',', '')}`
    : 'Gift day is coming'
}

export interface ShareMeta {
  appUrl: string
  giftDayAt: string | null
}

/**
 * Absolute URL of the share image. The version changes with the gift date, so
 * chat apps fetch a fresh picture after the organiser moves gift day.
 */
export function shareImageUrl({ appUrl, giftDayAt }: ShareMeta): string {
  const version = giftDayAt ? new Date(giftDayAt).getTime() : 0
  return `${appUrl.replace(/\/+$/, '')}/og.png?v=${version}`
}
