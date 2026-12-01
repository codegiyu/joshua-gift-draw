import { MotionConfig } from 'motion/react'
import { useEffect } from 'react'
import type { MouseEvent, ReactNode } from 'react'
import { useSettings } from '#/lib/settings'
import { attachMusic, playSound } from '#/lib/sound'
import { SOUNDS } from '#/lib/sounds'
import type { SoundName } from '#/lib/sounds'
import { SettingsMenu } from './SettingsMenu'
import { StringLights } from './StringLights'

const isSound = (value: string): value is SoundName => value in SOUNDS

/**
 * One click sound for every button and link on the public pages. A control
 * picks another with data-sfx="name", or data-sfx="none" if it plays its own.
 */
function clickSound(event: MouseEvent) {
  const control = (event.target as Element).closest('button, a[href]')
  if (!control) return
  const choice = control.getAttribute('data-sfx') ?? 'tap'
  if (isSound(choice)) playSound(choice)
}

/**
 * The public pages' stage: night sky, fairy lights, settings menu and sound.
 * The admin doesn't use it, so the admin stays silent.
 */
export function MemberShell({
  children,
  giftDayAt = null,
}: {
  children: ReactNode
  giftDayAt?: string | null
}) {
  const { calm } = useSettings()
  useEffect(() => attachMusic(), [])

  return (
    <MotionConfig reducedMotion={calm ? 'always' : 'user'}>
      <div
        data-calm={calm || undefined}
        onClickCapture={clickSound}
        className="relative isolate min-h-screen overflow-x-clip bg-night text-moon"
      >
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(120%_70%_at_50%_0%,var(--color-night-3)_0%,var(--color-night)_60%)]"
        />
        <StringLights />
        <div className="relative px-4 pt-20 pb-16 sm:pt-24">{children}</div>
        <SettingsMenu giftDayAt={giftDayAt} />
      </div>
    </MotionConfig>
  )
}
