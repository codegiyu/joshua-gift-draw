/** Expected, user-facing failures. Anything else is a bug and stays a plain Error. */
export type ServiceErrorCode =
  | 'not-found'
  | 'name-taken'
  | 'draw-locked'
  | 'draw-not-open'
  | 'invalid-state'
  | 'not-enough-participants'
  | 'busy'

export class ServiceError extends Error {
  constructor(
    readonly code: ServiceErrorCode,
    message: string,
  ) {
    super(message)
    this.name = 'ServiceError'
  }
}
