import type {
  getLandingData,
  getMyView,
} from '#/server/functions/member.functions'

export type LandingData = Awaited<ReturnType<typeof getLandingData>>
export type PublicParticipant = LandingData['participants'][number]
export type MyView = NonNullable<Awaited<ReturnType<typeof getMyView>>>
export type Giftee = NonNullable<MyView['giftee']>
