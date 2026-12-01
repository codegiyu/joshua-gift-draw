import { collections } from '../src/server/models.server'
import { createParticipant } from '../src/server/services/participants.server'
import type { PublicParticipant } from '../src/server/services/participants.server'

/** Empties collections but keeps indexes (dropping the DB would lose the unique slug index). */
export async function clearDb(): Promise<void> {
  const { participants, draws, auditLog } = await collections()
  await Promise.all([
    participants.deleteMany({}),
    draws.deleteMany({}),
    auditLog.deleteMany({}),
  ])
}

export const FAMILY = ['Nawe', 'Mummy', 'Peace', 'Onyinye', 'Chinenye', 'Iya']

/** Seeds the family with PIN 1234 each. */
export async function seedFamily(
  names: Array<string> = FAMILY,
): Promise<Array<PublicParticipant>> {
  const created: Array<PublicParticipant> = []
  for (const name of names) {
    created.push(
      await createParticipant({
        name,
        pin: '1234',
        imageUrl: null,
        gender: 'female',
        wishlist: `${name}'s list`,
      }),
    )
  }
  return created
}
