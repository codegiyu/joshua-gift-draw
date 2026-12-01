import { useRouter } from '@tanstack/react-router'
import { useServerFn } from '@tanstack/react-start'
import { useState } from 'react'
import { Button } from '#/components/ui/Button'
import { FormMessage, TextField } from '#/components/ui/Field'
import { signInAdmin } from '#/server/functions/admin.functions'

export function AdminSignIn() {
  const router = useRouter()
  const signIn = useServerFn(signInAdmin)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  return (
    <main className="grid min-h-screen place-items-center px-4 py-12">
      <div className="w-full max-w-sm">
        {/* A gift tag: punched hole and twine at the top. */}
        <div className="relative rounded-2xl bg-card px-6 pt-10 pb-6 shadow-lift">
          <span
            aria-hidden
            className="absolute top-4 left-1/2 size-3 -translate-x-1/2 rounded-full bg-tissue shadow-[inset_0_1px_2px_rgb(43_33_24/0.25)]"
          />
          <span
            aria-hidden
            className="absolute -top-8 left-1/2 h-10 w-px -translate-x-1/2 bg-twine"
          />
          <p className="text-center text-[11px] font-semibold tracking-[0.14em] text-ink-faint uppercase">
            Organisers only
          </p>
          <h1 className="mt-1 text-center font-display text-[28px] font-semibold tracking-tight">
            Backstage
          </h1>

          <form
            className="mt-6 space-y-4"
            onSubmit={async (event) => {
              event.preventDefault()
              const form = new FormData(event.currentTarget)
              setBusy(true)
              setError(null)
              try {
                const result = await signIn({
                  data: {
                    email: String(form.get('email') ?? ''),
                    password: String(form.get('password') ?? ''),
                  },
                })
                if (result.ok) await router.invalidate()
                else setError(result.error)
              } catch {
                setError('Could not reach the server. Try again.')
              } finally {
                setBusy(false)
              }
            }}
          >
            <TextField
              label="Email"
              name="email"
              type="email"
              autoComplete="username"
              required
            />
            <TextField
              label="Password"
              name="password"
              type="password"
              autoComplete="current-password"
              required
            />
            {error ? <FormMessage tone="error">{error}</FormMessage> : null}
            <Button
              type="submit"
              variant="primary"
              busy={busy}
              className="w-full"
            >
              Sign in
            </Button>
          </form>
        </div>
      </div>
    </main>
  )
}
