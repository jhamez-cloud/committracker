"use client"

import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  List,
  Trophy,
} from "lucide-react"
import { useMemo, useState, type ReactNode } from "react"

import {
  displayCount,
  displayDate,
  displayMonth,
  monthOffset,
} from "@/components/challenge/format"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import type { ChallengeConfig } from "@/config/challenge"
import { addUtcDays, datesBetween, startOfUtcWeek } from "@/lib/challenge-dates"
import type { DayResult, PlayerId } from "@/lib/scoring"

const weekdays = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
]
const playerIds = ["a", "b"] as const
const compactCounts = new Intl.NumberFormat("en-US", {
  notation: "compact",
  maximumFractionDigits: 0,
})

type CalendarProps = {
  config: ChallengeConfig
  days: DayResult[]
  today: string | null
  selected: string
  month: string
  selectMonth: (month: string) => void
  selectDay: (date: string) => void
  names: Record<PlayerId, string>
}

function CalendarCounts({ day }: { day: DayResult | undefined }) {
  return (
    <span className="calendar-counts" aria-hidden="true">
      {playerIds.map((id) => {
        const count = day?.[id]
        const winner = day?.winner === id
        return (
          <span
            key={id}
            className="calendar-count"
            data-player={id}
            data-status={count?.status ?? "unavailable"}
            data-winner={winner ? "" : undefined}
          >
            {winner ? (
              <Trophy
                className="calendar-winner-mark size-3"
                aria-hidden="true"
              />
            ) : null}
            {count?.raw == null ? "—" : compactCounts.format(count.raw)}
          </span>
        )
      })}
    </span>
  )
}

function DailyTimeline({
  month,
  days,
  names,
  selected,
  selectDay,
}: Pick<CalendarProps, "month" | "days" | "names" | "selected" | "selectDay">) {
  const entries = days.filter((day) => day.date.startsWith(month)).toReversed()
  if (entries.length === 0) {
    return (
      <p className="rounded-lg border p-4 text-sm text-muted-foreground">
        There are no scored days in {displayMonth(month)} yet.
      </p>
    )
  }

  return (
    <ol
      className="space-y-1.5"
      aria-label={"Daily activity for " + displayMonth(month)}
    >
      {entries.map((day) => (
        <li key={day.date}>
          <Button
            variant="ghost"
            size={null}
            className="grid h-auto w-full min-w-0 grid-cols-[minmax(3rem,0.7fr)_1fr_1fr] justify-items-start gap-2 rounded-lg border border-border bg-background/55 px-2 py-2.5 text-left whitespace-normal aria-pressed:border-primary sm:px-3"
            aria-pressed={day.date === selected}
            aria-controls="activity-details"
            onClick={() => selectDay(day.date)}
          >
            <time
              className="text-xs font-semibold sm:text-sm"
              dateTime={day.date}
            >
              {displayDate(day.date)}
            </time>
            {playerIds.map((id) => {
              const result = day[id]
              const status =
                result.status === "unavailable"
                  ? "Unavailable"
                  : result.status === "met"
                    ? "Met"
                    : result.status === "missed"
                      ? "Missed"
                      : "Pending"
              return (
                <span
                  key={id}
                  className="flex min-w-0 flex-wrap items-center gap-1.5"
                >
                  <span className="sr-only">{names[id]}</span>
                  <span
                    className={
                      id === "a"
                        ? "font-semibold text-player-a tabular-nums"
                        : "font-semibold text-player-b tabular-nums"
                    }
                  >
                    {displayCount(result.raw)}
                  </span>
                  {day.winner === id ? (
                    <Trophy
                      className="size-3.5 text-gold"
                      aria-label="Day winner"
                      role="img"
                    />
                  ) : null}
                  <Badge
                    variant="secondary"
                    className={
                      result.status === "met"
                        ? "bg-success/10 text-success"
                        : result.status === "missed"
                          ? "bg-destructive/10 text-destructive"
                          : "text-muted-foreground"
                    }
                  >
                    {status}
                  </Badge>
                </span>
              )
            })}
          </Button>
        </li>
      ))}
    </ol>
  )
}

export function ChallengeCalendar({
  config,
  days,
  today,
  selected,
  month,
  selectMonth,
  selectDay,
  names,
}: CalendarProps) {
  const [view, setView] = useState<"calendar" | "timeline">("calendar")
  const firstMonth = config.START_DATE.slice(0, 7)
  const lastMonth = config.END_DATE.slice(0, 7)
  const months = useMemo(() => {
    const choices: string[] = []
    for (let key = firstMonth; key <= lastMonth; key = monthOffset(key, 1))
      choices.push(key)
    return choices
  }, [firstMonth, lastMonth])
  const results = useMemo(
    () => new Map(days.map((day) => [day.date, day])),
    [days]
  )
  const last = addUtcDays(monthOffset(month, 1) + "-01", -1)
  const dates = datesBetween(
    startOfUtcWeek(month + "-01"),
    addUtcDays(startOfUtcWeek(last), 6)
  )

  return (
    <Card
      id="challenge-calendar"
      data-view={view}
      className="min-w-0 gap-3 rounded-xl border py-4"
    >
      <CardHeader className="gap-3 px-3.5 sm:px-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <CardTitle className="flex items-center gap-2 text-base font-semibold sm:text-lg">
            <CalendarDays className="size-5 text-primary" aria-hidden="true" />{" "}
            Contribution calendar
          </CardTitle>
          <div className="flex items-center gap-1.5">
            <Button
              variant="outline"
              size="icon"
              aria-label="Previous month"
              disabled={month === firstMonth}
              onClick={() => selectMonth(monthOffset(month, -1))}
            >
              <ChevronLeft aria-hidden="true" />
            </Button>
            <Select value={month} onValueChange={selectMonth}>
              <SelectTrigger aria-label="Calendar month" className="min-w-36">
                <SelectValue placeholder={displayMonth(month)} />
              </SelectTrigger>
              <SelectContent>
                {months.map((key) => (
                  <SelectItem key={key} value={key}>
                    {displayMonth(key)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button
              variant="outline"
              size="icon"
              aria-label="Next month"
              disabled={month === lastMonth}
              onClick={() => selectMonth(monthOffset(month, 1))}
            >
              <ChevronRight aria-hidden="true" />
            </Button>
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <span className="size-2 rounded-full bg-player-a" />
              {names.a}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="size-2 rounded-full bg-player-b" />
              {names.b}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Trophy
                className={
                  view === "timeline"
                    ? "size-3 text-gold"
                    : "calendar-winner-mark size-3 text-gold"
                }
                aria-hidden="true"
              />
              {view === "calendar" ? (
                <span
                  className="size-3 rounded border border-muted-foreground bg-muted min-[1120px]:hidden"
                  aria-hidden="true"
                />
              ) : null}
              Day winner
            </span>
          </div>
          <div
            className="flex items-center gap-1"
            role="group"
            aria-label="Calendar view"
          >
            <Button
              variant={view === "calendar" ? "secondary" : "ghost"}
              size="sm"
              aria-pressed={view === "calendar"}
              onClick={() => setView("calendar")}
            >
              <CalendarDays aria-hidden="true" /> Month
            </Button>
            <Button
              variant={view === "timeline" ? "secondary" : "ghost"}
              size="sm"
              aria-pressed={view === "timeline"}
              onClick={() => setView("timeline")}
            >
              <List aria-hidden="true" /> Timeline
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent className="px-2.5 min-[1020px]:flex min-[1020px]:flex-1 min-[1020px]:flex-col sm:px-5">
        {view === "timeline" ? (
          <DailyTimeline
            month={month}
            days={days}
            selected={selected}
            selectDay={selectDay}
            names={names}
          />
        ) : (
          <>
            <div className="calendar-grid mb-1.5">
              {weekdays.map((day) => (
                <span
                  className="text-center text-[0.68rem] font-medium text-muted-foreground sm:text-xs"
                  key={day}
                >
                  <span className="sr-only">{day}</span>
                  <span aria-hidden="true">{day.slice(0, 3)}</span>
                </span>
              ))}
            </div>
            <div className="calendar-grid flex-1">
              {dates.map((date) => {
                const inMonth = date.startsWith(month)
                const outside =
                  !inMonth || date < config.START_DATE || date > config.END_DATE
                const day = results.get(date)
                const content: ReactNode = (
                  <>
                    <span className="flex items-center justify-between gap-1 px-0.5 text-xs tabular-nums sm:text-sm">
                      {Number(date.slice(-2))}
                      {today === date ? (
                        <span className="size-1.5 rounded-full bg-primary" />
                      ) : null}
                    </span>
                    {inMonth ? <CalendarCounts day={day} /> : null}
                  </>
                )
                if (outside) {
                  return (
                    <div
                      className="calendar-day"
                      data-outside=""
                      key={date}
                      aria-hidden="true"
                    >
                      {content}
                    </div>
                  )
                }
                const info = day
                  ? playerIds
                      .map(
                        (id) =>
                          names[id] +
                          " " +
                          (day[id].raw ?? "unavailable") +
                          ", " +
                          day[id].status
                      )
                      .join(". ")
                  : "no scored activity yet"
                const winner =
                  day?.winner === "a" || day?.winner === "b"
                    ? ", " +
                      names[day.winner] +
                      (date === today ? " leads" : " wins")
                    : day?.winner === "draw"
                      ? ", draw"
                      : ""
                return (
                  <Button
                    key={date}
                    type="button"
                    size={null}
                    variant={null}
                    className="calendar-day"
                    data-today={today === date ? "" : undefined}
                    data-future={!day ? "" : undefined}
                    aria-pressed={selected === date}
                    aria-controls="activity-details"
                    aria-label={displayDate(date, true) + ", " + info + winner}
                    onClick={() => selectDay(date)}
                  >
                    {content}
                  </Button>
                )
              })}
            </div>
          </>
        )}
        <div className="mt-2 flex flex-wrap items-center justify-between gap-1">
          <p className="text-[0.7rem] text-muted-foreground sm:text-xs">
            Each day shows raw contributions. Wins use capped counts.
          </p>
          <Button
            asChild
            variant="link"
            size="sm"
            className="p-0 min-[1020px]:hidden"
          >
            <a href="#activity-details">View activity details</a>
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
