"use client"

import { CalendarDays, Clock3 } from "lucide-react"
import { useState } from "react"

import { ActivityDetails } from "@/components/challenge/activity-details"
import { ChallengeCalendar } from "@/components/challenge/calendar"
import { ChallengeCountdown } from "@/components/challenge/countdown"
import { displayDate } from "@/components/challenge/format"
import { useChallenge } from "@/components/challenge/provider"
import {
  ChallengeRules,
  ScoreBand,
  TodayPanel,
} from "@/components/challenge/scoreboard-panels"
import { Badge } from "@/components/ui/badge"
import { challengeConfig } from "@/config/challenge"
import type { DayResult } from "@/lib/scoring"

const emptyDays: DayResult[] = []
const statusLabels = { upcoming: "Upcoming", live: null, finished: "Finished" }

export function Scoreboard() {
  const { data, loading } = useChallenge()
  const config = data?.config ?? challengeConfig
  const days = data?.days ?? emptyDays
  const status = data
    ? statusLabels[data.state]
    : loading
      ? "Syncing"
      : "Unavailable"
  const latest = data?.today?.date ?? days.at(-1)?.date ?? config.START_DATE
  const [view, setView] = useState<{ month: string; date: string } | null>(null)
  const selected = view?.date ?? latest
  const month = view?.month ?? latest.slice(0, 7)
  const names = {
    a: data?.players.a.login ?? config.PLAYER_A,
    b: data?.players.b.login ?? config.PLAYER_B,
  }

  function selectMonth(nextMonth: string) {
    const first = nextMonth + "-01"
    const lastScored = days.findLast((day) => day.date.startsWith(nextMonth))
    setView({
      month: nextMonth,
      date:
        lastScored?.date ??
        (first < config.START_DATE ? config.START_DATE : first),
    })
  }

  return (
    <div className="space-y-5">
      <div>
        <header className="challenge-hero">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
              <h1 className="text-[1.9rem] leading-none font-semibold tracking-[-0.035em] sm:text-4xl">
                Commit challenge
              </h1>
              {status ? (
                <Badge variant="outline" className="text-muted-foreground">
                  {status}
                </Badge>
              ) : null}
            </div>
            <div className="mt-2.5 flex flex-wrap gap-x-5 gap-y-1.5 text-xs text-muted-foreground sm:text-sm">
              <span className="flex items-center gap-1.5">
                <CalendarDays
                  className="size-4 text-primary"
                  aria-hidden="true"
                />
                <time dateTime={config.START_DATE}>
                  {displayDate(config.START_DATE, true)}
                </time>
                <span aria-hidden="true">–</span>
                <time dateTime={config.END_DATE}>
                  {displayDate(config.END_DATE, true)}
                </time>
              </span>
              <span className="flex items-center gap-1.5">
                <Clock3 className="size-4" aria-hidden="true" />
                Days reset at 00:00 UTC
              </span>
            </div>
          </div>
          <ChallengeCountdown config={config} />
        </header>
        <ScoreBand data={data} loading={loading} names={names} />
      </div>
      <div className="challenge-board">
        <ChallengeCalendar
          config={config}
          days={days}
          today={data?.today?.date ?? null}
          names={names}
          month={month}
          selected={selected}
          selectMonth={selectMonth}
          selectDay={(date) => setView({ date, month })}
        />
        <aside className="challenge-inspect" aria-label="Contribution details">
          <TodayPanel
            data={data}
            loading={loading}
            config={config}
            names={names}
          />
          <ActivityDetails
            data={data}
            selected={selected}
            names={names}
            loading={loading}
          />
        </aside>
      </div>
      <ChallengeRules config={config} />
    </div>
  )
}
