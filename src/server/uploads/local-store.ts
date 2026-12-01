import { randomUUID } from 'node:crypto'
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

/**
 * Disk storage for development and tests only, so uploads work without R2 and
 * test photos never reach the real bucket. Production never uses this.
 */
const URL_PREFIX = '/uploads/'

// No file extension: Vite's dev server treats image-looking URLs as static
// files and would never pass them to the app.
const ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/

export function createLocalStore(directory: string) {
  return {
    async put(bytes: Uint8Array): Promise<string> {
      await mkdir(directory, { recursive: true })
      const id = randomUUID()
      await writeFile(join(directory, id), bytes)
      return `${URL_PREFIX}${id}`
    },

    /** Null for unknown or malformed ids; the pattern blocks path traversal. */
    async read(id: string): Promise<Uint8Array<ArrayBuffer> | null> {
      if (!ID.test(id)) return null
      try {
        return new Uint8Array(await readFile(join(directory, id)))
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code === 'ENOENT') return null
        throw error
      }
    },

    async remove(url: string): Promise<void> {
      const id = url.startsWith(URL_PREFIX) ? url.slice(URL_PREFIX.length) : ''
      if (!ID.test(id)) return
      await rm(join(directory, id), { force: true })
    },
  }
}
