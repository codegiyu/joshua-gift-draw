import { randomUUID } from 'node:crypto'
import { AwsClient } from 'aws4fetch'
import { env } from '../env.server'
import { EXTENSIONS } from './image-check'
import type { ImageType } from './image-check'

interface R2Config {
  client: AwsClient
  endpoint: string
  publicUrl: string
}

let config: R2Config | null | undefined

function r2(): R2Config | null {
  if (config !== undefined) return config
  const {
    R2_ACCOUNT_ID,
    R2_ACCESS_KEY_ID,
    R2_SECRET_ACCESS_KEY,
    R2_BUCKET,
    R2_PUBLIC_URL,
  } = env
  // The env schema guarantees these are all set or all unset.
  config =
    R2_ACCOUNT_ID &&
    R2_ACCESS_KEY_ID &&
    R2_SECRET_ACCESS_KEY &&
    R2_BUCKET &&
    R2_PUBLIC_URL
      ? {
          client: new AwsClient({
            accessKeyId: R2_ACCESS_KEY_ID,
            secretAccessKey: R2_SECRET_ACCESS_KEY,
            service: 's3',
            region: 'auto',
          }),
          endpoint: `https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com/${R2_BUCKET}`,
          publicUrl: R2_PUBLIC_URL,
        }
      : null
  return config
}

export const uploadsEnabled = (): boolean => r2() !== null

/** Stores a photo under a random key and returns its public URL. */
export async function putImage(
  bytes: Uint8Array<ArrayBuffer>,
  type: ImageType,
): Promise<string> {
  const cfg = r2()
  if (!cfg) throw new Error('Photo uploads are not configured (R2_* env vars).')

  const key = `participants/${randomUUID()}.${EXTENSIONS[type]}`
  const response = await cfg.client.fetch(`${cfg.endpoint}/${key}`, {
    method: 'PUT',
    body: bytes,
    headers: {
      'Content-Type': type,
      // Keys are random and never overwritten, so they can be cached forever.
      'Cache-Control': 'public, max-age=31536000, immutable',
    },
  })
  if (!response.ok) {
    throw new Error(
      `R2 upload failed: ${response.status} ${await response.text()}`,
    )
  }
  return `${cfg.publicUrl}/${key}`
}

/** Best effort: removes a photo we uploaded. Ignores URLs that aren't ours. */
export async function deleteImage(url: string | null): Promise<void> {
  const cfg = r2()
  if (!cfg || !url?.startsWith(`${cfg.publicUrl}/participants/`)) return
  const key = url.slice(cfg.publicUrl.length + 1)
  try {
    const response = await cfg.client.fetch(`${cfg.endpoint}/${key}`, {
      method: 'DELETE',
    })
    if (!response.ok && response.status !== 404) {
      console.error('[r2] delete failed', key, response.status)
    }
  } catch (error) {
    console.error('[r2] delete failed', key, error)
  }
}
