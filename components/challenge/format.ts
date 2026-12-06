const shortDate = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  timeZone: "UTC",
})
const fullDate = new Intl.DateTimeFormat("en-US", {
  year: "numeric",
  month: "short",
  day: "numeric",
  timeZone: "UTC",
})
const monthLabel = new Intl.DateTimeFormat("en-US", {
  year: "numeric",
  month: "long",
  timeZone: "UTC",
})
const numbers = new Intl.NumberFormat("en-US")

export function displayDate(date: string, withYear = false) {
  return (withYear ? fullDate : shortDate).format(new Date(date + "T00:00:00Z"))
}

export function displayMonth(month: string) {
  return monthLabel.format(new Date(month + "-01T00:00:00Z"))
}

export function displayCount(count: number | null) {
  return count === null ? "—" : numbers.format(count)
}

export function monthOffset(month: string, offset: number) {
  const next = new Date(month + "-01T00:00:00Z")
  next.setUTCMonth(next.getUTCMonth() + offset)
  return next.toISOString().slice(0, 7)
}
