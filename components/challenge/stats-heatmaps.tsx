import { useState, type KeyboardEvent } from "react"
import { ChevronLeft, ChevronRight } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  addUtcDays,
  datesBetween,
  startOfUtcWeek,
  utcDate,
} from "@/lib/challenge-dates"
import type {
  ChallengeResponse,
  DayPlayerResult,
  DayResult,
  PlayerId,
} from "@/lib/scoring"

const playerIds = ["a", "b"] as const
const weekLabels = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
const monthAndYear = new Intl.DateTimeFormat("en-US", {
  month: "short",
  year: "numeric",
  timeZone: "UTC",
})
const monthName = new Intl.DateTimeFormat("en-US", {
  month: "short",
  timeZone: "UTC",
})
const dayName = new Intl.DateTimeFormat("en-US", {
  weekday: "short",
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
})
const number = new Intl.NumberFormat("en-US")

const levels = ["0", "1", "2–4", "5–9", "10+"]
const heatColors = {
  a: [
    "bg-muted",
    "bg-player-a/30",
    "bg-player-a/50",
    "bg-player-a/75",
    "bg-player-a",
  ],
  b: [
    "bg-muted",
    "bg-player-b/30",
    "bg-player-b/50",
    "bg-player-b/75",
    "bg-player-b",
  ],
}
const tile = "rounded-[0.2rem] border"
const noDataTile =
  "border-border bg-[repeating-linear-gradient(135deg,transparent_0px,transparent_3px,var(--border)_3px,var(--border)_4px)]"
const futureTile = "border-dashed border-border bg-background/50"
const keyMove: Partial<Record<string, number>> = {
  ArrowUp: -1,
  ArrowDown: 1,
  ArrowLeft: -7,
  ArrowRight: 7,
}

type HeatmapRange = {
  start: string
  end: string
  months: string[]
  label: string
}

function toDate(isoDate: string) {
  return new Date(`${isoDate}T00:00:00Z`)
}

function shiftMonth(isoDate: string, amount: number) {
  const date = toDate(isoDate)
  date.setUTCMonth(date.getUTCMonth() + amount, 1)
  return utcDate(date)
}

function makeRanges(start: string, end: string) {
  const ranges: HeatmapRange[] = []
  for (
    let firstMonth = `${start.slice(0, 7)}-01`;
    firstMonth <= end;
    firstMonth = shiftMonth(firstMonth, 3)
  ) {
    const naturalEnd = addUtcDays(shiftMonth(firstMonth, 3), -1)
    const visibleEnd = naturalEnd < end ? naturalEnd : end
    const months = [
      firstMonth,
      shiftMonth(firstMonth, 1),
      shiftMonth(firstMonth, 2),
    ].filter((month) => month <= visibleEnd)
    ranges.push({
      start: firstMonth > start ? firstMonth : start,
      end: visibleEnd,
      months,
      label: monthAndYear.formatRange(
        toDate(firstMonth),
        toDate(months[months.length - 1])
      ),
    })
  }
  return ranges
}

function intensity(count: number) {
  if (count >= 10) return 4
  if (count >= 5) return 3
  if (count >= 2) return 2
  return count
}

function daySummary(day?: DayPlayerResult) {
  if (!day) return "Upcoming"
  if (day.raw === null || day.effective === null)
    return "GitHub activity unavailable"
  return `${number.format(day.raw)} raw · ${number.format(day.effective)} effective`
}

function ContributionMap({
  id,
  login,
  range,
  daysByDate,
  selectedDate,
  onSelect,
}: {
  id: PlayerId
  login: string
  range: HeatmapRange
  daysByDate: Map<string, DayResult>
  selectedDate: string
  onSelect: (date: string) => void
}) {
  const gridStart = startOfUtcWeek(range.start)
  const dates = datesBetween(
    gridStart,
    addUtcDays(startOfUtcWeek(range.end), 6)
  )
  const monthColumns = range.months.map((month) => {
    const firstVisibleDay = month < range.start ? range.start : month
    return dates.indexOf(startOfUtcWeek(firstVisibleDay)) / 7 + 2
  })
  // A partial first month can start in the same or adjacent week.
  const staggerFirstMonth =
    monthColumns.length > 1 && monthColumns[1] - monthColumns[0] <= 1

  function onDayKey(event: KeyboardEvent<HTMLButtonElement>, date: string) {
    const movement = keyMove[event.key]
    if (movement === undefined && event.key !== "Home" && event.key !== "End")
      return

    const next =
      movement === undefined
        ? event.key === "Home"
          ? range.start
          : range.end
        : addUtcDays(date, movement)
    const bounded =
      next < range.start ? range.start : next > range.end ? range.end : next
    event.preventDefault()
    onSelect(bounded)
    document.getElementById(`contributions-${id}-${bounded}`)?.focus()
  }

  return (
    <div
      role="group"
      aria-label={`${login} contribution heatmap`}
      aria-describedby="contribution-keys"
      className="min-w-0"
    >
      <h3
        className={`mb-3 flex items-center gap-2 text-sm font-semibold [overflow-wrap:anywhere] ${id === "a" ? "text-player-a" : "text-player-b"}`}
      >
        <span
          className="size-2 shrink-0 rounded-full bg-current"
          aria-hidden="true"
        />
        {login}
      </h3>
      <div
        className="grid gap-1"
        style={{
          gridTemplateColumns: `1.75rem repeat(${dates.length / 7}, minmax(0, 1.375rem))`,
        }}
      >
        <div
          aria-hidden="true"
          className="col-span-full row-start-1 grid grid-cols-subgrid pb-0.5"
        >
          {range.months.map((month, index) => (
            <span
              key={month}
              style={{
                gridColumn: monthColumns[index],
                gridRow: staggerFirstMonth && index > 0 ? 2 : 1,
              }}
              className="w-max text-[0.6875rem] leading-4 text-muted-foreground"
            >
              {monthName.format(toDate(month))}
            </span>
          ))}
        </div>
        {weekLabels.map((label, index) => (
          <span
            key={label}
            aria-hidden="true"
            style={{ gridRow: index + 2 }}
            className="col-start-1 self-center text-[0.625rem] leading-none text-muted-foreground"
          >
            {label}
          </span>
        ))}
        {dates.map((date, index) => {
          const position = {
            gridColumn: Math.floor(index / 7) + 2,
            gridRow: (index % 7) + 2,
          }
          if (date < range.start || date > range.end)
            return (
              <span
                key={date}
                aria-hidden="true"
                style={position}
                className="aspect-square w-full"
              />
            )

          const day = daysByDate.get(date)?.[id]
          const isSelected = selectedDate === date
          const title = `${dayName.format(toDate(date))}, ${daySummary(day)}`
          const color = !day
            ? futureTile
            : day.raw === null
              ? noDataTile
              : `border-transparent ${heatColors[id][intensity(day.raw)]}`
          return (
            <button
              key={date}
              id={`contributions-${id}-${date}`}
              type="button"
              tabIndex={isSelected ? 0 : -1}
              title={title}
              aria-label={title}
              aria-pressed={isSelected}
              style={position}
              onClick={() => onSelect(date)}
              onKeyDown={(event) => onDayKey(event, date)}
              className={`aspect-square w-full min-w-0 self-center ring-offset-1 ring-offset-card outline-none hover:ring-1 hover:ring-foreground focus-visible:ring-2 focus-visible:ring-ring aria-pressed:not-focus-visible:ring-1 aria-pressed:not-focus-visible:ring-foreground ${tile} ${color}`}
            />
          )
        })}
      </div>
    </div>
  )
}

export function StatsHeatmaps({ data }: { data: ChallengeResponse }) {
  const [selection, setSelection] = useState<{
    rangeStart: string
    date: string
  } | null>(null)
  const ranges = makeRanges(data.config.START_DATE, data.config.END_DATE)
  const today = data.generatedAt.slice(0, 10)
  const latest = data.days.at(-1)?.date ?? data.config.START_DATE
  const range =
    ranges.find((item) => item.start === selection?.rangeStart) ??
    ranges.find((item) => item.start <= latest && latest <= item.end) ??
    ranges[0]
  const defaultDate = (item: HeatmapRange) =>
    today < item.start ? item.start : today > item.end ? item.end : today
  const selectedDate =
    selection?.rangeStart === range.start ? selection.date : defaultDate(range)
  const daysByDate = new Map(data.days.map((day) => [day.date, day]))
  const selectedDay = daysByDate.get(selectedDate)
  const selectDate = (date: string) =>
    setSelection({ rangeStart: range.start, date })

  return (
    <Card className="min-w-0 gap-0 rounded-xl border border-border p-0 shadow-none ring-0">
      <div className="flex flex-wrap items-start justify-between gap-3 px-4 pt-5 pb-5 sm:px-6">
        <div className="space-y-1">
          <h2 className="text-lg font-semibold tracking-tight">
            Contribution heatmaps
          </h2>
          <p className="text-sm text-muted-foreground">
            Select a UTC date to see both players’ totals.
          </p>
          <p id="contribution-keys" className="sr-only">
            Use the arrow keys to move by day or week, or Home and End to jump
            to the edges of this date range.
          </p>
        </div>
        <Select
          value={range.start}
          onValueChange={(value) => {
            const nextRange = ranges.find((item) => item.start === value)
            if (nextRange)
              setSelection({ rangeStart: value, date: defaultDate(nextRange) })
          }}
        >
          <SelectTrigger
            aria-label="Heatmap date range"
            className="min-h-9 max-w-full"
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {ranges.map((item) => (
              <SelectItem key={item.start} value={item.start}>
                {item.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="grid gap-6 px-4 pb-5 sm:px-6 md:grid-cols-2 md:gap-8">
        {playerIds.map((id) => (
          <ContributionMap
            key={id}
            id={id}
            login={data.players[id].login}
            range={range}
            daysByDate={daysByDate}
            selectedDate={selectedDate}
            onSelect={selectDate}
          />
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-border/70 px-4 py-3 text-xs text-muted-foreground sm:px-6">
        <span>Raw contributions</span>
        <ul
          className="flex flex-wrap items-center gap-x-2.5 gap-y-1"
          aria-label="Daily contribution scale"
        >
          {levels.map((level, index) => (
            <li key={level} className="flex items-center gap-1">
              <span
                className={`grid size-3 grid-rows-2 overflow-hidden border-transparent ${tile}`}
                aria-hidden="true"
              >
                <span className={heatColors.a[index]} />
                <span className={heatColors.b[index]} />
              </span>
              {level}
            </li>
          ))}
        </ul>
        <span className="flex items-center gap-1.5">
          <span aria-hidden="true" className={`size-3 ${tile} ${noDataTile}`} />
          Unavailable
        </span>
        <span className="flex items-center gap-1.5">
          <span aria-hidden="true" className={`size-3 ${tile} ${futureTile}`} />
          Upcoming
        </span>
      </div>
      <div className="grid gap-x-4 gap-y-2 border-t border-border/70 bg-muted/20 px-4 py-2 text-xs sm:grid-cols-2 sm:items-center sm:px-6 sm:text-sm lg:grid-cols-[auto_minmax(0,1fr)_minmax(0,1fr)]">
        <div className="-ml-2 flex items-center gap-1 sm:col-span-2 lg:col-span-1">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-9"
            aria-label="Previous day"
            disabled={selectedDate === range.start}
            onClick={() => selectDate(addUtcDays(selectedDate, -1))}
          >
            <ChevronLeft aria-hidden="true" />
          </Button>
          <time
            dateTime={selectedDate}
            className="font-semibold tabular-nums"
            aria-live="polite"
          >
            {dayName.format(toDate(selectedDate))}
          </time>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-9"
            aria-label="Next day"
            disabled={selectedDate === range.end}
            onClick={() => selectDate(addUtcDays(selectedDate, 1))}
          >
            <ChevronRight aria-hidden="true" />
          </Button>
        </div>
        {playerIds.map((id) => (
          <div
            key={id}
            className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1"
          >
            <span
              className={`font-medium [overflow-wrap:anywhere] ${id === "a" ? "text-player-a" : "text-player-b"}`}
            >
              {data.players[id].login}
            </span>
            <span className="text-muted-foreground tabular-nums">
              {daySummary(selectedDay?.[id])}
            </span>
          </div>
        ))}
      </div>
    </Card>
  )
}
