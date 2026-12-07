import type { ChallengeConfig } from "../config/challenge"
import { datesBetween, utcDate } from "./challenge-dates"
import {
  summarizeAwards,
  summarizePeriods,
  type AwardResult,
  type StreakRecord,
} from "./challenge-records"

export type { AwardCategory, AwardId, AwardResult } from "./challenge-records"

export type PlayerId = "a" | "b"
export type ChallengeState = "upcoming" | "live" | "finished"
type Winner = PlayerId | "draw"

export type PlayerActivity = {
  login?: string
  avatarUrl?: string | null
  counts: ReadonlyMap<string, number>
  unavailableDates?: ReadonlySet<string>
}

export type DayPlayerResult = {
  raw: number | null
  effective: number | null
  status: "met" | "missed" | "pending" | "unavailable"
  points: number
  penaltyTarget: number | null
  penaltyCleared: boolean
}

export type DayResult = {
  date: string
  a: DayPlayerResult
  b: DayPlayerResult
  winner: Winner | null
}

export type PlayerResult = {
  login: string
  avatarUrl: string | null
  totalPoints: number
  currentStreak: number
  longestStreak: number
  daysMet: number
  daysMissed: number
  daysWon: number
  totalRaw: number
  totalEffective: number
  penaltyTarget: number | null
}

export type PeriodPlayerResult = {
  raw: number
  effective: number
  points: number
  daysMet: number
  daysMissed: number
  daysWon: number
}

export type PeriodResult = {
  start: string
  end: string
  complete: boolean
  dataComplete: boolean
  a: PeriodPlayerResult
  b: PeriodPlayerResult
  winner: Winner | null
}

export type ChallengeResponse = {
  config: ChallengeConfig
  generatedAt: string
  players: Record<PlayerId, PlayerResult>
  days: DayResult[]
  today: DayResult | null
  state: ChallengeState
  leader: Winner
  errors: string[]
  pointGap: number
  standingsComplete: boolean
  weeks: PeriodResult[]
  months: PeriodResult[]
  awards: AwardResult[]
}

type PlayerState = {
  result: PlayerResult
  longestStreakDate: string | null
  recentPositiveRaw: number | null
}

function createPlayer(
  activity: PlayerActivity,
  login: string,
  dailyGoal: number
): PlayerState {
  return {
    result: {
      login: activity.login ?? login,
      avatarUrl: activity.avatarUrl ?? null,
      totalPoints: 0,
      currentStreak: 0,
      longestStreak: 0,
      daysMet: 0,
      daysMissed: 0,
      daysWon: 0,
      totalRaw: 0,
      totalEffective: 0,
      penaltyTarget: null,
    },
    longestStreakDate: null,
    recentPositiveRaw: dailyGoal,
  }
}

function rawCount(activity: PlayerActivity, date: string): number | null {
  if (activity.unavailableDates?.has(date)) return null
  return activity.counts.get(date) ?? 0
}

function scorePlayerDay(
  raw: number | null,
  date: string,
  today: string,
  config: ChallengeConfig,
  player: PlayerState
): DayPlayerResult {
  const { result } = player

  if (raw === null) {
    result.currentStreak = 0
    player.recentPositiveRaw = null
    return {
      raw: null,
      effective: null,
      status: "unavailable",
      points: 0,
      penaltyTarget: result.penaltyTarget,
      penaltyCleared: false,
    }
  }

  const effective = Math.min(raw, config.DAILY_CAP)
  const goalMet = effective >= config.DAILY_GOAL
  const status = goalMet ? "met" : date === today ? "pending" : "missed"
  let penaltyCleared = false

  if (raw > 0) {
    player.recentPositiveRaw = raw
    if (result.penaltyTarget !== null && raw >= result.penaltyTarget) {
      result.penaltyTarget = null
      penaltyCleared = true
    }
  } else if (
    status === "missed" &&
    result.penaltyTarget === null &&
    player.recentPositiveRaw !== null
  ) {
    // A gap in the data can hide the most recent positive day.
    result.penaltyTarget = player.recentPositiveRaw * 2
  }

  if (goalMet) {
    result.daysMet += 1
    result.currentStreak += 1
    if (result.currentStreak > result.longestStreak) {
      result.longestStreak = result.currentStreak
      player.longestStreakDate = date
    }
  }
  if (status === "missed") {
    result.daysMissed += 1
    result.currentStreak = 0
  }

  result.totalRaw += raw
  result.totalEffective += effective

  return {
    raw,
    effective,
    status,
    points: goalMet ? config.POINTS_FOR_GOAL : 0,
    penaltyTarget: result.penaltyTarget,
    penaltyCleared,
  }
}

function higherScoringPlayer(a: number, b: number): PlayerId | null {
  if (a === b) return null
  return a > b ? "a" : "b"
}

function dayWinner(a: DayPlayerResult, b: DayPlayerResult): Winner | null {
  if (a.effective === null || b.effective === null) return null
  if (a.status !== "met" && b.status !== "met") return null
  return higherScoringPlayer(a.effective, b.effective) ?? "draw"
}

export function scoreChallenge({
  config,
  now,
  activity,
  errors = [],
}: {
  config: ChallengeConfig
  now: Date
  activity: Readonly<Record<PlayerId, PlayerActivity>>
  errors?: readonly string[]
}): ChallengeResponse {
  const today = utcDate(now)
  const state =
    today < config.START_DATE
      ? "upcoming"
      : today > config.END_DATE
        ? "finished"
        : "live"
  const players = {
    a: createPlayer(activity.a, config.PLAYER_A, config.DAILY_GOAL),
    b: createPlayer(activity.b, config.PLAYER_B, config.DAILY_GOAL),
  }
  const dates = datesBetween(
    config.START_DATE,
    today < config.END_DATE ? today : config.END_DATE
  )
  const days: DayResult[] = []
  for (const date of dates) {
    const a = scorePlayerDay(
      rawCount(activity.a, date),
      date,
      today,
      config,
      players.a
    )
    const b = scorePlayerDay(
      rawCount(activity.b, date),
      date,
      today,
      config,
      players.b
    )
    const winner = dayWinner(a, b)
    const day = { date, a, b, winner }
    if (winner === "a" || winner === "b") {
      day[winner].points += config.POINTS_FOR_DAY_WIN
      players[winner].result.daysWon += 1
    }
    players.a.result.totalPoints += a.points
    players.b.result.totalPoints += b.points
    days.push(day)
  }

  const a = players.a.result
  const b = players.b.result
  const standingsComplete = days.every(
    (day) => day.a.raw !== null && day.b.raw !== null
  )
  const longestStreakWinner = higherScoringPlayer(
    a.longestStreak,
    b.longestStreak
  )
  const leader =
    higherScoringPlayer(a.totalPoints, b.totalPoints) ??
    longestStreakWinner ??
    higherScoringPlayer(a.totalEffective, b.totalEffective) ??
    "draw"

  let streakRecord: StreakRecord | null = null
  if (standingsComplete && longestStreakWinner) {
    const holder = players[longestStreakWinner]
    if (holder.longestStreakDate) {
      streakRecord = {
        player: longestStreakWinner,
        date: holder.longestStreakDate,
        count: holder.result.longestStreak,
      }
    }
  }

  const weeks = summarizePeriods(days, config, today, "week")
  const months = summarizePeriods(days, config, today, "month")

  return {
    config,
    generatedAt: now.toISOString(),
    players: { a, b },
    days,
    today: state === "live" ? (days.at(-1) ?? null) : null,
    state,
    leader,
    errors: [...errors],
    pointGap: Math.abs(a.totalPoints - b.totalPoints),
    standingsComplete,
    weeks,
    months,
    awards: summarizeAwards({ days, weeks, months, streakRecord }),
  }
}
