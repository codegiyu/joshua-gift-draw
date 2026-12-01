import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { Button } from './Button'

/**
 * Native <dialog>: focus trap, Escape and backdrop come from the platform.
 * `requireText` makes the user type a word (e.g. RESET) before confirming.
 */
export function ConfirmDialog({
  open,
  title,
  children,
  confirmLabel,
  tone = 'primary',
  requireText,
  busy = false,
  onConfirm,
  onClose,
}: {
  open: boolean
  title: string
  children: ReactNode
  confirmLabel: string
  tone?: 'primary' | 'danger'
  requireText?: string
  busy?: boolean
  onConfirm: () => void
  onClose: () => void
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const [typed, setTyped] = useState('')

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) {
      setTyped('')
      dialog.showModal()
    }
    if (!open && dialog.open) dialog.close()
  }, [open])

  const canConfirm = !requireText || typed === requireText

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(event) => {
        if (event.target === ref.current) onClose()
      }}
      className="m-auto w-[min(26rem,calc(100vw-2rem))] rounded-3xl bg-night-2 p-0 text-moon shadow-panel"
    >
      <div className="p-6">
        <h2 className="font-play text-2xl font-extrabold tracking-tight">
          {title}
        </h2>
        <div className="mt-2 text-[15px] leading-relaxed text-moon-soft">
          {children}
        </div>
        {requireText ? (
          <label className="mt-4 block text-sm font-medium text-moon-soft">
            Type <span className="font-semibold text-moon">{requireText}</span>{' '}
            to confirm
            <input
              autoFocus
              value={typed}
              onChange={(event) => setTyped(event.target.value)}
              className="mt-1.5 h-12 w-full rounded-xl bg-night px-3.5 text-[16px] text-moon shadow-[inset_0_0_0_1px_rgb(255_255_255/0.14)] focus:shadow-[inset_0_0_0_2px_var(--color-hibiscus)] focus:outline-none"
            />
          </label>
        ) : null}
        <div className="mt-6 flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant={tone === 'danger' ? 'danger' : 'primary'}
            disabled={!canConfirm}
            busy={busy}
            onClick={onConfirm}
          >
            {confirmLabel}
          </Button>
        </div>
      </div>
    </dialog>
  )
}
