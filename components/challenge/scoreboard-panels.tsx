import {
  CalendarCheck,
  CircleHelp,
  Flame,
  GitCommitHorizontal,
  Timer,
  Trophy,
} from "lucide-react"

import { DayResetCountdown } from "@/components/challenge/countdown"
import { displayCount, displayDate } from "@/components/challenge/format"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import type { ChallengeConfig } from "@/config/challenge"
import type {
  ChallengeResponse,
  DayPlayerResult,
  PlayerId,
} from "@/lib/scoring"

export const scoreboardPlayers = ["a", "b"] as const

type Names = Record<PlayerId, string>

const statusLabels: Record<DayPlayerResult["status"], string> = {
  met: "Met",
  pending: "Pending",
  missed: "Missed",
  unavailable: "Unavailable",
}

export function ScoreBand({
  data,
  loading,
  names,
}: {
  data: ChallengeResponse | null
  loading: boolean
  names: Names
}) {
  const winner =
    data?.standingsComplete && data.leader !== "draw" ? data.leader : null
  const finished = data?.state === "finished"
  const title = loading
    ? "Checking scores"
    : data?.state === "upcoming"
      ? "Upcoming challenge"
      : !data?.standingsComplete
        ? "Provisional standings"
        : winner
          ? names[winner] + (finished ? " wins" : " leads")
          : finished
            ? "Final draw"
            : "Level scores"
  const gap = data?.pointGap ?? 0
  const detail = !data?.standingsComplete
    ? "Waiting for both players’ activity"
    : data.state === "upcoming"
      ? "Begins " + displayDate(data.config.START_DATE)
      : gap > 0
        ? displayCount(gap) + (gap === 1 ? " point apart" : " points apart")
        : winner
          ? "Streak or contribution tie-break"
          : "Points, streaks, and totals tied"

  function player(id: PlayerId) {
    const result = data?.players[id]
    const visible =
      data?.state === "upcoming" ||
      data?.days.some((day) => day[id].raw !== null)
    return (
      <div className="challenge-score-player" key={id}>
        <div className="flex min-w-0 flex-col items-start justify-between gap-1.5 sm:flex-row sm:items-center sm:gap-4">
          <div className="flex max-w-full min-w-0 items-center gap-1.5 sm:gap-2.5">
            <Avatar
              className={
                id === "a"
                  ? "size-7 text-player-a sm:size-8"
                  : "size-7 text-player-b sm:size-8"
              }
            >
              {result?.avatarUrl ? (
                <AvatarImage src={result.avatarUrl} alt="" />
              ) : null}
              <AvatarFallback className="border bg-background/65 text-[0.68rem] font-semibold">
                {names[id].slice(0, 2).toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <a
              className="truncate text-[0.8rem] font-semibold underline-offset-4 hover:underline sm:text-sm"
              href={"https://github.com/" + encodeURIComponent(names[id])}
              title={names[id]}
            >
              {names[id]}
            </a>
          </div>
          <div className="flex shrink-0 items-baseline gap-1 sm:gap-1.5">
            {loading ? (
              <Skeleton className="h-8 w-8" />
            ) : (
              <strong className="text-2xl font-semibold tracking-tight tabular-nums sm:text-4xl">
                {displayCount(visible && result ? result.totalPoints : null)}
              </strong>
            )}
            <span className="text-[0.7rem] font-medium text-muted-foreground sm:text-xs">
              pts
            </span>
          </div>
        </div>
        <dl className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[0.7rem] text-muted-foreground sm:gap-x-4 sm:text-xs">
          <div className="flex items-center gap-1">
            <Flame className="size-3.5 text-gold" aria-hidden="true" />
            <dt>Streak</dt>
            <dd className="font-semibold text-foreground">
              {visible && result ? result.currentStreak + "d" : "—"}
            </dd>
          </div>
          <div className="flex items-center gap-1">
            <CalendarCheck className="size-3.5" aria-hidden="true" />
            <dt>Best</dt>
            <dd className="font-semibold text-foreground">
              {visible && result ? result.longestStreak + "d" : "—"}
            </dd>
          </div>
        </dl>
      </div>
    )
  }

  return (
    <section className="challenge-score-band" aria-label="Challenge standings">
      {player("a")}
      <div className="challenge-score-center">
        <Trophy className="size-4 text-gold sm:size-5" aria-hidden="true" />
        <h2 className="max-w-full truncate text-sm font-semibold sm:text-base">
          {title}
        </h2>
        {loading ? (
          <Skeleton className="h-3 w-24" />
        ) : (
          <p className="text-xs text-muted-foreground">{detail}</p>
        )}
      </div>
      {player("b")}
    </section>
  )
}

function ProgressRing({
  value,
  goal,
  id,
}: {
  value: number | null
  goal: number
  id: PlayerId
}) {
  const progress = value === null ? 0 : Math.min(1, value / Math.max(1, goal))
  return (
    <div
      className={
        "relative grid size-11 shrink-0 place-items-center " +
        (id === "a" ? "text-player-a" : "text-player-b")
      }
    >
      <svg
        className="absolute inset-0 -rotate-90"
        viewBox="0 0 44 44"
        aria-hidden="true"
      >
        <circle
          cx="22"
          cy="22"
          r="19.5"
          fill="none"
          stroke="var(--border)"
          strokeWidth="3"
        />
        {progress > 0 ? (
          <circle
            cx="22"
            cy="22"
            r="19.5"
            fill="none"
            pathLength="1"
            stroke="currentColor"
            strokeWidth="3"
            strokeLinecap="round"
            strokeDasharray={progress + " 1"}
          />
        ) : null}
      </svg>
      <span className="font-mono text-[0.65rem] font-semibold text-foreground tabular-nums">
        {value === null ? "—" : value + "/" + goal}
      </span>
    </div>
  )
}

export function TodayPanel({
  data,
  loading,
  config,
  names,
}: {
  data: ChallengeResponse | null
  loading: boolean
  config: ChallengeConfig
  names: Names
}) {
  const day = data?.today
  const message =
    data?.state === "finished"
      ? "The final scoring day has closed."
      : data?.state === "upcoming"
        ? "Scoring starts " + displayDate(config.START_DATE, true) + "."
        : "Daily progress will appear when GitHub syncs."

  return (
    <Card className="gap-3 rounded-xl border py-4">
      <CardHeader className="px-4">
        <CardTitle className="flex items-center gap-2 text-base">
          <GitCommitHorizontal
            className="size-5 text-primary"
            aria-hidden="true"
          />
          Today’s activity
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-2.5 px-4">
        {loading ? (
          <div className="space-y-2.5" aria-label="Loading today's activity">
            <Skeleton className="h-14 w-full" />
            <Skeleton className="h-14 w-full" />
          </div>
        ) : day ? (
          <>
            {scoreboardPlayers.map((id) => {
              const result = day[id]
              return (
                <div
                  key={id}
                  className="flex min-w-0 items-center gap-2.5 rounded-lg border bg-background/45 px-2.5 py-2"
                >
                  <ProgressRing
                    value={result.effective}
                    goal={config.DAILY_GOAL}
                    id={id}
                  />
                  <div className="min-w-0">
                    <p
                      className="truncate text-xs font-semibold"
                      title={names[id]}
                    >
                      {names[id]}
                    </p>
                    <Badge
                      className={
                        result.status === "met"
                          ? "mt-0.5 bg-success/15 text-success"
                          : "mt-0.5 text-muted-foreground"
                      }
                      variant="secondary"
                    >
                      {statusLabels[result.status]}
                    </Badge>
                    <span className="sr-only">
                      {result.effective === null
                        ? "Count unknown"
                        : result.effective +
                          " counted toward a goal of " +
                          config.DAILY_GOAL}
                    </span>
                  </div>
                </div>
              )
            })}
            <div className="flex items-center justify-between gap-2 pt-1 text-xs text-muted-foreground">
              <span className="flex items-center gap-1.5">
                <Timer className="size-3.5" aria-hidden="true" /> UTC reset
              </span>
              <DayResetCountdown date={day.date} />
            </div>
          </>
        ) : (
          <p className="text-sm text-muted-foreground">{message}</p>
        )}
      </CardContent>
    </Card>
  )
}

export function ChallengeRules({ config }: { config: ChallengeConfig }) {
  return (
    <Card className="gap-4 rounded-xl border py-4 sm:py-5">
      <CardHeader className="px-4 sm:px-5">
        <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
          <CircleHelp className="size-5 text-primary" aria-hidden="true" />{" "}
          Challenge rules
        </CardTitle>
      </CardHeader>
      <CardContent className="grid gap-4 px-4 sm:px-5 lg:grid-cols-[minmax(18rem,0.7fr)_1.3fr] lg:gap-8">
        <dl className="grid grid-cols-2 gap-2.5">
          {[
            { label: "Daily goal", value: config.DAILY_GOAL },
            { label: "Daily cap", value: config.DAILY_CAP },
            { label: "Goal points", value: config.POINTS_FOR_GOAL },
            { label: "Win bonus", value: config.POINTS_FOR_DAY_WIN },
          ].map(({ label, value }) => (
            <div
              className="flex min-w-0 flex-col rounded-lg border bg-background/40 p-2.5"
              key={label}
            >
              <dt className="text-xs text-muted-foreground">{label}</dt>
              <dd className="text-lg font-semibold tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>
        <ul className="list-disc space-y-1.5 ps-4 text-sm leading-relaxed text-muted-foreground">
          <li>
            Meet the goal to earn points. The higher capped count earns the win
            bonus. A tie earns no bonus.
          </li>
          <li>
            After a zero-contribution day closes, reach twice your last nonzero
            daily count on a later day. If you have no earlier contributions,
            the target is twice the daily goal.
          </li>
          <li>
            GitHub counts eligible default-branch commits, pull requests,
            issues, and reviews. Fork commits count when merged into an eligible
            upstream branch.
          </li>
          <li>
            Private contributions count when you include them on your GitHub
            profile. Commits need an email linked to your account.
          </li>
          <li>
            Final ties go to the longest streak, then total capped
            contributions. A remaining tie is a draw.
          </li>
        </ul>
      </CardContent>
    </Card>
  )
}
