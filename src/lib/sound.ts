/**
 * Web Audio engine for the public pages. Browsers only allow sound after a tap
 * or key press, so the audio context is created from one.
 */
import { getSettings, subscribeSettings } from './settings'
import { MUSIC, MUSIC_BPM, SOUNDS, transpose } from './sounds'
import type { SoundName, Step } from './sounds'

const MUSIC_LEVEL = 0.35 // sits well under the effects

interface Engine {
  ac: AudioContext
  effects: GainNode
  music: GainNode
}

let engine: Engine | null = null

const level = () => getSettings().volume / 100

function getEngine(): Engine | null {
  if (typeof window === 'undefined' || !('AudioContext' in window)) return null
  if (!engine) {
    const ac = new AudioContext()
    const effects = ac.createGain()
    const music = ac.createGain()
    effects.connect(ac.destination)
    music.connect(ac.destination)
    engine = { ac, effects, music }
  }
  engine.effects.gain.value = level()
  engine.music.gain.value = level() * MUSIC_LEVEL
  if (engine.ac.state === 'suspended') void engine.ac.resume()
  return engine
}

function schedule(
  { ac }: Engine,
  out: AudioNode,
  step: Step,
  start: number,
  semitones = 0,
): void {
  const t = start + step.at
  const amp = ac.createGain()
  amp.connect(out)

  if (step.kind === 'tone') {
    const osc = ac.createOscillator()
    osc.type = step.wave
    osc.frequency.setValueAtTime(transpose(step.freq, semitones), t)
    if (step.to !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(
        transpose(step.to, semitones),
        t + step.dur,
      )
    }
    // Quick attack and decay, so notes don't click.
    amp.gain.setValueAtTime(0.0001, t)
    amp.gain.exponentialRampToValueAtTime(step.gain, t + 0.008)
    amp.gain.exponentialRampToValueAtTime(0.0001, t + step.dur)
    osc.connect(amp)
    osc.start(t)
    osc.stop(t + step.dur + 0.02)
    return
  }

  // Filtered noise, fading out: paper rustles and drum hits.
  const length = Math.ceil(ac.sampleRate * step.dur)
  const buffer = ac.createBuffer(1, length, ac.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < length; i++) {
    data[i] = (Math.random() * 2 - 1) * (1 - i / length)
  }
  const source = ac.createBufferSource()
  source.buffer = buffer
  const filter = ac.createBiquadFilter()
  filter.type = 'bandpass'
  filter.frequency.value = step.freq
  amp.gain.value = step.gain
  source.connect(filter).connect(amp)
  source.start(t)
}

export function playSound(name: SoundName, semitones = 0): void {
  const settings = getSettings()
  if (!settings.sound || settings.volume === 0) return
  const e = getEngine()
  if (!e) return
  const start = e.ac.currentTime + 0.005
  for (const step of SOUNDS[name]) {
    schedule(e, e.effects, step, start, semitones)
  }
}

/** A short buzz on phones that support it (iPhones don't). */
export function vibrate(pattern: number | Array<number>): void {
  if (!getSettings().vibration) return
  if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
    navigator.vibrate(pattern)
  }
}

// ── Background music ────────────────────────────────────────────────────────

const EIGHTH = 60 / MUSIC_BPM / 2
let timer: number | null = null
let nextNote = 0
let position = 0

/** Queues notes a little ahead, so timing stays steady when the page is busy. */
function queueMusic(e: Engine): void {
  while (nextNote < e.ac.currentTime + 0.3) {
    const melody = MUSIC.melody[position % MUSIC.melody.length]
    if (melody) {
      schedule(
        e,
        e.music,
        {
          kind: 'tone',
          wave: 'square',
          freq: melody,
          at: 0,
          dur: EIGHTH * 0.9,
          gain: 0.07,
        },
        nextNote,
      )
    }
    if (position % 2 === 0) {
      const bass = MUSIC.bass[(position / 2) % MUSIC.bass.length]
      if (bass) {
        schedule(
          e,
          e.music,
          {
            kind: 'tone',
            wave: 'triangle',
            freq: bass,
            at: 0,
            dur: EIGHTH * 1.6,
            gain: 0.16,
          },
          nextNote,
        )
      }
    }
    nextNote += EIGHTH
    position++
  }
}

function stopMusic(): void {
  if (timer === null) return
  window.clearInterval(timer)
  timer = null
  // Silences notes already queued.
  if (engine) {
    engine.music.disconnect()
    engine.music = engine.ac.createGain()
    engine.music.connect(engine.ac.destination)
  }
}

function startMusic(): void {
  const e = getEngine()
  if (!e || timer !== null) return
  nextNote = e.ac.currentTime + 0.05
  position = 0
  queueMusic(e)
  timer = window.setInterval(() => queueMusic(e), 100)
}

let pages = 0
let gestured = false
let stopListening: (() => void) | null = null

/** Plays or stops music to match the setting, the tab and the open page. */
function syncMusic(): void {
  const { music, volume } = getSettings()
  const wanted =
    pages > 0 && gestured && music && volume > 0 && !document.hidden
  if (wanted) startMusic()
  else stopMusic()
  if (engine) {
    engine.effects.gain.value = level()
    engine.music.gain.value = level() * MUSIC_LEVEL
  }
}

function listen(): () => void {
  const onGesture = () => {
    gestured = true
    syncMusic()
  }
  const events = ['pointerup', 'keydown'] as const
  events.forEach((name) => window.addEventListener(name, onGesture))
  document.addEventListener('visibilitychange', syncMusic)
  const unsubscribe = subscribeSettings(syncMusic)
  return () => {
    events.forEach((name) => window.removeEventListener(name, onGesture))
    document.removeEventListener('visibilitychange', syncMusic)
    unsubscribe()
  }
}

/**
 * Call while a public page is open. Music stops when the last one closes (for
 * example on moving to the admin), but carries on between public pages.
 */
export function attachMusic(): () => void {
  pages++
  stopListening ??= listen()
  syncMusic()
  return () => {
    pages--
    // Wait a tick: another public page may be about to mount.
    window.setTimeout(() => {
      if (pages === 0) {
        syncMusic()
        stopListening?.()
        stopListening = null
      }
    }, 0)
  }
}
