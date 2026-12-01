import type {
  getLandingData,
  getMyView,
  openMyMatch,
} from '#/server/functions/member.functions'

export type LandingData = Awaited<ReturnType<typeof getLandingData>>
export type PublicParticipant = LandingData['participants'][number]
export type MyView = NonNullable<Awaited<ReturnType<typeof getMyView>>>
export type Giftee = Extract<
  Awaited<ReturnType<typeof openMyMatch>>,
  { ok: true }
>['giftee']
