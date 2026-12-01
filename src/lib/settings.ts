import { useSyncExternalStore } from 'react'

/** Per-device preferences for the public pages, kept in localStorage. */
export interface Settings {
  sound: boolean
  /** 0–100, applied to effects and music. */
  volume: number
  music: boolean
  vibration: boolean
  /** Calmer motion, on top of the device's own reduced-motion setting. */
  calm: boolean
}

export const DEFAULT_SETTINGS: Settings = {
  sound: true,
  volume: 70,
  music: false, // unasked-for music is unwelcome
  vibration: true,
  calm: false,
}

const KEY = 'gd_settings'
/** The old mute button's key; honoured so a muted phone stays muted. */
const LEGACY_MUTE_KEY = 'gd_muted'

const bool = (value: unknown, fallback: boolean) =>
  typeof value === 'boolean' ? value : fallback

/** Never throws: anything unreadable falls back to the defaults. */
export function parseSettings(
  raw: string | null,
  legacyMuted: string | null = null,
): Settings {
  const defaults = {
    ...DEFAULT_SETTINGS,
    sound: legacyMuted === '1' ? false : DEFAULT_SETTINGS.sound,
  }
  if (raw === null) return defaults
  let data: unknown
  try {
    data = JSON.parse(raw)
  } catch {
    return defaults
  }
  if (typeof data !== 'object' || data === null) return defaults
  const d = data as Record<string, unknown>
  const volume =
    typeof d.volume === 'number' && Number.isFinite(d.volume)
      ? Math.round(Math.min(Math.max(d.volume, 0), 100))
      : defaults.volume
  return {
    sound: bool(d.sound, defaults.sound),
    volume,
    music: bool(d.music, defaults.music),
    vibration: bool(d.vibration, defaults.vibration),
    calm: bool(d.calm, defaults.calm),
  }
}

let current: Settings | null = null
const listeners = new Set<() => void>()

export function getSettings(): Settings {
  if (typeof window === 'undefined') return DEFAULT_SETTINGS
  if (current === null) {
    try {
      current = parseSettings(
        localStorage.getItem(KEY),
        localStorage.getItem(LEGACY_MUTE_KEY),
      )
    } catch {
      current = DEFAULT_SETTINGS // storage blocked
    }
  }
  return current
}

export function updateSettings(change: Partial<Settings>): void {
  current = { ...getSettings(), ...change }
  try {
    localStorage.setItem(KEY, JSON.stringify(current))
  } catch {
    // Storage blocked: the choice lasts for this visit only.
  }
  listeners.forEach((listener) => listener())
}

export function subscribeSettings(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function useSettings(): Settings {
  return useSyncExternalStore(
    subscribeSettings,
    getSettings,
    () => DEFAULT_SETTINGS,
  )
}
