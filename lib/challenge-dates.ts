export function utcDate(now: Date): string {
  return now.toISOString().slice(0, 10)
}

export function addUtcDays(date: string, days: number): string {
  const midnight = new Date(`${date}T00:00:00Z`)
  midnight.setUTCDate(midnight.getUTCDate() + days)
  return utcDate(midnight)
}

export function datesBetween(start: string, end: string): string[] {
  const dates: string[] = []
  for (let date = start; date <= end; date = addUtcDays(date, 1)) {
    dates.push(date)
  }
  return dates
}

export function startOfUtcWeek(date: string): string {
  const dayOfWeek = new Date(`${date}T00:00:00Z`).getUTCDay()
  return addUtcDays(date, -((dayOfWeek + 6) % 7))
}
