/**
 * Local development only: adds the Joshua family members that don't exist
 * yet, each with PIN 1234. Refuses to run against production.
 * Usage: npm run seed:dev
 */
import { env } from '../src/server/env.server'
import { getMongoClient } from '../src/server/db.server'
import {
  createParticipant,
  listPublicParticipants,
} from '../src/server/services/participants.server'

const FAMILY = ['Nawe', 'Mummy', 'Peace', 'Onyinye', 'Chinenye', 'Iya']

if (env.NODE_ENV === 'production') {
  console.error('Refusing to seed a production database.')
  process.exit(1)
}

const existing = new Set((await listPublicParticipants()).map((p) => p.name))
for (const name of FAMILY.filter((n) => !existing.has(n))) {
  await createParticipant({
    name,
    pin: '1234',
    imageUrl: null,
    gender: 'female',
    wishlist: '',
  })
  console.log(`Added ${name}`)
}
console.log(
  `Done. ${FAMILY.length} family members present (new ones use PIN 1234).`,
)
await (await getMongoClient()).close()
