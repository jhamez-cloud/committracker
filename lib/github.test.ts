import { describe, expect, it, vi } from "vitest"
import type { ChallengeConfig } from "../config/challenge"
import { datesBetween } from "./challenge-dates"
import { loadChallenge } from "./github"
import type { ArchivedContribution } from "./scoring-archive"

const config: ChallengeConfig = {
  PLAYER_A: "alpha-user",
  PLAYER_B: "beta-user",
  START_DATE: "2026-12-06",
  END_DATE: "2026-12-10",
  DAILY_GOAL: 1,
  DAILY_CAP: 15,
  POINTS_FOR_GOAL: 1,
  POINTS_FOR_DAY_WIN: 1,
}

const longChallenge: ChallengeConfig = {
  ...config,
  START_DATE: "2024-02-28",
  END_DATE: "2025-03-01",
}

const now = new Date("2026-12-09T17:34:56.789-05:00")
const afterLongChallenge = new Date("2025-03-02T08:30:00Z")
const testToken = "test-only-token"

function user(login: string, days: [string, number | null][] = []) {
  return {
    login,
    avatarUrl: `https://avatars.githubusercontent.com/${login}`,
    contributionsCollection: {
      contributionCalendar: {
        totalContributions: days.reduce(
          (total, [, count]) => total + (count ?? 0),
          0
        ),
        weeks: [
          {
            contributionDays: days.map(([date, contributionCount]) => ({
              date,
              contributionCount,
            })),
          },
        ],
      },
    },
  }
}

function graphql(data: unknown, errors?: unknown[]) {
  return Response.json({ data, errors })
}

describe("GitHub challenge data", () => {
  it("archives only observed closed days and gives explicit GitHub counts precedence", async () => {
    const archive = {
      read: vi.fn(async (): Promise<ArchivedContribution[]> => [
        {
          date: "2026-12-06",
          player: "a",
          effective: 15,
          overflowRecoveryTarget: 40,
        },
        {
          date: "2026-12-07",
          player: "b",
          effective: 5,
          overflowRecoveryTarget: null,
        },
      ]),
      record: vi.fn(async () => undefined),
    }
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(
      graphql({
        a: user(config.PLAYER_A, [
          ["2026-12-06", 0],
          ["2026-12-07", 17],
        ]),
        b: user(config.PLAYER_B, [
          ["2026-12-06", 4],
          ["2026-12-09", 3],
        ]),
      })
    )

    const result = await loadChallenge({
      archive,
      config,
      fetcher,
      now,
      token: testToken,
    })

    expect(archive.read).toHaveBeenCalledWith("2026-12-06", "2026-12-08")
    expect(archive.record).toHaveBeenCalledWith(
      [
        {
          date: "2026-12-06",
          player: "a",
          effective: 0,
          overflowRecoveryTarget: null,
        },
        {
          date: "2026-12-06",
          player: "b",
          effective: 4,
          overflowRecoveryTarget: null,
        },
        {
          date: "2026-12-07",
          player: "a",
          effective: 15,
          overflowRecoveryTarget: 34,
        },
      ],
      now
    )
    expect(result.days[0].a.raw).toBe(0)
    expect(result.days[1].b.raw).toBe(5)
    expect(result.today?.b.raw).toBe(3)
  })

  it("replays exact scores, recovery, rounds, and awards after historical GitHub data is lost", async () => {
    const season = { ...config, END_DATE: "2026-12-20" }
    const afterSeason = new Date("2026-12-21T12:00:00Z")
    const dates = datesBetween(season.START_DATE, season.END_DATE)
    let saved: ArchivedContribution[] = []
    const archive = {
      read: vi.fn(async () => saved),
      record: vi.fn(async (entries: ArchivedContribution[]) => {
        saved = entries
      }),
    }
    const available = vi.fn<typeof fetch>().mockResolvedValue(
      graphql({
        a: user(
          config.PLAYER_A,
          dates.map((date, index) => [date, [20, 0, 40][index] ?? 7])
        ),
        b: user(
          config.PLAYER_B,
          dates.map((date) => [date, 0])
        ),
      })
    )
    const input = {
      archive,
      config: season,
      now: afterSeason,
      token: testToken,
    }
    const initial = await loadChallenge({ ...input, fetcher: available })
    const unavailable = vi
      .fn<typeof fetch>()
      .mockResolvedValue(new Response(null, { status: 503 }))
    const restored = await loadChallenge({ ...input, fetcher: unavailable })

    expect(initial.days[1].a.penaltyTarget).toBe(40)
    expect(initial.days[2].a.penaltyCleared).toBe(true)
    expect(restored.standingsComplete).toBe(true)
    expect(restored.leader).toBe(initial.leader)
    expect(restored.days).toEqual(initial.days)
    expect(restored.weeks).toEqual(initial.weeks)
    expect(restored.months).toEqual(initial.months)
    expect(restored.awards).toEqual(initial.awards)
    expect(
      restored.awards.find((award) => award.id === "week-champion")?.a?.count
    ).toBe(3)
    expect(
      restored.awards.find((award) => award.id === "hex-burst")?.a
    ).toEqual({
      date: "2026-12-08",
      count: 2,
    })
    expect(restored.errors).toHaveLength(1)
    expect(archive.record).toHaveBeenCalledTimes(1)
  })

  it("keeps GitHub scores available during an archive outage", async () => {
    const archive = {
      read: vi.fn().mockRejectedValue(new Error("database connection details")),
      record: vi
        .fn()
        .mockRejectedValue(new Error("database connection details")),
    }
    const fetcher = vi
      .fn<typeof fetch>()
      .mockResolvedValue(
        graphql({
          a: user(config.PLAYER_A, [["2026-12-06", 4]]),
          b: user(config.PLAYER_B),
        })
      )
    const result = await loadChallenge({
      archive,
      config,
      fetcher,
      now,
      token: testToken,
    })

    expect(result.days[0].winner).toBe("a")
    expect(result.errors).toEqual([
      "The historical scoring archive could not sync.",
    ])
  })

  it("queries both users from the start of the challenge through the exact current UTC time", async () => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(
      graphql({
        a: user("Alpha-User", [
          ["2026-12-05", 99],
          ["2026-12-06", 4],
          ["2026-12-10", 99],
        ]),
        b: user("beta-user", [["2026-12-09", 2]]),
      })
    )

    const result = await loadChallenge({
      config,
      token: testToken,
      now,
      fetcher,
    })

    expect(fetcher).toHaveBeenCalledTimes(1)
    const [url, request] = fetcher.mock.calls[0]
    expect(url).toBe("https://api.github.com/graphql")
    expect(request?.method).toBe("POST")
    expect(new Headers(request?.headers).get("authorization")).toBe(
      `Bearer ${testToken}`
    )
    const body = JSON.parse(String(request?.body))
    expect(body.variables).toEqual({
      a: config.PLAYER_A,
      b: config.PLAYER_B,
      from: "2026-12-06T00:00:00.000Z",
      to: "2026-12-09T22:34:56.789Z",
    })
    expect(body.query).toContain(
      "a: user(login: $a) { ...PlayerContributions }"
    )
    expect(body.query).toContain(
      "b: user(login: $b) { ...PlayerContributions }"
    )
    expect(body.query).toContain("fragment PlayerContributions on User")
    expect(body.query).toContain("totalContributions")
    expect(result.errors).toEqual([])
    expect(result.players.a).toMatchObject({
      login: "Alpha-User",
      avatarUrl: "https://avatars.githubusercontent.com/Alpha-User",
      totalRaw: 4,
    })
    expect(result.days.map(({ date, a, b }) => [date, a.raw, b.raw])).toEqual([
      ["2026-12-06", 4, 0],
      ["2026-12-07", 0, 0],
      ["2026-12-08", 0, 0],
      ["2026-12-09", 0, 2],
    ])
  })

  it("splits a long challenge into adjacent UTC ranges and stops at the final day's end", async () => {
    const fetcher = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(
        graphql({
          a: user("alpha-user", [
            ["2025-02-26", 4],
            ["2025-02-27", 99],
          ]),
          b: user("beta-user"),
        })
      )
      .mockResolvedValueOnce(
        graphql({
          a: user("alpha-user", [
            ["2025-02-26", 99],
            ["2025-02-27", 3],
            ["2025-03-01", 2],
            ["2025-03-02", 99],
          ]),
          b: user("beta-user"),
        })
      )

    const result = await loadChallenge({
      config: longChallenge,
      token: testToken,
      now: afterLongChallenge,
      fetcher,
    })

    expect(
      fetcher.mock.calls.map(
        ([, request]) => JSON.parse(String(request?.body)).variables
      )
    ).toEqual([
      {
        a: config.PLAYER_A,
        b: config.PLAYER_B,
        from: "2024-02-28T00:00:00.000Z",
        to: "2025-02-26T23:59:59.999Z",
      },
      {
        a: config.PLAYER_A,
        b: config.PLAYER_B,
        from: "2025-02-27T00:00:00.000Z",
        to: "2025-03-01T23:59:59.999Z",
      },
    ])
    expect(result.days.slice(-4).map(({ date, a }) => [date, a.raw])).toEqual([
      ["2025-02-26", 4],
      ["2025-02-27", 3],
      ["2025-02-28", 0],
      ["2025-03-01", 2],
    ])
    expect(result.players.a.totalRaw).toBe(9)
    expect(result.state).toBe("finished")
    expect(result.today).toBeNull()
  })

  it("keeps the other player's data when GitHub cannot find one user", async () => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(
      graphql({ a: null, b: user("beta-user", [["2026-12-06", 4]]) }, [
        {
          type: "NOT_FOUND",
          path: ["a"],
          message: `Private response ${testToken}`,
        },
      ])
    )

    const result = await loadChallenge({
      config,
      token: testToken,
      now,
      fetcher,
    })

    expect(result.errors).toEqual([
      "GitHub could not find the user alpha-user.",
    ])
    expect(JSON.stringify(result)).not.toContain(testToken)
    expect(result.standingsComplete).toBe(false)
    expect(result.days[0]).toMatchObject({
      a: { raw: null, effective: null, status: "unavailable" },
      b: { raw: 4, status: "met", points: 1 },
      winner: null,
    })
    expect(result.days[1].b.raw).toBe(0)
    expect(result.players.a.daysMissed).toBe(0)
    expect(result.players.b.totalRaw).toBe(4)
  })

  it("leaves a malformed contribution count unavailable and preserves its neighbors", async () => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(
      graphql({
        a: user("alpha-user", [
          ["2026-12-06", 2],
          ["2026-12-07", null],
          ["2026-12-09", 1],
        ]),
        b: user("beta-user"),
      })
    )

    const result = await loadChallenge({
      config,
      token: testToken,
      now,
      fetcher,
    })

    expect(result.errors).toEqual([
      "GitHub returned incomplete contribution data for alpha-user.",
    ])
    expect(result.days.map(({ a }) => a.raw)).toEqual([2, null, 0, 1])
    expect(result.days.map(({ b }) => b.raw)).toEqual([0, 0, 0, 0])
  })

  it("keeps known dates from another range when an upstream request fails", async () => {
    const fetcher = vi
      .fn<typeof fetch>()
      .mockRejectedValueOnce(new Error(`Private transport error ${testToken}`))
      .mockResolvedValueOnce(
        graphql({
          a: user("alpha-user", [["2025-02-27", 6]]),
          b: user("beta-user"),
        })
      )

    const result = await loadChallenge({
      config: longChallenge,
      token: testToken,
      now: afterLongChallenge,
      fetcher,
    })

    expect(fetcher).toHaveBeenCalledTimes(2)
    expect(result.errors).toEqual([
      "GitHub could not be reached for contribution data.",
    ])
    expect(JSON.stringify(result)).not.toContain(testToken)
    expect(result.days.slice(-4).map(({ a, b }) => [a.raw, b.raw])).toEqual([
      [null, null],
      [6, 0],
      [0, 0],
      [0, 0],
    ])
  })

  it("handles rate limits without sending the next chunk or exposing GitHub's body", async () => {
    const fetcher = vi
      .fn<typeof fetch>()
      .mockResolvedValue(
        Response.json(
          { message: `Rate limit for ${testToken}` },
          { status: 403, headers: { "x-ratelimit-remaining": "0" } }
        )
      )

    const result = await loadChallenge({
      config: longChallenge,
      token: testToken,
      now: afterLongChallenge,
      fetcher,
    })

    expect(fetcher).toHaveBeenCalledTimes(1)
    expect(result.errors).toEqual([
      "GitHub's contribution API rate limit was reached.",
    ])
    expect(JSON.stringify(result)).not.toContain(testToken)
    expect(
      result.days.every(({ a, b }) => a.raw === null && b.raw === null)
    ).toBe(true)
  })

  it("keeps a complete calendar when a GraphQL rate limit affects the other user", async () => {
    const fetcher = vi
      .fn<typeof fetch>()
      .mockResolvedValue(
        graphql({ a: user("alpha-user", [["2026-12-06", 5]]), b: null }, [
          { type: "RATE_LIMITED", path: ["b"] },
        ])
      )

    const result = await loadChallenge({
      config,
      token: testToken,
      now,
      fetcher,
    })

    expect(result.errors).toEqual([
      "GitHub's contribution API rate limit was reached.",
    ])
    expect(result.days.map(({ a, b }) => [a.raw, b.raw])).toEqual([
      [5, null],
      [0, null],
      [0, null],
      [0, null],
    ])
  })

  it("returns unavailable days without calling GitHub if the token is missing", async () => {
    const fetcher = vi.fn<typeof fetch>()

    const result = await loadChallenge({ config, now, fetcher })

    expect(fetcher).not.toHaveBeenCalled()
    expect(result.errors).toEqual([
      "GitHub contributions are unavailable because GITHUB_TOKEN is missing.",
    ])
    expect(result.days).toHaveLength(4)
    expect(result.today).toMatchObject({ a: { raw: null }, b: { raw: null } })
  })

  it("makes no requests before the start date", async () => {
    const fetcher = vi.fn<typeof fetch>()

    const result = await loadChallenge({
      config,
      token: testToken,
      now: new Date("2026-12-05T23:59:59.999Z"),
      fetcher,
    })

    expect(fetcher).not.toHaveBeenCalled()
    expect(result).toMatchObject({
      state: "upcoming",
      today: null,
      days: [],
      errors: [],
    })
  })
})
