import { useSyncExternalStore } from 'react'

/**
 * Tiny synthesized sound effects (Web Audio, no files to download). They only
 * play after a tap, so browsers' autoplay rules are satisfied. The mute
 * choice is remembered on the device.
 */

const MUTE_KEY = 'gd_muted'
const listeners = new Set<() => void>()

let muted = false
let loaded = false
let ctx: AudioContext | null = null

function readMuted(): boolean {
  if (!loaded && typeof window !== 'undefined') {
    loaded = true
    try {
      muted = localStorage.getItem(MUTE_KEY) === '1'
    } catch {
      muted = false
    }
  }
  return muted
}

export function setMuted(next: boolean): void {
  muted = next
  try {
    localStorage.setItem(MUTE_KEY, next ? '1' : '0')
  } catch {
    // Storage blocked: the choice lasts for this visit only.
  }
  listeners.forEach((l) => l())
}

export function useMuted(): boolean {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    readMuted,
    () => false,
  )
}

function audio(): AudioContext | null {
  if (readMuted() || typeof window === 'undefined') return null
  ctx ??= new AudioContext()
  if (ctx.state === 'suspended') void ctx.resume()
  return ctx
}

function tone(
  freq: number,
  start: number,
  duration: number,
  type: OscillatorType = 'sine',
  gain = 0.12,
) {
  const ac = audio()
  if (!ac) return
  const t = ac.currentTime + start
  const osc = ac.createOscillator()
  const amp = ac.createGain()
  osc.type = type
  osc.frequency.setValueAtTime(freq, t)
  amp.gain.setValueAtTime(0.0001, t)
  amp.gain.exponentialRampToValueAtTime(gain, t + 0.01)
  amp.gain.exponentialRampToValueAtTime(0.0001, t + duration)
  osc.connect(amp).connect(ac.destination)
  osc.start(t)
  osc.stop(t + duration + 0.05)
}

/** Short burst of filtered noise: paper rustling. */
function rustle(start = 0, duration = 0.12) {
  const ac = audio()
  if (!ac) return
  const t = ac.currentTime + start
  const buffer = ac.createBuffer(
    1,
    Math.ceil(ac.sampleRate * duration),
    ac.sampleRate,
  )
  const data = buffer.getChannelData(0)
  for (let i = 0; i < data.length; i++)
    data[i] = (Math.random() * 2 - 1) * (1 - i / data.length)
  const src = ac.createBufferSource()
  src.buffer = buffer
  const filter = ac.createBiquadFilter()
  filter.type = 'bandpass'
  filter.frequency.value = 3200
  const amp = ac.createGain()
  amp.gain.value = 0.18
  src.connect(filter).connect(amp).connect(ac.destination)
  src.start(t)
}

export const sfx = {
  tap: () => tone(660, 0, 0.08, 'triangle', 0.08),
  fold: () => rustle(0, 0.18),
  shuffle: () => {
    for (let i = 0; i < 6; i++) rustle(i * 0.16, 0.1)
  },
  pick: () => tone(520, 0, 0.12, 'triangle', 0.1),
  drumroll: () => {
    for (let i = 0; i < 14; i++)
      tone(110 + (i % 2) * 8, i * 0.07, 0.06, 'square', 0.035)
  },
  /** Major arpeggio for the big reveal. */
  reveal: () => {
    ;[523.25, 659.25, 783.99, 1046.5].forEach((f, i) =>
      tone(f, i * 0.09, 0.5, 'sine', 0.1),
    )
  },
}
