import { useRouter } from '@tanstack/react-router'
import { useServerFn } from '@tanstack/react-start'
import { useState } from 'react'
import { StringLights } from '#/components/member/StringLights'
import { Button } from '#/components/ui/Button'
import { FormMessage, PasswordField, TextField } from '#/components/ui/Field'
import { signInAdmin } from '#/server/functions/admin.functions'

export function AdminSignIn() {
  const router = useRouter()
  const signIn = useServerFn(signInAdmin)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [showPassword, setShowPassword] = useState(false)

  return (
    <div className="relative isolate flex min-h-dvh flex-col overflow-x-clip bg-night">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(120%_70%_at_50%_0%,var(--color-night-3)_0%,var(--color-night)_60%)]"
      />
      <StringLights />

      <main className="grid flex-1 place-items-center px-4 pt-24 pb-10">
        <div className="w-full max-w-sm">
          <header className="text-center">
            <img
              src="/icon.svg"
              alt=""
              width={72}
              height={72}
              className="mx-auto size-18"
            />
            <h1 className="mt-5 font-play text-[44px] leading-none font-extrabold tracking-[-0.03em]">
              Backstage
            </h1>
            <p className="mt-3 text-moon-soft">
              For whoever is running the Joshua Family Gift Draw.
            </p>
          </header>

          <form
            className="mt-8 space-y-5 rounded-3xl bg-night-2 p-6 shadow-panel"
            onSubmit={async (event) => {
              event.preventDefault()
              const form = new FormData(event.currentTarget)
              // Never leave the password readable while the request runs.
              setShowPassword(false)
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
                setError(
                  'Couldn’t reach the server. Check your connection and try again.',
                )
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
              autoCapitalize="none"
              required
            />
            <PasswordField
              label="Password"
              name="password"
              autoComplete="current-password"
              required
              visible={showPassword}
              onVisibleChange={setShowPassword}
            />
            {error ? <FormMessage tone="error">{error}</FormMessage> : null}
            <Button
              type="submit"
              variant="primary"
              busy={busy}
              className="h-13 w-full text-base"
            >
              Sign in
            </Button>
          </form>

          <p className="mt-6 text-center">
            <a
              href="/"
              className="text-sm font-medium text-moon-faint underline-offset-4 hover:text-moon hover:underline"
            >
              Not the organiser? Go to the family app
            </a>
          </p>
        </div>
      </main>
    </div>
  )
}
