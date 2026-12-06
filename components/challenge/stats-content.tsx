"use client"

import { BarChart3 } from "lucide-react"

import { useChallenge } from "@/components/challenge/provider"
import { StatsHeatmaps } from "@/components/challenge/stats-heatmaps"
import { StatsPeriods } from "@/components/challenge/stats-periods"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Card } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import type { ChallengeResponse, PlayerId, PlayerResult } from "@/lib/scoring"

const playerIds = ["a", "b"] as const
const number = new Intl.NumberFormat("en-US")
const startDate = new Intl.DateTimeFormat("en-US", {
  dateStyle: "long",
  timeZone: "UTC",
})

const metrics = [
  { label: "Points", key: "totalPoints" },
  { label: "Raw contributions", key: "totalRaw" },
  { label: "Effective contributions", key: "totalEffective" },
  { label: "Days won", key: "daysWon" },
  { label: "Goal days", key: "daysMet" },
  { label: "Missed days", key: "daysMissed" },
  { label: "Current streak", key: "currentStreak" },
  { label: "Longest streak", key: "longestStreak" },
] as const satisfies readonly { label: string; key: keyof PlayerResult }[]

function streakMayBeLonger(data: ChallengeResponse, id: PlayerId) {
  for (let index = data.days.length - 1; index >= 0; index--) {
    const { status } = data.days[index][id]
    if (status === "missed") return false
    if (status === "unavailable") return true
  }
  return false
}

function PlayerComparison({ data }: { data: ChallengeResponse }) {
  const recorded = {
    a: data.days.some((day) => day.a.raw !== null),
    b: data.days.some((day) => day.b.raw !== null),
  }
  const uncertainStreak = {
    a: streakMayBeLonger(data, "a"),
    b: streakMayBeLonger(data, "b"),
  }
  const canCompareDays = data.days.some(
    (day) => day.a.raw !== null && day.b.raw !== null
  )

  return (
    <Card className="min-w-0 gap-0 overflow-hidden rounded-xl border border-border p-0 shadow-none ring-0">
      <div className="space-y-1 px-4 pt-5 pb-4 sm:px-6">
        <h2 className="text-lg font-semibold tracking-tight">
          Player comparison
        </h2>
        <p className="text-sm text-muted-foreground">
          Challenge totals through the latest sync.
        </p>
      </div>
      <table className="w-full table-fixed text-sm lg:grow">
        <caption className="sr-only">Challenge totals for both players</caption>
        <thead className="border-y border-border/70 bg-muted/45">
          <tr>
            <th
              scope="col"
              className="w-[38%] py-3 pl-4 text-left text-xs font-medium text-muted-foreground sm:pl-6"
            >
              Metric
            </th>
            {playerIds.map((id) => {
              const player = data.players[id]
              return (
                <th
                  key={id}
                  scope="col"
                  className="px-1 py-2 text-left last:pr-4 sm:last:pr-6"
                >
                  <div
                    className={`flex min-w-0 items-center gap-1.5 ${id === "a" ? "text-player-a" : "text-player-b"}`}
                  >
                    <Avatar className="hidden size-6 shrink-0 xl:inline-flex">
                      {player.avatarUrl && (
                        <AvatarImage src={player.avatarUrl} alt="" />
                      )}
                      <AvatarFallback
                        className={`text-[0.65rem] text-inherit ${id === "a" ? "bg-player-a/15" : "bg-player-b/15"}`}
                      >
                        {player.login.slice(0, 2).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <span
                      className="min-w-0 text-xs font-semibold wrap-anywhere"
                      title={player.login}
                    >
                      {player.login}
                    </span>
                  </div>
                </th>
              )
            })}
          </tr>
        </thead>
        <tbody className="divide-y divide-border/60">
          {metrics.map(({ label, key }) => (
            <tr key={key}>
              <th
                scope="row"
                className="py-1.5 pr-2 pl-4 text-left leading-snug font-medium text-muted-foreground sm:py-2.5 sm:pl-6"
              >
                {label}
              </th>
              {playerIds.map((id) => {
                const value = data.players[id][key]
                const unknown =
                  !recorded[id] || (key === "daysWon" && !canCompareDays)
                const currentStreakUnknown =
                  key === "currentStreak" && uncertainStreak[id]
                return (
                  <td
                    key={id}
                    className={`px-1 py-1.5 pl-2 tabular-nums last:pr-4 sm:py-2.5 sm:last:pr-6 ${key === "totalPoints" ? "font-bold" : "font-medium"}`}
                  >
                    {unknown || (currentStreakUnknown && value === 0) ? (
                      <>
                        <span
                          aria-hidden="true"
                          className="text-muted-foreground"
                        >
                          —
                        </span>
                        <span className="sr-only">Unavailable</span>
                      </>
                    ) : (
                      <>
                        {currentStreakUnknown && (
                          <span aria-label="At least">≥ </span>
                        )}
                        {number.format(value)}
                        {(key === "currentStreak" ||
                          key === "longestStreak") && (
                          <span className="ml-1 text-xs font-normal text-muted-foreground">
                            {value === 1 ? "day" : "days"}
                          </span>
                        )}
                      </>
                    )}
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="border-t border-border/70 px-4 py-3 text-xs leading-relaxed text-muted-foreground sm:px-6">
        Effective contributions count up to {data.config.DAILY_CAP} per UTC day.
      </p>
    </Card>
  )
}

export function StatsContent() {
  const { data, loading } = useChallenge()

  return (
    <div className="space-y-6 sm:space-y-8">
      <header className="space-y-2">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
          Stats
        </h1>
      </header>

      {loading && !data && (
        <div aria-busy="true" className="grid gap-4 lg:grid-cols-2">
          <span role="status" className="sr-only">
            Loading challenge statistics
          </span>
          <Skeleton className="h-72 rounded-xl motion-reduce:animate-none" />
          <Skeleton className="h-72 rounded-xl motion-reduce:animate-none" />
          <Skeleton className="h-56 rounded-xl motion-reduce:animate-none lg:col-span-2" />
        </div>
      )}

      {!loading && !data && (
        <Card className="items-center gap-3 rounded-xl border border-border px-6 py-14 text-center shadow-none ring-0">
          <BarChart3
            aria-hidden="true"
            className="size-7 text-muted-foreground"
          />
          <h2 className="text-lg font-semibold">Statistics are unavailable</h2>
          <p className="text-sm text-muted-foreground">
            Refresh the challenge to try loading the latest activity.
          </p>
        </Card>
      )}

      {data && (
        <>
          {data.state === "upcoming" && (
            <p className="rounded-xl border border-border bg-card px-4 py-3 text-sm text-muted-foreground sm:px-5">
              Tracking starts{" "}
              {startDate.format(
                new Date(`${data.config.START_DATE}T00:00:00Z`)
              )}{" "}
              (UTC).
            </p>
          )}
          {!data.standingsComplete && (
            <p className="rounded-xl border border-gold/30 bg-gold/5 px-4 py-3 text-sm text-gold sm:px-5">
              Some GitHub activity is missing. The totals and streaks shown use
              the available days.
            </p>
          )}
          <div className="grid min-w-0 gap-4 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:gap-5">
            <PlayerComparison data={data} />
            <StatsPeriods data={data} />
          </div>
          <StatsHeatmaps data={data} />
        </>
      )}
    </div>
  )
}
