import { execFileSync } from 'node:child_process'
import { MongoClient } from 'mongodb'
import type { TestProject } from 'vitest/node'

declare module 'vitest' {
  export interface ProvidedContext {
    mongoUri: string
  }
}

async function waitForMongo(uri: string, timeoutMs = 30_000): Promise<void> {
  const deadline = Date.now() + timeoutMs
  let lastError: unknown
  while (Date.now() < deadline) {
    const client = new MongoClient(uri, { serverSelectionTimeoutMS: 1000 })
    try {
      await client.connect()
      await client.db('admin').command({ ping: 1 })
      return
    } catch (error) {
      lastError = error
      await new Promise((resolve) => setTimeout(resolve, 500))
    } finally {
      await client.close()
    }
  }
  throw new Error(`MongoDB did not become ready: ${String(lastError)}`)
}

/**
 * Starts a throwaway mongo:8 container on a random localhost port, unless
 * TEST_MONGODB_URI points at an existing server (e.g. in CI).
 */
export default async function setup(project: TestProject) {
  const external = process.env.TEST_MONGODB_URI
  if (external) {
    await waitForMongo(external)
    project.provide('mongoUri', external)
    return
  }

  const containerId = execFileSync(
    'docker',
    ['run', '-d', '--rm', '-p', '127.0.0.1::27017', 'mongo:8'],
    { encoding: 'utf8' },
  ).trim()

  const teardown = () => {
    try {
      execFileSync('docker', ['stop', containerId], { stdio: 'ignore' })
    } catch (error) {
      console.error('Failed to stop test MongoDB container', containerId, error)
    }
  }

  try {
    const mapping = execFileSync('docker', ['port', containerId, '27017/tcp'], {
      encoding: 'utf8',
    })
    const port = mapping.trim().split('\n')[0].split(':').pop()
    const uri = `mongodb://127.0.0.1:${port}`
    await waitForMongo(uri)
    project.provide('mongoUri', uri)
  } catch (error) {
    teardown()
    throw error
  }

  return teardown
}
