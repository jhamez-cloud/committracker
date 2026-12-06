import { useState } from "react"
import { ChevronLeft, ChevronRight, Trophy } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import type { ChallengeResponse, PeriodResult } from "@/lib/scoring"

const playerIds = ["a", "b"] as const
const periodsPerPage = 5
const number = new Intl.NumberFormat("en-US")
const compactNumber = new Intl.NumberFormat("en-US", { notation: "compact" })
const chartDate = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  timeZone: "UTC",
})
const chartMonth = new Intl.DateTimeFormat("en-US", {
  month: "short",
  timeZone: "UTC",
})
const fullDate = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
})

const chartMetrics = {
  points: "Points",
  raw: "Raw contributions",
  effective: "Effective contributions",
} as const
type Metric = keyof typeof chartMetrics
type GroupBy = "weeks" | "months"

const periodMetrics = [
  ["points", "Points"],
  ["raw", "Raw contributions"],
  ["effective", "Effective contributions"],
  ["daysWon", "Days won"],
  ["daysMet", "Goal days"],
  ["daysMissed", "Missed days"],
] as const

function toDate(date: string) {
  return new Date(`${date}T00:00:00Z`)
}

function periodDate(period: PeriodResult) {
  return fullDate.formatRange(toDate(period.start), toDate(period.end))
}

function getPeriodCoverage(data: ChallengeResponse, period: PeriodResult) {
  const days = data.days.filter(
    (day) => day.date >= period.start && day.date <= period.end
  )
  return {
    a: days.some((day) => day.a.raw !== null),
    b: days.some((day) => day.b.raw !== null),
    both: days.some((day) => day.a.raw !== null && day.b.raw !== null),
  }
}

function PeriodDetails({
  data,
  period,
  groupBy,
}: {
  data: ChallengeResponse
  period: PeriodResult
  groupBy: GroupBy
}) {
  const recorded = getPeriodCoverage(data, period)
  const winner =
    period.winner === "a" || period.winner === "b"
      ? data.players[period.winner].login
      : null

  return (
    <div className="border-t border-border/70 bg-muted/20 px-4 py-4 sm:px-6 lg:mt-auto">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
        <h3 className="min-w-0 text-sm font-semibold">{periodDate(period)}</h3>
        {!period.dataComplete ? (
          <Badge
            variant="outline"
            className="border-gold/35 bg-gold/5 text-gold"
          >
            Partial data
          </Badge>
        ) : !period.complete ? (
          <Badge
            variant="outline"
            className="border-border bg-muted/50 text-muted-foreground"
          >
            In progress
          </Badge>
        ) : winner ? (
          <Badge
            variant="outline"
            className="max-w-full gap-1 border-gold/35 bg-gold/5 text-gold"
          >
            <Trophy className="size-3.5 shrink-0" aria-hidden="true" />
            <span className="min-w-0 truncate">{winner} won</span>
          </Badge>
        ) : (
          <Badge
            variant="outline"
            className="border-border bg-muted/50 text-muted-foreground"
          >
            Tie
          </Badge>
        )}
      </div>
      <table className="w-full table-fixed text-xs sm:text-sm">
        <caption className="sr-only">Totals for {periodDate(period)}</caption>
        <thead>
          <tr className="border-b border-border/60">
            <th
              scope="col"
              className="w-[42%] pb-2 text-left font-medium text-muted-foreground"
            >
              Metric
            </th>
            {playerIds.map((id) => (
              <th
                key={id}
                scope="col"
                className={`truncate pb-2 pl-2 text-right font-semibold ${id === "a" ? "text-player-a" : "text-player-b"}`}
                title={data.players[id].login}
              >
                {data.players[id].login}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {periodMetrics.map(([key, label]) => (
            <tr key={key}>
              <th
                scope="row"
                className="py-1 text-left font-normal text-muted-foreground first:pt-1.5"
              >
                {label}
              </th>
              {playerIds.map((id) => (
                <td
                  key={id}
                  className="py-1 pl-2 text-right font-medium tabular-nums"
                >
                  {recorded[id] && (key !== "daysWon" || recorded.both) ? (
                    number.format(period[id][key])
                  ) : (
                    <>
                      <span aria-hidden="true">—</span>
                      <span className="sr-only">Unavailable</span>
                    </>
                  )}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-2 border-t border-border/60 pt-2 text-xs text-muted-foreground">
        {groupBy === "weeks"
          ? "Weekly winners are decided by points."
          : "Monthly winners are decided by effective contributions."}
      </p>
    </div>
  )
}

export function StatsPeriods({ data }: { data: ChallengeResponse }) {
  const [groupBy, setGroupBy] = useState<GroupBy>("weeks")
  const [metric, setMetric] = useState<Metric>("points")
  const [selection, setSelection] = useState<Partial<Record<GroupBy, string>>>(
    {}
  )

  const periods = data[groupBy]
  const selected =
    periods.find((period) => period.start === selection[groupBy]) ??
    periods.at(-1)
  const selectedIndex = selected ? periods.indexOf(selected) : 0
  const pagesFromLatest = Math.max(
    0,
    Math.floor((periods.length - 1 - selectedIndex) / periodsPerPage)
  )
  const endIndex = periods.length - pagesFromLatest * periodsPerPage
  const startIndex = Math.max(0, endIndex - periodsPerPage)
  const visible = periods.slice(startIndex, endIndex)
  const maximum = Math.max(
    0,
    ...visible.flatMap((period) => playerIds.map((id) => period[id][metric]))
  )
  const scale = Math.max(4, Math.ceil(maximum / 4) * 4)
  const ticks = [scale, scale * 0.75, scale * 0.5, scale * 0.25, 0]
  const selectPeriod = (period: PeriodResult) =>
    setSelection((current) => ({ ...current, [groupBy]: period.start }))

  return (
    <Card className="min-w-0 gap-0 overflow-hidden rounded-xl border border-border p-0 shadow-none ring-0">
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-3 px-4 pt-5 pb-4 sm:px-6">
        <div className="space-y-1">
          <h2 className="text-lg font-semibold tracking-tight">
            Period comparison
          </h2>
          <p className="text-sm text-muted-foreground">
            Compare weekly or monthly totals.
          </p>
        </div>
        <div className="flex max-w-full flex-wrap gap-2 rounded-md">
          <Select
            value={groupBy}
            onValueChange={(value) => setGroupBy(value as GroupBy)}
          >
            <SelectTrigger aria-label="Group by" className="min-h-9">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="weeks">Weeks</SelectItem>
              <SelectItem value="months">Months</SelectItem>
            </SelectContent>
          </Select>
          <Select
            value={metric}
            onValueChange={(value) => setMetric(value as Metric)}
          >
            <SelectTrigger aria-label="Chart metric" className="min-h-9">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {Object.entries(chartMetrics).map(([key, label]) => (
                <SelectItem key={key} value={key}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {selected ? (
        <>
          <figure className="px-4 pb-4 sm:px-6">
            <figcaption className="mb-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
              {playerIds.map((id) => (
                <span
                  key={id}
                  className="flex min-w-0 items-center gap-1.5 text-muted-foreground"
                >
                  <span
                    className={`size-2 shrink-0 rounded-[0.125rem] ${id === "a" ? "bg-player-a" : "bg-player-b"}`}
                    aria-hidden="true"
                  />
                  <span className="[overflow-wrap:anywhere]">
                    {data.players[id].login}
                  </span>
                </span>
              ))}
              <span className="sr-only">
                Select a period to see its totals.
              </span>
            </figcaption>
            <div className="grid grid-cols-[2rem_minmax(0,1fr)]">
              <div
                aria-hidden="true"
                className="flex h-30 flex-col justify-between pr-2 text-right text-[0.625rem] leading-3 text-muted-foreground tabular-nums"
              >
                {ticks.map((tick) => (
                  <span key={tick}>{compactNumber.format(tick)}</span>
                ))}
              </div>
              <div className="relative min-w-0">
                <div
                  className="pointer-events-none absolute inset-x-0 top-1.5 flex h-27 flex-col justify-between"
                  aria-hidden="true"
                >
                  {ticks.map((tick) => (
                    <span key={tick} className="border-t border-border/75" />
                  ))}
                </div>
                <div
                  className="relative grid"
                  style={{
                    gridTemplateColumns: `repeat(${visible.length}, minmax(0, 1fr))`,
                  }}
                >
                  {visible.map((period) => {
                    const recorded = getPeriodCoverage(data, period)
                    const isSelected = period.start === selected.start
                    const readableValues = playerIds
                      .map(
                        (id) =>
                          `${data.players[id].login} ${recorded[id] ? number.format(period[id][metric]) : "unavailable"}`
                      )
                      .join(", ")
                    return (
                      <button
                        key={period.start}
                        type="button"
                        aria-pressed={isSelected}
                        aria-label={`${periodDate(period)}, ${chartMetrics[metric].toLowerCase()}, ${readableValues}${period.dataComplete ? "" : ", partial data"}`}
                        onClick={() => selectPeriod(period)}
                        className="group min-w-0 rounded-md outline-none hover:bg-muted/55 focus-visible:ring-2 focus-visible:ring-ring aria-pressed:bg-muted/35"
                      >
                        <span
                          className="flex h-30 items-end justify-center gap-1.5 px-1 pt-1.5 pb-1.5"
                          aria-hidden="true"
                        >
                          {playerIds.map((id) => (
                            <span
                              key={id}
                              className={`w-[28%] max-w-8 rounded-t-sm motion-safe:transition-[height,opacity] motion-safe:duration-200 ${id === "a" ? "bg-player-a" : "bg-player-b"} ${isSelected ? "opacity-100" : "opacity-65 group-hover:opacity-100"}`}
                              style={{
                                height: `${(period[id][metric] / scale) * 100}%`,
                              }}
                            />
                          ))}
                        </span>
                        <span
                          aria-hidden="true"
                          className={`mx-auto block min-w-0 truncate px-1 pb-1.5 text-center text-[0.625rem] leading-4 sm:text-xs ${isSelected ? "font-semibold text-foreground" : "text-muted-foreground"}`}
                        >
                          {(groupBy === "weeks"
                            ? chartDate
                            : chartMonth
                          ).format(toDate(period.start))}
                        </span>
                      </button>
                    )
                  })}
                </div>
              </div>
            </div>
            {periods.length > periodsPerPage && (
              <div className="mt-2 flex flex-wrap items-center justify-end gap-2">
                <span className="mr-auto text-xs text-muted-foreground">
                  {chartDate.formatRange(
                    toDate(visible[0].start),
                    toDate(visible[visible.length - 1].end)
                  )}
                </span>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  aria-label={`Earlier ${groupBy}`}
                  disabled={startIndex === 0}
                  onClick={() => selectPeriod(periods[startIndex - 1])}
                  className="size-9"
                >
                  <ChevronLeft aria-hidden="true" />
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  aria-label={`Later ${groupBy}`}
                  disabled={endIndex === periods.length}
                  onClick={() => selectPeriod(periods[endIndex])}
                  className="size-9"
                >
                  <ChevronRight aria-hidden="true" />
                </Button>
              </div>
            )}
          </figure>
          <PeriodDetails data={data} period={selected} groupBy={groupBy} />
        </>
      ) : (
        <p className="mx-4 mb-5 rounded-lg border border-dashed border-border px-4 py-10 text-center text-sm text-muted-foreground sm:mx-6 lg:grid lg:grow lg:place-items-center">
          Period totals appear after the challenge starts.
        </p>
      )}
    </Card>
  )
}
