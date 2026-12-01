const lagosDay = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Lagos' })
const dayNumber = (date: Date) =>
  Date.parse(`${lagosDay.format(date)}T00:00:00Z`) / 86_400_000

/** Calendar days in Lagos from `now` to `iso`: 0 is today, negative is past. */
export function daysUntil(iso: string, now: number): number {
  return dayNumber(new Date(iso)) - dayNumber(new Date(now))
}

export function describeDays(days: number): string {
  if (days > 1) return `in ${days} days`
  if (days === 1) return 'tomorrow'
  if (days === 0) return 'today'
  return 'passed'
}
