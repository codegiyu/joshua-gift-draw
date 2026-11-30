import { MongoClient } from 'mongodb'
import type { Db } from 'mongodb'
import { env } from './env.server'

/**
 * One client (and connection pool) per process. Stored on globalThis so Vite's
 * dev-server module reloads reuse it instead of leaking a new pool per edit.
 */
const globalForMongo = globalThis as typeof globalThis & {
  __mongoClient?: Promise<MongoClient>
}

function connect(): Promise<MongoClient> {
  const client = new MongoClient(env.MONGODB_URI, {
    appName: 'joshua-gift-draw',
    maxPoolSize: 10,
    serverSelectionTimeoutMS: 5000,
  })
  return client.connect().catch((error: unknown) => {
    // Don't cache a rejected promise, or every later request fails forever.
    globalForMongo.__mongoClient = undefined
    throw error
  })
}

export function getMongoClient(): Promise<MongoClient> {
  globalForMongo.__mongoClient ??= connect()
  return globalForMongo.__mongoClient
}

export async function getDb(): Promise<Db> {
  const client = await getMongoClient()
  return client.db(env.MONGODB_DB)
}

export async function pingDb(): Promise<boolean> {
  try {
    const db = await getDb()
    await db.command({ ping: 1 })
    return true
  } catch (error) {
    console.error('[db] ping failed', error)
    return false
  }
}
