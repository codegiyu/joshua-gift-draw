/**
 * Gift day is set and shown in Lagos time. Nigeria is UTC+1 all year (no
 * daylight saving), so a fixed offset is exact.
 */
export const LAGOS_OFFSET = '+01:00'
const OFFSET_MS = 60 * 60 * 1000

/** ISO instant -> value for <input type="datetime-local">, in Lagos time. */
export function toLagosInputValue(iso: string): string {
  return new Date(new Date(iso).getTime() + OFFSET_MS)
    .toISOString()
    .slice(0, 16)
}

/** <input type="datetime-local"> value (Lagos time) -> ISO string with offset, or null if invalid. */
export function fromLagosInputValue(value: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) return null
  const iso = `${value}:00${LAGOS_OFFSET}`
  return Number.isNaN(new Date(iso).getTime()) ? null : iso
}

const lagosFormatter = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Africa/Lagos',
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
  hour12: true,
})

/** e.g. "Thu 24 Dec 2026, 6:00 pm WAT" */
export function formatLagos(iso: string): string {
  return `${lagosFormatter.format(new Date(iso))} WAT`
}
