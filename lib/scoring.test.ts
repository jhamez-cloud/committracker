import { describe, expect, it } from "vitest"
import { challengeConfig, type ChallengeConfig } from "../config/challenge"
import {
  addUtcDays,
  datesBetween,
  startOfUtcWeek,
  utcDate,
} from "./challenge-dates"
import {
  scoreChallenge,
  type AwardId,
  type ChallengeResponse,
  type PlayerActivity,
} from "./scoring"

const start = challengeConfig.START_DATE

function countsByDay(counts: number[], firstDay = start): Map<string, number> {
  return new Map(
    counts.map((count, index) => [addUtcDays(firstDay, index), count])
  )
}

function score(
  date: string,
  a: number[] = [],
  b: number[] = [],
  overrides: Partial<ChallengeConfig> = {}
) {
  const config = { ...challengeConfig, ...overrides }
  return scoreChallenge({
    config,
    now: new Date(`${date}T00:00:00Z`),
    activity: {
      a: { counts: countsByDay(a, config.START_DATE) },
      b: { counts: countsByDay(b, config.START_DATE) },
    },
  })
}

function award(result: ChallengeResponse, id: AwardId) {
  return result.awards.find((entry) => entry.id === id)
}

describe("UTC dates", () => {
  it("uses UTC boundaries, includes both ends, and starts weeks on Monday", () => {
    expect(utcDate(new Date("2026-12-06T00:30:00+01:00"))).toBe("2026-12-05")
    expect(datesBetween("2026-12-30", "2027-01-01")).toEqual([
      "2026-12-30",
      "2026-12-31",
      "2027-01-01",
    ])
    expect(datesBetween("2027-01-02", "2027-01-01")).toEqual([])
    expect(startOfUtcWeek("2027-01-03")).toBe("2026-12-28")
    expect(startOfUtcWeek("2027-01-04")).toBe("2027-01-04")
  })
})

describe("daily scoring", () => {
  it("awards goal points at exactly the goal and no win when both fall below it", () => {
    const result = score("2026-12-08", [3, 2], [2, 1], {
      DAILY_GOAL: 3,
      POINTS_FOR_GOAL: 4,
      POINTS_FOR_DAY_WIN: 2,
    })
    expect(result.days[0]).toMatchObject({
      a: { status: "met", points: 6 },
      b: { status: "missed", points: 0 },
      winner: "a",
    })
    expect(result.days[1]).toMatchObject({
      a: { status: "missed", points: 0 },
      b: { status: "missed", points: 0 },
      winner: null,
    })
  })

  it("uses capped counts for the win bonus and keeps raw counts visible", () => {
    const result = score("2026-12-08", [50, 50], [15, 14])
    expect(result.days[0]).toMatchObject({
      a: { raw: 50, effective: 15, points: 1 },
      b: { raw: 15, effective: 15, points: 1 },
      winner: "draw",
    })
    expect(result.days[1]).toMatchObject({
      a: { raw: 50, effective: 15, points: 2 },
      b: { raw: 14, effective: 14, points: 1 },
      winner: "a",
    })
    expect(result.players.a).toMatchObject({
      totalRaw: 100,
      totalEffective: 30,
      daysWon: 1,
    })
  })

  it("uses the effective count to check the daily goal", () => {
    const result = score(start, [50], [0], { DAILY_GOAL: 16 })
    expect(result.today).toMatchObject({
      a: { raw: 50, effective: 15, status: "pending", points: 0 },
      winner: null,
    })
  })

  it("gives one commit the win if only that player meets the goal", () => {
    const result = score(start, [1])
    expect(result.today).toMatchObject({
      a: { raw: 1, effective: 1, status: "met", points: 2 },
      b: { raw: 0, effective: 0, status: "pending", points: 0 },
      winner: "a",
    })
  })

  it("fills known gaps with zeros and lets a pending day preserve the streak", () => {
    const result = score("2026-12-08", [1, 1])
    expect(result.days.map((day) => day.date)).toEqual([
      start,
      "2026-12-07",
      "2026-12-08",
    ])
    expect(result.today?.a).toMatchObject({
      raw: 0,
      status: "pending",
      penaltyTarget: null,
    })
    expect(result.players.a).toMatchObject({
      currentStreak: 2,
      longestStreak: 2,
      daysMissed: 0,
    })

    const nextDay = score("2026-12-09", [1, 1])
    expect(nextDay.days[2].a).toMatchObject({ raw: 0, status: "missed" })
    expect(nextDay.players.a).toMatchObject({
      currentStreak: 0,
      longestStreak: 2,
      daysMissed: 1,
    })
  })

  it("scores only the inclusive challenge window and finalizes the last day after midnight", () => {
    const end = "2026-12-08"
    expect(score("2026-12-05", [7], [], { END_DATE: end })).toMatchObject({
      state: "upcoming",
      days: [],
      today: null,
    })
    expect(score(start, [7, 9], [], { END_DATE: end })).toMatchObject({
      state: "live",
      days: [{ date: start }],
      today: { date: start },
    })
    expect(score(end, [7], [], { END_DATE: end })).toMatchObject({
      state: "live",
      today: { date: end, a: { status: "pending" } },
    })
    const finished = score("2026-12-09", [7, 1, 0, 9], [], { END_DATE: end })
    expect(finished).toMatchObject({ state: "finished", today: null })
    expect(finished.days.at(-1)).toMatchObject({
      date: end,
      a: { status: "missed" },
    })
    expect(finished.players.a.totalRaw).toBe(8)
  })
})

describe("standings", () => {
  it("ranks by points before longest streak and total effective count", () => {
    const result = score("2026-12-10", [2, 2, 0, 1], [1, 1, 15])
    expect(result.players).toMatchObject({
      a: { totalPoints: 6, longestStreak: 2, totalEffective: 5 },
      b: { totalPoints: 4, longestStreak: 3, totalEffective: 17 },
    })
    expect(result).toMatchObject({ leader: "a", pointGap: 2 })
  })

  it("breaks point ties by longest streak even when the opponent has more commits", () => {
    const result = score("2026-12-11", [2, 2], [0, 0, 15, 0, 15])
    expect(result.players).toMatchObject({
      a: { totalPoints: 4, longestStreak: 2, totalEffective: 4 },
      b: { totalPoints: 4, longestStreak: 1, totalEffective: 30 },
    })
    expect(result).toMatchObject({ leader: "a", pointGap: 0 })
  })

  it("uses total effective counts after equal points and streak and draws if all three tie", () => {
    const result = score("2026-12-08", [2], [0, 50])
    expect(result.players).toMatchObject({
      a: { totalPoints: 2, longestStreak: 1, totalEffective: 2 },
      b: { totalPoints: 2, longestStreak: 1, totalEffective: 15 },
    })
    expect(result.leader).toBe("b")
    expect(score("2026-12-08", [15], [0, 50]).leader).toBe("draw")
  })
})

describe("recovery targets", () => {
  it("uses twice the latest positive raw day and keeps the target through more misses", () => {
    const result = score("2026-12-13", [50, 0, 2, 0, 99, 100, 0])
    expect(result.days.map((day) => day.a.penaltyTarget)).toEqual([
      null,
      100,
      100,
      100,
      100,
      null,
      200,
      200,
    ])
    expect(result.days[2].a).toMatchObject({
      status: "met",
      points: 2,
      penaltyCleared: false,
    })
    expect(result.days[5].a).toMatchObject({
      status: "met",
      effective: 15,
      penaltyCleared: true,
    })
    expect(result.players.a.penaltyTarget).toBe(200)
  })

  it("starts from twice the goal before any activity and does not penalize a positive miss", () => {
    const result = score("2026-12-10", [1, 0, 2], [0], { DAILY_GOAL: 3 })
    expect(result.days[0].a).toMatchObject({
      status: "missed",
      penaltyTarget: null,
    })
    expect(result.days[1].a).toMatchObject({
      status: "missed",
      penaltyTarget: 2,
    })
    expect(result.days[2].a).toMatchObject({
      status: "missed",
      penaltyCleared: true,
    })
    expect(result.days[0].b.penaltyTarget).toBe(6)
  })
})

describe("completed rounds and awards", () => {
  it("clips round dates and ranks a week by points and a month by effective count", () => {
    const result = score("2027-01-01", [2, 1, 1], [0, 0, 0, 50])
    expect(result.weeks.slice(0, 2)).toMatchObject([
      { start, end: start, complete: true, winner: "a" },
      {
        start: "2026-12-07",
        end: "2026-12-13",
        complete: true,
        dataComplete: true,
        a: {
          raw: 2,
          effective: 2,
          points: 4,
          daysMet: 2,
          daysMissed: 5,
          daysWon: 2,
        },
        b: {
          raw: 50,
          effective: 15,
          points: 2,
          daysMet: 1,
          daysMissed: 6,
          daysWon: 1,
        },
        winner: "a",
      },
    ])
    expect(result.weeks.at(-1)).toMatchObject({
      start: "2026-12-28",
      end: "2027-01-03",
      complete: false,
      winner: null,
    })
    expect(result.months[0]).toMatchObject({
      start,
      end: "2026-12-31",
      complete: true,
      winner: "b",
    })
    expect(award(result, "weekly-loss-2")?.b).toEqual({
      date: "2026-12-13",
      count: 1,
    })
    expect(award(result, "monthly-champion")?.b).toEqual({
      date: "2026-12-31",
      count: 1,
    })
  })

  it("allows a clipped closing round to award its champion after the last challenge day", () => {
    const result = score("2026-12-31", [6, 6, 6, 6], [], {
      START_DATE: "2026-12-27",
      END_DATE: "2026-12-30",
    })
    expect(result.weeks.at(-1)).toMatchObject({
      start: "2026-12-28",
      end: "2026-12-30",
      complete: true,
      winner: "a",
    })
    expect(result.months[0]).toMatchObject({
      end: "2026-12-30",
      complete: true,
      winner: "a",
    })
    expect(award(result, "week-champion")?.a).toEqual({
      date: "2026-12-30",
      count: 2,
    })
    expect(award(result, "high-volume-week")?.a).toBeNull()
  })

  it("awards only the outright streak record holder and updates the holder on a new record", () => {
    const a = [1, 1]
    const b = [0, 0, 1, 1, 1]
    expect(award(score("2026-12-08", a, b), "streak-record")).toMatchObject({
      a: { date: "2026-12-07", count: 2 },
      b: null,
    })
    expect(award(score("2026-12-09", a, b), "streak-record")).toMatchObject({
      a: null,
      b: null,
    })
    expect(award(score("2026-12-10", a, b), "streak-record")).toMatchObject({
      a: null,
      b: { date: "2026-12-10", count: 3 },
    })
  })

  it("earns each missed-day threshold once per run and counts later runs separately", () => {
    const result = score("2026-12-16", [0, 0, 0, 0, 0, 1, 0, 0, 0, 1])
    expect(award(result, "missed-2")?.a).toEqual({
      count: 2,
      date: "2026-12-13",
    })
    expect(award(result, "missed-3")?.a).toEqual({
      count: 2,
      date: "2026-12-14",
    })
    expect(award(result, "missed-4")?.a).toEqual({
      count: 1,
      date: "2026-12-09",
    })
  })

  it.each([
    [6, [null, null, null]],
    [7, [{ count: 1, date: addUtcDays(start, 6) }, null, null]],
    [14, [{ count: 1, date: addUtcDays(start, 6) }, null, null]],
    [
      15,
      [
        { count: 1, date: addUtcDays(start, 6) },
        { count: 1, date: addUtcDays(start, 14) },
        null,
      ],
    ],
    [
      29,
      [
        { count: 1, date: addUtcDays(start, 6) },
        { count: 1, date: addUtcDays(start, 14) },
        null,
      ],
    ],
    [
      30,
      [
        { count: 1, date: addUtcDays(start, 6) },
        { count: 1, date: addUtcDays(start, 14) },
        { count: 1, date: addUtcDays(start, 29) },
      ],
    ],
    [
      35,
      [
        { count: 1, date: addUtcDays(start, 6) },
        { count: 1, date: addUtcDays(start, 14) },
        { count: 1, date: addUtcDays(start, 29) },
      ],
    ],
  ])("earns streak tiers on day %i of one run", (dayCount, expected) => {
    const result = score(
      addUtcDays(start, dayCount - 1),
      Array<number>(dayCount).fill(1)
    )
    expect([
      award(result, "streak-bronze")?.a ?? null,
      award(result, "streak-silver")?.a ?? null,
      award(result, "streak-gold")?.a ?? null,
    ]).toEqual(expected)
  })

  it("counts streak tiers once per run and updates dates on later qualifying runs", () => {
    const firstRun = Array<number>(30).fill(1)
    const secondRun = Array<number>(15).fill(1)
    const result = score(
      addUtcDays(start, 46),
      [...firstRun, 0, ...secondRun, 0]
    )

    expect(award(result, "streak-bronze")?.a).toEqual({
      count: 2,
      date: addUtcDays(start, 37),
    })
    expect(award(result, "streak-silver")?.a).toEqual({
      count: 2,
      date: addUtcDays(start, 45),
    })
    expect(award(result, "streak-gold")?.a).toEqual({
      count: 1,
      date: addUtcDays(start, 29),
    })
  })

  it("preserves a streak through the pending current day without repeating a tier", () => {
    const dayCount = 8
    const result = score(
      addUtcDays(start, dayCount - 1),
      [...Array<number>(7).fill(1), 0]
    )

    expect(result.days.at(-1)?.a.status).toBe("pending")
    expect(result.players.a.currentStreak).toBe(7)
    expect(award(result, "streak-bronze")?.a).toEqual({
      count: 1,
      date: addUtcDays(start, 6),
    })
  })

  it("breaks verified streaks at unavailable dates and leaves hidden tiers unconfirmed", () => {
    const firstDay = start
    const unknownDay = addUtcDays(start, 6)
    const result = scoreChallenge({
      config: challengeConfig,
      now: new Date(`${addUtcDays(start, 7)}T00:00:00Z`),
      activity: {
        a: {
          counts: countsByDay([1, 1, 1, 1, 1, 1, 1, 1], firstDay),
          unavailableDates: new Set([unknownDay]),
        },
        b: { counts: new Map() },
      },
    })

    expect(result.standingsComplete).toBe(false)
    expect(result.players.a.currentStreak).toBe(1)
    expect(award(result, "streak-bronze")?.a).toBeNull()
    expect(award(result, "streak-silver")?.a).toBeNull()
  })

  it("counts weekly titles, full weeks of at least five raw each day, and consecutive losses", () => {
    const a = Array<number>(34).fill(5).concat(4)
    const result = score("2027-01-11", a, [], { START_DATE: "2026-12-07" })
    expect(award(result, "week-champion")?.a).toEqual({
      date: "2027-01-10",
      count: 5,
    })
    expect(award(result, "high-volume-week")?.a).toEqual({
      date: "2027-01-03",
      count: 4,
    })
    expect(award(result, "weekly-loss-2")?.b).toEqual({
      date: "2026-12-20",
      count: 1,
    })
    expect(award(result, "weekly-loss-3")?.b).toEqual({
      date: "2026-12-27",
      count: 1,
    })
    expect(award(result, "weekly-loss-4")?.b).toEqual({
      date: "2027-01-03",
      count: 1,
    })
    expect(award(result, "streak-record")?.a).toEqual({
      date: "2027-01-10",
      count: 35,
    })
  })

  it.each(["draw", "unavailable"] as const)(
    "breaks loss streaks on a %s week",
    (caseName) => {
      const firstDay = "2026-12-07"
      const a: PlayerActivity = {
        counts: new Map([
          [firstDay, 1],
          ["2026-12-14", 1],
          ["2026-12-28", 1],
          ["2027-01-04", 1],
        ]),
      }
      const b: PlayerActivity = { counts: new Map() }
      if (caseName === "unavailable")
        b.unavailableDates = new Set(["2026-12-21"])

      const result = scoreChallenge({
        config: { ...challengeConfig, START_DATE: firstDay },
        now: new Date("2027-01-11T00:00:00Z"),
        activity: { a, b },
      })

      expect(result.weeks[2].winner).toBe(caseName === "draw" ? "draw" : null)
      expect(award(result, "weekly-loss-2")?.b).toEqual({
        date: "2027-01-10",
        count: 2,
      })
      expect(award(result, "weekly-loss-3")?.b).toBeNull()
    }
  )
})

describe("contribution awards", () => {
  it.each([
    ["64-bit-architect", 64],
    ["century-script", 100],
    ["ascii-artisan", 128],
    ["8-bit-veteran", 256],
    ["half-kilo-hacker", 500],
    ["1kb-committer", 1_024],
    ["buffer-boss", 2_048],
    ["page-frame", 4_096],
    ["core-maintainer", 5_000],
    ["8kb-overclock", 8_192],
    ["root-access", 10_000],
  ] as const)("earns %s once at %i uncapped contributions", (id, threshold) => {
    const below = threshold - 1
    const firstDay = score(start, [below], [below])
    expect(award(firstDay, id)).toEqual({
      id,
      category: "contribution-milestones",
      a: null,
      b: null,
    })

    const lastDay = addUtcDays(start, 2)
    const result = score(lastDay, [below, 1, 5], [below, 0, 1])
    expect(award(result, id)).toMatchObject({
      a: { date: addUtcDays(start, 1), count: 1 },
      b: { date: lastDay, count: 1 },
    })
  })

  it.each([
    ["hex-burst", 16],
    ["double-word", 32],
    ["thread-ripper", 64],
  ] as const)("%s stacks at %i contributions per day", (id, threshold) => {
    const below = threshold - 1
    const lastDay = addUtcDays(start, 3)
    const result = score(
      lastDay,
      [below, threshold, below, threshold + 1],
      [below, 0, threshold, below]
    )

    expect(award(result, id)).toEqual({
      id,
      category: "daily-bursts",
      a: { date: lastDay, count: 2 },
      b: { date: addUtcDays(start, 2), count: 1 },
    })
  })

  it("earns every qualifying burst tier on the current day", () => {
    const result = score(start, [64])

    for (const id of ["hex-burst", "double-word", "thread-ripper"] as const) {
      expect(award(result, id)?.a).toEqual({ date: start, count: 1 })
    }
  })

  it("uses known counts within the scored challenge dates", () => {
    const today = addUtcDays(start, 2)
    const result = scoreChallenge({
      config: challengeConfig,
      now: new Date(`${today}T12:00:00Z`),
      activity: {
        a: {
          counts: countsByDay([1_000, 60, 64, 4, 100], addUtcDays(start, -1)),
          unavailableDates: new Set([addUtcDays(start, 1)]),
        },
        b: { counts: new Map() },
      },
    })

    expect(award(result, "64-bit-architect")?.a).toEqual({
      date: today,
      count: 1,
    })
    expect(award(result, "century-script")?.a).toBeNull()
    expect(award(result, "hex-burst")?.a).toEqual({ date: start, count: 1 })
    expect(award(result, "thread-ripper")?.a).toBeNull()
  })
})

describe("incomplete GitHub data", () => {
  it("shows partial scores without a day win, inferred streak, or speculative recovery target", () => {
    const result = scoreChallenge({
      config: challengeConfig,
      now: new Date("2026-12-10T00:00:00Z"),
      activity: {
        a: {
          counts: countsByDay([6, 50, 0, 2]),
          unavailableDates: new Set(["2026-12-07", "2026-12-10"]),
        },
        b: { counts: countsByDay([1, 15]) },
      },
      errors: ["Partial GitHub response"],
    })

    expect(result).toMatchObject({
      standingsComplete: false,
      errors: ["Partial GitHub response"],
    })
    expect(result.days[1]).toMatchObject({
      a: {
        raw: null,
        effective: null,
        status: "unavailable",
        penaltyTarget: null,
        points: 0,
      },
      b: { status: "met", points: 1 },
      winner: null,
    })
    expect(result.days[2].a).toMatchObject({
      status: "missed",
      penaltyTarget: null,
    })
    expect(result.today?.a.status).toBe("unavailable")
    expect(result.players.a).toMatchObject({
      totalRaw: 8,
      currentStreak: 0,
      longestStreak: 1,
      daysMissed: 1,
    })
    expect(result.weeks[1]).toMatchObject({ dataComplete: false, winner: null })
    expect(result.months[0]).toMatchObject({
      dataComplete: false,
      winner: null,
    })
    expect(award(result, "streak-record")).toMatchObject({ a: null, b: null })
    expect(award(result, "missed-2")?.a).toBeNull()
  })
})
