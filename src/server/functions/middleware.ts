import { createMiddleware } from '@tanstack/react-start'
import { setResponseStatus } from '@tanstack/react-start/server'
import { currentMember, isAdmin } from '../auth/session.server'

/** Every member server function goes through this; route guards are only UX. */
export const memberMiddleware = createMiddleware({ type: 'function' }).server(
  async ({ next }) => {
    const member = await currentMember()
    if (!member) {
      setResponseStatus(401)
      throw new Error('Please sign in first.')
    }
    return next({ context: { member } })
  },
)

export const adminMiddleware = createMiddleware({ type: 'function' }).server(
  async ({ next }) => {
    if (!isAdmin()) {
      setResponseStatus(401)
      throw new Error('Admin sign-in required.')
    }
    return next()
  },
)
