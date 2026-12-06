"use client"

import { CalendarRange, ScanLine } from "lucide-react"
import { lazy, Suspense, useState } from "react"
import type { CSSProperties, ReactNode } from "react"

import { displayCount, displayDate } from "@/components/challenge/format"
import { scoreboardPlayers } from "@/components/challenge/scoreboard-panels"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import type { ChallengeResponse, PlayerId } from "@/lib/scoring"

function DetailFallback({ children }: { children?: ReactNode }) {
  return <div className="holo-details">{children}</div>
}

const HoloCard = lazy(() => import("@/components/HoloCard"))
const holoStyle = { "--hc-w": "100%" } as CSSProperties

export function ActivityDetails({
  data,
  selected,
  names,
  loading,
}: {
  data: ChallengeResponse | null
  selected: string
  names: Record<PlayerId, string>
  loading: boolean
}) {
  const [scope, setScope] = useState<"day" | "week">("day")
  const day = data?.days.find((entry) => entry.date === selected)
  const week = data?.weeks.find(
    (entry) => entry.start <= selected && selected <= entry.end
  )
  const period = scope === "day" ? day : week
  const periodDays =
    scope === "day"
      ? day
        ? [day]
        : []
      : (data?.days.filter(
          (entry) => week && entry.date >= week.start && entry.date <= week.end
        ) ?? [])
  const winner = period?.winner
  const date =
    scope === "day"
      ? displayDate(selected, true)
      : week
        ? displayDate(week.start) + " – " + displayDate(week.end)
        : "Week of " + displayDate(selected)

  const content = (
    <div
      className="flex h-full flex-col gap-2.5 p-3.5 min-[1020px]:gap-3 min-[1020px]:p-4"
      aria-live="polite"
    >
      <div className="flex flex-wrap items-center gap-1.5">
        <p className="flex-1 text-sm font-semibold min-[1020px]:text-base">
          {date}
        </p>
        {winner === "a" || winner === "b" ? (
          <Badge
            variant="secondary"
            className="max-w-full bg-gold/15 text-gold"
          >
            <span className="truncate">
              {names[winner]}{" "}
              {day?.date === data?.today?.date && scope === "day"
                ? "leads"
                : "wins"}
            </span>
          </Badge>
        ) : winner === "draw" ? (
          <Badge variant="secondary">Draw</Badge>
        ) : null}
      </div>
      {loading ? (
        <Skeleton className="h-28 w-full" />
      ) : period ? (
        <>
          <dl className="grid flex-1 grid-cols-2 gap-2 min-[1020px]:gap-2.5">
            {scoreboardPlayers.map((id) => {
              const checked = scope === "day" ? day?.[id] : null
              const player = data?.players[id]
              const hasHistory = data?.days.some(
                (entry) => entry[id].raw !== null
              )
              const hasPeriodData = periodDays.some(
                (entry) => entry[id].raw !== null
              )
              const totals = period[id]
              const recovery =
                scope === "day" ? checked?.penaltyTarget : player?.penaltyTarget
              return (
                <div
                  key={id}
                  className="flex min-w-0 flex-col gap-1 rounded-lg bg-background/60 p-2 min-[1020px]:justify-center min-[1020px]:gap-2 min-[1020px]:px-2.5 min-[1020px]:py-3"
                >
                  <dt
                    className={
                      "truncate text-xs font-semibold min-[1020px]:text-sm " +
                      (id === "a" ? "text-player-a" : "text-player-b")
                    }
                    title={names[id]}
                  >
                    {names[id]}
                  </dt>
                  <dd className="space-y-1.5 text-xs text-muted-foreground min-[1020px]:flex min-[1020px]:max-h-64 min-[1020px]:flex-1 min-[1020px]:flex-col min-[1020px]:justify-between min-[1020px]:gap-2 min-[1020px]:space-y-0 min-[1020px]:text-sm">
                    <span className="block text-lg leading-tight font-semibold text-foreground tabular-nums min-[1020px]:text-xl">
                      {displayCount(hasPeriodData ? totals.raw : null)}
                      <span className="ms-1 text-[0.62rem] font-normal text-muted-foreground min-[1020px]:text-[0.7rem]">
                        contrib.
                      </span>
                    </span>
                    <span className="block">
                      Points{" "}
                      <strong className="text-foreground">
                        {hasPeriodData ? totals.points : "—"}
                      </strong>
                    </span>
                    <span className="block">
                      Streak{" "}
                      <strong className="text-foreground">
                        {hasHistory ? player?.currentStreak + "d" : "—"}
                      </strong>
                    </span>
                    <span className="block">
                      Total{" "}
                      <strong className="text-foreground">
                        {displayCount(
                          hasHistory ? (player?.totalRaw ?? null) : null
                        )}
                      </strong>
                    </span>
                    <span className="block">
                      Recovery{" "}
                      <strong
                        className={recovery ? "text-gold" : "text-foreground"}
                      >
                        {checked?.penaltyCleared
                          ? "Cleared"
                          : (recovery ?? "—")}
                      </strong>
                    </span>
                  </dd>
                </div>
              )
            })}
          </dl>
          {scope === "week" && !week?.dataComplete ? (
            <p className="text-xs text-muted-foreground min-[1020px]:text-sm">
              Totals reflect synced days.
            </p>
          ) : null}
        </>
      ) : (
        <p className="text-sm text-muted-foreground">
          {data
            ? "There’s no scored activity in this period yet."
            : "Activity details need a successful sync."}
        </p>
      )}
    </div>
  )

  return (
    <section
      id="activity-details"
      aria-labelledby="activity-details-title"
      className="grid min-w-0 flex-1 grid-rows-[auto_1fr] gap-2.5 min-[1020px]:gap-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-1.5">
        <h2
          id="activity-details-title"
          className="flex items-center gap-1.5 text-sm font-semibold min-[1020px]:text-base"
        >
          <ScanLine className="size-4 text-primary" aria-hidden="true" />{" "}
          Activity details
        </h2>
        <div
          className="flex gap-1"
          role="group"
          aria-label="Activity detail period"
        >
          <Button
            type="button"
            size="sm"
            variant={scope === "day" ? "secondary" : "ghost"}
            aria-pressed={scope === "day"}
            onClick={() => setScope("day")}
          >
            Day
          </Button>
          <Button
            type="button"
            size="sm"
            variant={scope === "week" ? "secondary" : "ghost"}
            aria-pressed={scope === "week"}
            onClick={() => setScope("week")}
          >
            <CalendarRange aria-hidden="true" /> Week
          </Button>
        </div>
      </div>
      {period && !loading ? (
        <Suspense fallback={<DetailFallback>{content}</DetailFallback>}>
          <HoloCard
            preset="swirl"
            idle={false}
            shadow={false}
            tiltMax={3}
            hoverScale={1}
            intensity={0.2}
            glare={0.15}
            frame={2}
            foilColor="#7edcf6"
            className="holo-details"
            style={holoStyle}
          >
            {content}
          </HoloCard>
        </Suspense>
      ) : (
        <DetailFallback>{content}</DetailFallback>
      )}
    </section>
  )
}
