import { MotionConfig } from 'motion/react'
import type { ReactNode } from 'react'
import { setMuted, useMuted } from '#/lib/sound'
import { StringLights } from './StringLights'

function SoundToggle() {
  const muted = useMuted()
  return (
    <button
      type="button"
      onClick={() => setMuted(!muted)}
      aria-pressed={!muted}
      aria-label={muted ? 'Turn sound on' : 'Turn sound off'}
      className="fixed right-3 bottom-3 z-20 grid size-11 place-items-center rounded-full bg-night-2/90 text-moon-soft shadow-[inset_0_0_0_1px_rgb(255_255_255/0.12)] backdrop-blur transition-colors hover:text-moon"
    >
      <svg
        viewBox="0 0 24 24"
        className="size-5"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M11 5 6 9H3v6h3l5 4z" />
        {muted ? (
          <path d="m22 9-6 6M16 9l6 6" />
        ) : (
          <path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13" />
        )}
      </svg>
    </button>
  )
}

/**
 * The member side's stage: night sky, fairy lights, sound toggle.
 * MotionConfig honours the device's reduced-motion setting everywhere below.
 */
export function MemberShell({ children }: { children: ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      <div className="relative isolate min-h-screen overflow-x-clip bg-night text-moon">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(120%_70%_at_50%_0%,var(--color-night-3)_0%,var(--color-night)_60%)]"
        />
        <StringLights />
        <div className="relative px-4 pt-20 pb-24 sm:pt-24">{children}</div>
        <SoundToggle />
      </div>
    </MotionConfig>
  )
}
