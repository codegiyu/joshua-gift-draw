import { ServiceError } from '../services/errors'

/** What mutations return to the UI: expected failures are data, not exceptions. */
export type ActionResult<T> =
  { ok: true; data: T } | { ok: false; error: string }

/** Turns ServiceErrors into friendly messages; logs and hides anything unexpected. */
export async function toResult<T>(
  work: () => Promise<T>,
): Promise<ActionResult<T>> {
  try {
    return { ok: true, data: await work() }
  } catch (error) {
    if (error instanceof ServiceError)
      return { ok: false, error: error.message }
    console.error('[action] unexpected error', error)
    return { ok: false, error: 'Something went wrong. Please try again.' }
  }
}
