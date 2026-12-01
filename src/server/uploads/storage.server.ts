/**
 * Where member photos live: R2 when it's configured, otherwise a local folder
 * outside production. In production without R2, uploads are off.
 */
import { join } from 'node:path'
import { env } from '../env.server'
import { createLocalStore } from './local-store'
import * as r2 from './r2.server'
import type { ImageType } from './image-check'

export const localStore =
  !r2.r2Configured() && env.NODE_ENV !== 'production'
    ? createLocalStore(join(process.cwd(), '.uploads'))
    : null

export const uploadsEnabled = (): boolean =>
  r2.r2Configured() || localStore !== null

export function putImage(
  bytes: Uint8Array<ArrayBuffer>,
  type: ImageType,
): Promise<string> {
  return localStore ? localStore.put(bytes) : r2.putImage(bytes, type)
}

/** Best effort: removes a photo we stored. Other URLs are left alone. */
export async function deleteImage(url: string | null): Promise<void> {
  if (!url) return
  if (!localStore) return r2.deleteImage(url)
  try {
    await localStore.remove(url)
  } catch (error) {
    console.error('[uploads] delete failed', url, error)
  }
}
