import { useServerFn } from '@tanstack/react-start'
import { motion } from 'motion/react'
import { useCallback, useEffect, useState } from 'react'
import { Button } from '#/components/ui/Button'
import { playSound } from '#/lib/sound'
import { openMyMatch } from '#/server/functions/member.functions'
import { GifteeCard } from './GifteeCard'
import { PinPrompt } from './PinPrompt'
import type { Giftee } from './types'

export interface OpenMatch {
  giftee: Giftee
  /** Folds itself when the PIN stops counting. */
  closesInMs: number
}

type State =
  | { kind: 'closed' }
  | { kind: 'pin' }
  | ({ kind: 'open'; fresh: boolean } & OpenMatch)

/**
 * The member's match, folded shut by default. Who it is exists here only while
 * it's open: the page itself never contains it, and folding forgets it. It
 * folds when the tab is hidden, when the PIN window ends, or on request.
 */
export function MatchVault({
  justDrawn,
  onFold,
}: {
  /** Set straight after drawing, so the slip opens with its celebration. */
  justDrawn: OpenMatch | null
  onFold: () => void
}) {
  const fetchMatch = useServerFn(openMyMatch)
  const [state, setState] = useState<State>(() =>
    justDrawn
      ? { kind: 'open', fresh: true, ...justDrawn }
      : { kind: 'closed' },
  )
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const fold = useCallback(() => {
    setState({ kind: 'closed' })
    onFold()
  }, [onFold])

  const isOpen = state.kind === 'open'
  const closesInMs = state.kind === 'open' ? state.closesInMs : 0
  useEffect(() => {
    if (!isOpen) return
    const timer = window.setTimeout(fold, closesInMs)
    const onHidden = () => {
      if (document.visibilityState === 'hidden') fold()
    }
    document.addEventListener('visibilitychange', onHidden)
    // Also before the page can be kept for the back button.
    window.addEventListener('pagehide', fold)
    return () => {
      window.clearTimeout(timer)
      document.removeEventListener('visibilitychange', onHidden)
      window.removeEventListener('pagehide', fold)
    }
  }, [isOpen, closesInMs, fold])

  async function open() {
    setBusy(true)
    setError(null)
    try {
      const result = await fetchMatch()
      if (result.ok) {
        playSound('open')
        setState({ kind: 'open', fresh: false, ...result })
      } else if (result.reason === 'pin-required') {
        setState({ kind: 'pin' })
      } else {
        setError('There’s no match to open yet. Reload the page.')
      }
    } catch {
      setError(
        'Couldn’t reach the server. Check your connection and try again.',
      )
    } finally {
      setBusy(false)
    }
  }

  if (state.kind === 'open') {
    return (
      <div>
        <GifteeCard giftee={state.giftee} fresh={state.fresh} />
        <div className="mt-4 text-center">
          <Button
            variant="secondary"
            data-sfx="fold"
            className="h-12 rounded-2xl px-6"
            onClick={fold}
          >
            Fold it away
          </Button>
        </div>
      </div>
    )
  }

  if (state.kind === 'pin') {
    return (
      <PinPrompt
        title="Enter your PIN"
        body="It’s been a few minutes. Show us it’s still you."
        action="Open my slip"
        onCancel={() => setState({ kind: 'closed' })}
        onUnlocked={({ giftee, closesInMs: left }) => {
          if (!giftee) {
            setState({ kind: 'closed' })
            return
          }
          playSound('success')
          setState({ kind: 'open', fresh: false, giftee, closesInMs: left })
        }}
      />
    )
  }

  return (
    <section
      aria-labelledby="vault-title"
      className="mx-auto max-w-sm text-center"
    >
      <h2
        id="vault-title"
        className="font-play text-[32px] leading-none font-extrabold tracking-tight"
      >
        Your slip is folded
      </h2>
      <p className="mt-3 text-moon-soft">
        Make sure nobody’s looking, then open it.
      </p>
      <motion.button
        type="button"
        data-sfx="none"
        disabled={busy}
        onClick={open}
        aria-label="Open my slip"
        initial={{ rotate: -4 }}
        animate={{ rotate: -4 }}
        whileHover={{ rotate: 0, y: -4 }}
        whileTap={{ scale: 0.96 }}
        className="relative mx-auto mt-8 block h-28 w-60 rounded-xl bg-paper shadow-slip disabled:opacity-70"
      >
        {/* The folded-over bottom half, and its crease. */}
        <span className="absolute inset-x-0 top-1/2 h-1/2 rounded-b-xl border-t border-night/15 bg-paper-shade" />
        <span className="absolute inset-0 m-auto grid h-12 w-fit place-items-center rounded-full bg-hibiscus px-5 font-play text-lg font-extrabold text-night shadow-[0_6px_14px_-6px_rgb(0_0_0/0.6)]">
          {busy ? 'Opening…' : 'Tap to open'}
        </span>
      </motion.button>
      {error ? (
        <p role="alert" className="mt-5 text-[15px] text-hibiscus-soft">
          {error}
        </p>
      ) : null}
    </section>
  )
}
