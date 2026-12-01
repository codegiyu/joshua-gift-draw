import { useRouter } from '@tanstack/react-router'
import { useState } from 'react'
import type { ReactNode } from 'react'
import type { getAdminDashboard } from '#/server/functions/admin.functions'

export type Dashboard = Awaited<ReturnType<typeof getAdminDashboard>>
export type AdminMember = Dashboard['participants'][number]
export type DrawSummary = Dashboard['draw']

type Outcome = { ok: true } | { ok: false; error: string }

/**
 * Runs an admin mutation, tracks which one is pending, surfaces its error,
 * then reloads the route data so the screen shows what the server persisted.
 */
export function useAdminAction() {
  const router = useRouter()
  const [pending, setPending] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  async function run<T extends Outcome>(
    key: string,
    work: () => Promise<T>,
  ): Promise<T | null> {
    setPending(key)
    setError(null)
    try {
      const result = await work()
      if (!result.ok) setError(result.error)
      await router.invalidate()
      return result
    } catch {
      // Usually an expired admin session (401): reloading shows the sign-in screen.
      setError('That didn’t go through. Your session may have expired.')
      await router.invalidate()
      return null
    } finally {
      setPending(null)
    }
  }

  return { run, pending, error, clearError: () => setError(null) }
}

export function Panel({
  title,
  description,
  aside,
  children,
}: {
  title: string
  description?: ReactNode
  aside?: ReactNode
  children: ReactNode
}) {
  return (
    <section className="mt-10 first:mt-0">
      <div className="mb-3 flex items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-semibold tracking-tight">
            {title}
          </h2>
          {description ? (
            <p className="mt-0.5 text-sm text-ink-faint">{description}</p>
          ) : null}
        </div>
        {aside}
      </div>
      {children}
    </section>
  )
}

export const card = 'rounded-[14px] bg-card shadow-paper'
