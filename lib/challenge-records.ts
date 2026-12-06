import type { ChallengeConfig } from "../config/challenge"
import {
  addUtcDays,
  datesBetween,
  startOfUtcWeek,
  utcDate,
} from "./challenge-dates"
import type {
  DayPlayerResult,
  DayResult,
  PeriodPlayerResult,
  PeriodResult,
  PlayerId,
} from "./scoring"

const awardIds = [
  "streak-record",
  "monthly-champion",
  "missed-2",
  "missed-3",
  "missed-4",
  "week-champion",
  "high-volume-week",
  "weekly-loss-2",
  "weekly-loss-3",
  "weekly-loss-4",
] as const

export type AwardId = (typeof awardIds)[number]
type AwardEarn = { date: string; count: number }
export type AwardResult = {
  id: AwardId
  a: AwardEarn | null
  b: AwardEarn | null
}

export type StreakRecord = AwardEarn & { player: PlayerId }
type PeriodKind = "week" | "month"
const playerIds = ["a", "b"] as const

function emptyPeriodPlayer(): PeriodPlayerResult {
  return {
    raw: 0,
    effective: 0,
    points: 0,
    daysMet: 0,
    daysMissed: 0,
    daysWon: 0,
  }
}

function accumulatePlayerDay(
  totals: PeriodPlayerResult,
  day: DayPlayerResult,
  won: boolean
) {
  totals.raw += day.raw ?? 0
  totals.effective += day.effective ?? 0
  totals.points += day.points
  totals.daysMet += Number(day.status === "met")
  totals.daysMissed += Number(day.status === "missed")
  totals.daysWon += Number(won)
}

function endOfUtcMonth(start: string): string {
  const date = new Date(`${start}T00:00:00Z`)
  date.setUTCMonth(date.getUTCMonth() + 1, 0)
  return utcDate(date)
}

export function summarizePeriods(
  days: readonly DayResult[],
  config: ChallengeConfig,
  today: string,
  kind: PeriodKind
): PeriodResult[] {
  const periods = new Map<string, PeriodResult>()
  for (const day of days) {
    const calendarStart =
      kind === "week" ? startOfUtcWeek(day.date) : `${day.date.slice(0, 7)}-01`
    let period = periods.get(calendarStart)
    if (!period) {
      const calendarEnd =
        kind === "week"
          ? addUtcDays(calendarStart, 6)
          : endOfUtcMonth(calendarStart)
      const end = calendarEnd < config.END_DATE ? calendarEnd : config.END_DATE
      period = {
        start:
          calendarStart > config.START_DATE ? calendarStart : config.START_DATE,
        end,
        complete: end < today,
        dataComplete: true,
        a: emptyPeriodPlayer(),
        b: emptyPeriodPlayer(),
        winner: null,
      }
      periods.set(calendarStart, period)
    }

    period.dataComplete &&= day.a.raw !== null && day.b.raw !== null
    accumulatePlayerDay(period.a, day.a, day.winner === "a")
    accumulatePlayerDay(period.b, day.b, day.winner === "b")
  }

  const metric = kind === "week" ? "points" : "effective"
  return Array.from(periods.values(), (period) => {
    if (period.complete && period.dataComplete) {
      const a = period.a[metric]
      const b = period.b[metric]
      period.winner = a === b ? "draw" : a > b ? "a" : "b"
    }
    return period
  })
}

const missedAwards: Record<number, AwardId | undefined> = {
  2: "missed-2",
  3: "missed-3",
  4: "missed-4",
}

const weeklyLossAwards: Record<number, AwardId | undefined> = {
  2: "weekly-loss-2",
  3: "weekly-loss-3",
  4: "weekly-loss-4",
}

export function summarizeAwards({
  days,
  weeks,
  months,
  streakRecord,
}: {
  days: readonly DayResult[]
  weeks: readonly PeriodResult[]
  months: readonly PeriodResult[]
  streakRecord: StreakRecord | null
}): AwardResult[] {
  const awards: Record<PlayerId, Partial<Record<AwardId, AwardEarn>>> = {
    a: {},
    b: {},
  }
  function earn(id: AwardId, player: PlayerId, date: string) {
    const previous = awards[player][id]
    awards[player][id] = { date, count: (previous?.count ?? 0) + 1 }
  }

  if (streakRecord) {
    const { player, date, count } = streakRecord
    awards[player]["streak-record"] = { date, count }
  }

  for (const month of months) {
    if (month.winner === "a" || month.winner === "b") {
      earn("monthly-champion", month.winner, month.end)
    }
  }

  const consecutiveMisses = { a: 0, b: 0 }
  const daysByDate = new Map<string, DayResult>()
  for (const day of days) {
    daysByDate.set(day.date, day)
    for (const player of playerIds) {
      const { raw, status } = day[player]
      consecutiveMisses[player] =
        raw === 0 && status === "missed" ? consecutiveMisses[player] + 1 : 0
      const award = missedAwards[consecutiveMisses[player]]
      if (award) earn(award, player, day.date)
    }
  }

  const consecutiveLosses = { a: 0, b: 0 }
  for (const week of weeks) {
    if (!week.complete) continue

    const winner = week.winner
    if (winner === "a" || winner === "b") {
      earn("week-champion", winner, week.end)
      const loser = winner === "a" ? "b" : "a"
      consecutiveLosses[winner] = 0
      consecutiveLosses[loser] += 1
      const award = weeklyLossAwards[consecutiveLosses[loser]]
      if (award) earn(award, loser, week.end)
    } else {
      consecutiveLosses.a = 0
      consecutiveLosses.b = 0
    }

    const dates = datesBetween(week.start, week.end)
    if (dates.length === 7) {
      for (const player of playerIds) {
        if (
          dates.every((date) => (daysByDate.get(date)?.[player].raw ?? 0) >= 5)
        ) {
          earn("high-volume-week", player, week.end)
        }
      }
    }
  }

  return awardIds.map((id) => ({
    id,
    a: awards.a[id] ?? null,
    b: awards.b[id] ?? null,
  }))
}
