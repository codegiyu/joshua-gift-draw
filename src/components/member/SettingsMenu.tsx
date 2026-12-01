import { useEffect, useId, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { Icon } from '#/components/ui/Icon'
import { updateSettings, useSettings } from '#/lib/settings'
import { playSound, vibrate } from '#/lib/sound'
import { RulesIntro } from './RulesIntro'

/** One on/off row: a real button with the switch role. */
function Switch({
  label,
  hint,
  checked,
  onChange,
}: {
  label: string
  hint?: ReactNode
  checked: boolean
  onChange: (next: boolean) => void
}) {
  const id = useId()
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-labelledby={`${id}-label`}
      aria-describedby={hint ? `${id}-hint` : undefined}
      data-sfx="none"
      onClick={() => onChange(!checked)}
      className="flex min-h-12 w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-left hover:bg-white/6"
    >
      <span>
        <span id={`${id}-label`} className="block text-[15px] font-semibold">
          {label}
        </span>
        {hint ? (
          <span id={`${id}-hint`} className="block text-[13px] text-moon-faint">
            {hint}
          </span>
        ) : null}
      </span>
      <span
        aria-hidden
        className={`flex h-7 w-12 shrink-0 items-center rounded-full p-1 transition-colors duration-150 ${checked ? 'bg-marigold' : 'bg-night shadow-[inset_0_0_0_1px_rgb(255_255_255/0.2)]'}`}
      >
        <span
          className={`size-5 rounded-full transition-transform duration-150 ease-(--ease-out-soft) ${checked ? 'translate-x-5 bg-night' : 'bg-moon-soft'}`}
        />
      </span>
    </button>
  )
}

/** "How it works" in a dialog, so it can be replayed from any public page. */
function RulesDialog({
  giftDayAt,
  onClose,
}: {
  giftDayAt: string | null
  onClose: () => void
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current
    if (dialog && !dialog.open) dialog.showModal()
  }, [])
  return (
    <dialog
      ref={ref}
      aria-label="How it works"
      onClose={onClose}
      className="m-auto w-[min(30rem,calc(100vw-1.5rem))] bg-transparent p-0 text-moon"
    >
      <RulesIntro giftDayAt={giftDayAt} onDone={onClose} />
    </dialog>
  )
}

export function SettingsMenu({ giftDayAt }: { giftDayAt: string | null }) {
  const settings = useSettings()
  const panelRef = useRef<HTMLDivElement>(null)
  const id = useId()
  const [open, setOpen] = useState(false)
  const [rules, setRules] = useState(false)
  // Vibration exists only on some phones (not iPhones). Checked after mount.
  const [canVibrate, setCanVibrate] = useState(false)
  useEffect(() => {
    setCanVibrate(
      'vibrate' in navigator && window.matchMedia('(pointer: coarse)').matches,
    )
  }, [])

  return (
    <>
      <button
        type="button"
        popoverTarget={id}
        aria-label="Settings"
        aria-expanded={open}
        data-sfx="open"
        className="absolute top-3 right-3 z-20 grid size-11 place-items-center rounded-full bg-night-2/90 text-moon shadow-[inset_0_0_0_1px_rgb(255_255_255/0.16),0_8px_18px_-8px_rgb(0_0_0/0.7)] backdrop-blur transition-transform duration-150 ease-(--ease-out-soft) active:scale-95"
      >
        <Icon
          name="gear"
          className={`size-5.5 transition-transform duration-300 ease-(--ease-out-soft) ${open ? 'rotate-90' : ''}`}
        />
      </button>

      <div
        ref={panelRef}
        id={id}
        popover="auto"
        role="dialog"
        aria-label="Settings"
        onToggle={(event) => setOpen(event.newState === 'open')}
        className="fixed top-16 right-3 left-auto m-0 max-h-[calc(100dvh-5rem)] w-[min(20rem,calc(100vw-1.5rem))] overflow-y-auto rounded-3xl bg-night-2 p-2 text-moon shadow-[inset_0_0_0_1px_rgb(255_255_255/0.14),0_30px_60px_-20px_rgb(0_0_0/0.8)] open:animate-[pop-in_0.18s_var(--ease-out-soft)]"
      >
        <h2 className="px-3 pt-2 pb-1 font-play text-xl font-extrabold">
          Settings
        </h2>

        <Switch
          label="Sound effects"
          checked={settings.sound}
          onChange={(sound) => {
            // Played while sound is still (or newly) on.
            if (!sound) playSound('toggleOff')
            updateSettings({ sound })
            if (sound) playSound('toggleOn')
          }}
        />
        <Switch
          label="Background music"
          hint="A bouncy little tune"
          checked={settings.music}
          onChange={(music) => {
            playSound(music ? 'toggleOn' : 'toggleOff')
            updateSettings({ music })
          }}
        />
        <label className="flex min-h-12 items-center gap-3 px-3 text-[15px] font-semibold">
          Volume
          <input
            type="range"
            min={0}
            max={100}
            step={5}
            value={settings.volume}
            onChange={(event) =>
              updateSettings({ volume: Number(event.target.value) })
            }
            // A sample at the new level once the thumb is let go.
            onPointerUp={() => playSound('select')}
            onKeyUp={() => playSound('tap')}
            className="h-11 min-w-0 flex-1 accent-marigold"
          />
          <span className="w-10 text-right text-sm text-moon-faint tabular-nums">
            {settings.volume}%
          </span>
        </label>
        {canVibrate ? (
          <Switch
            label="Vibration"
            checked={settings.vibration}
            onChange={(vibration) => {
              playSound(vibration ? 'toggleOn' : 'toggleOff')
              updateSettings({ vibration })
              if (vibration) vibrate(40)
            }}
          />
        ) : null}
        <Switch
          label="Calmer motion"
          hint="Less movement, no confetti"
          checked={settings.calm}
          onChange={(calm) => {
            playSound(calm ? 'toggleOn' : 'toggleOff')
            updateSettings({ calm })
          }}
        />

        <div className="mt-1 border-t border-line pt-1">
          <button
            type="button"
            onClick={() => {
              panelRef.current?.hidePopover()
              setRules(true)
            }}
            className="flex min-h-12 w-full items-center rounded-xl px-3 text-left text-[15px] font-semibold hover:bg-white/6"
          >
            How it works
          </button>
        </div>
      </div>

      {rules ? (
        <RulesDialog giftDayAt={giftDayAt} onClose={() => setRules(false)} />
      ) : null}
    </>
  )
}
