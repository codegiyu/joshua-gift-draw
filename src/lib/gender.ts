export const GENDERS = ['female', 'male'] as const

export type Gender = (typeof GENDERS)[number]

export const GENDER_LABELS: Record<Gender, string> = {
  female: 'Female',
  male: 'Male',
}

/**
 * Members saved before genders existed have none stored. Everyone in the family
 * at that point was female, so that's what a missing value means.
 */
export const DEFAULT_GENDER: Gender = 'female'

/** The "unknown person" picture shown until a photo is uploaded. */
export const defaultAvatar = (gender: Gender): string =>
  `/avatars/${gender}.svg`
