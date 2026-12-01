export interface CountdownParts {
  days: number
  hours: number
  minutes: number
  seconds: number
  done: boolean
}

/** Splits the time left until `targetMs` into display parts. Never negative. */
export function countdownParts(
  targetMs: number,
  nowMs: number,
): CountdownParts {
  const left = Math.max(0, targetMs - nowMs)
  const totalSeconds = Math.floor(left / 1000)
  return {
    days: Math.floor(totalSeconds / 86_400),
    hours: Math.floor((totalSeconds % 86_400) / 3600),
    minutes: Math.floor((totalSeconds % 3600) / 60),
    seconds: totalSeconds % 60,
    done: left === 0,
  }
}

/**
 * How far the device clock is behind the server's. Add it to Date.now() to get
 * server time, so a phone set to the wrong day can't show the wrong countdown.
 */
export function clockOffset(serverNowIso: string, deviceNowMs: number): number {
  return new Date(serverNowIso).getTime() - deviceNowMs
}
