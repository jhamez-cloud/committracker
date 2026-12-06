"use client"

import { useSyncExternalStore } from "react"
import { CalendarClock, Clock3, Flag } from "lucide-react"

import Counter from "@/components/Counter"
import type { ChallengeConfig } from "@/config/challenge"
import { addUtcDays, startOfUtcWeek, utcDate } from "@/lib/challenge-dates"

const hour = 60 * 60 * 1000
const serverSnapshot = () => null
const time = () => Math.floor(Date.now() / 1000) * 1000

function subscribeClock(tick: () => void) {
  const timer = window.setInterval(tick, 1000)
  return () => window.clearInterval(timer)
}

function nextMidnight(date: string) {
  return Date.parse(addUtcDays(date, 1) + "T00:00:00Z")
}

export function ChallengeCountdown({ config }: { config: ChallengeConfig }) {
  const now = useSyncExternalStore(subscribeClock, time, serverSnapshot)
  const date = now === null ? config.START_DATE : utcDate(new Date(now))
  const end = nextMidnight(config.END_DATE)
  const clocks = [
    {
      label: "Day ends",
      until: Math.min(nextMidnight(date), end),
      icon: Clock3,
    },
    {
      label: "Week ends",
      until: Math.min(nextMidnight(addUtcDays(startOfUtcWeek(date), 6)), end),
      icon: CalendarClock,
    },
    { label: "Challenge ends", until: end, icon: Flag },
  ]

  return (
    <dl className="grid w-full grid-cols-3 divide-x divide-border overflow-hidden rounded-xl border bg-card/75 sm:w-auto sm:min-w-84">
      {clocks.map(({ label, until, icon: Icon }) => (
        <div className="min-w-0 px-2.5 py-2.5 sm:px-3.5" key={label}>
          <dt className="flex items-center gap-1.5 text-[0.7rem] font-medium text-muted-foreground sm:text-xs">
            <Icon
              className="size-3.5 shrink-0 text-primary"
              aria-hidden="true"
            />
            <span>
              {label.split(" ")[0]}
              <span className="sr-only sm:not-sr-only"> ends</span>
            </span>
          </dt>
          <dd className="mt-0.5 flex items-baseline gap-1 font-mono font-semibold tabular-nums">
            {now === null ? (
              <span className="text-lg">—</span>
            ) : (
              <Counter
                value={Math.ceil(Math.max(0, until - now) / hour)}
                format={{ useGrouping: false }}
                fontSize="1.125rem"
                duration={0.24}
                stagger={0}
                bounce={0}
                motionBlur={false}
                intro={false}
              />
            )}
            <span className="text-xs text-muted-foreground" aria-label="hours">
              h
            </span>
          </dd>
        </div>
      ))}
    </dl>
  )
}

export function DayResetCountdown({ date }: { date: string }) {
  const now = useSyncExternalStore(subscribeClock, time, serverSnapshot)
  if (now === null) return <span className="font-mono">—</span>

  const seconds = Math.max(0, (nextMidnight(date) - now) / 1000)
  const parts = [
    Math.floor(seconds / 3600),
    Math.floor(seconds / 60) % 60,
    seconds % 60,
  ]
  return (
    <time
      dateTime={"PT" + seconds + "S"}
      className="font-mono font-medium tabular-nums"
    >
      {parts.map((part) => String(part).padStart(2, "0")).join(":")}
    </time>
  )
}
