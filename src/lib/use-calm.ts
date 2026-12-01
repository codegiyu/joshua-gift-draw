import { useReducedMotion } from 'motion/react'
import { useSettings } from './settings'

/** Calm motion: the in-app setting, or the device's reduced-motion setting. */
export function useCalm(): boolean {
  const { calm } = useSettings()
  const device = useReducedMotion()
  return calm || Boolean(device)
}
