/**
 * "2026-11-01" → "Nov 1, 2026" (in the user's own locale).
 * The date is built from its parts on purpose: new Date("2026-11-01") would be read as
 * midnight UTC, which shows as the previous day for anyone west of UTC.
 */
export function formatDate(isoDate: string | null): string {
  if (!isoDate) {
    return '—'
  }
  const [year, month, day] = isoDate.split('-').map(Number)
  return new Date(year, month - 1, day).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}
