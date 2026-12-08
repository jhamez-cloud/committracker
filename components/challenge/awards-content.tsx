"use client"

import { useState } from "react"
import Image from "next/image"
import {
  AlarmClockOff,
  Binary,
  Braces,
  CalendarMinus,
  CaseSensitive,
  CircuitBoard,
  FileStack,
  FlagOff,
  Flame,
  Gauge,
  GitCommitHorizontal,
  Hexagon,
  KeyRound,
  Layers2,
  Lock,
  Medal,
  MemoryStick,
  Moon,
  MoonStar,
  Network,
  Terminal,
  TrendingDown,
  Trophy,
  Wrench,
  Zap,
  type LucideIcon,
} from "lucide-react"

import { useChallenge } from "@/components/challenge/provider"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Card } from "@/components/ui/card"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { challengeConfig } from "@/config/challenge"
import {
  contributionAwardGroups,
  type ContributionAwardId,
} from "@/lib/contribution-awards"
import type {
  AwardCategory,
  AwardId,
  AwardResult,
  PlayerId,
} from "@/lib/scoring"

const playerIds = ["a", "b"] as const
const earnedDate = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
})
const number = new Intl.NumberFormat("en-US")

const medalColors = {
  bronze:
    "border-[#c58d68]/55 bg-[radial-gradient(circle_at_35%_22%,#a76a45,#563a2b_64%,#30241f)] text-[#f4d0b1]",
  silver:
    "border-[#c3d0df]/55 bg-[radial-gradient(circle_at_35%_22%,#8d9daf,#46566b_64%,#28313d)] text-[#e2ecf6]",
  gold:
    "border-[#f6cd82]/60 bg-[radial-gradient(circle_at_35%_22%,#b58a3d,#5c4828_64%,#332a20)] text-[#ffe7a9]",
  amber:
    "border-[#efbb6f]/55 bg-[radial-gradient(circle_at_35%_22%,#a8632e,#49301e_64%,#2b211d)] text-[#ffe0a0]",
  blue: "border-[#83cfff]/55 bg-[radial-gradient(circle_at_35%_22%,#397aa3,#243e68_64%,#202740)] text-[#c3edff]",
  purple:
    "border-[#b7afff]/55 bg-[radial-gradient(circle_at_35%_22%,#7456b7,#462c72_64%,#2c2246)] text-[#e4d8ff]",
  green:
    "border-[#83dfbb]/55 bg-[radial-gradient(circle_at_35%_22%,#358477,#204d4a_64%,#202e34)] text-[#adffdd]",
  rose: "border-[#eca8a7]/55 bg-[radial-gradient(circle_at_35%_22%,#985c69,#523143_64%,#342332)] text-[#ffd0cf]",
}

type AwardDefinition = {
  id: AwardId
  title: string
  criteria: string
  icon: LucideIcon
  tone: keyof typeof medalColors
}

const contributionAwardMedals = {
  "64-bit-architect": { icon: CircuitBoard, tone: "blue" },
  "century-script": { icon: Braces, tone: "green" },
  "ascii-artisan": { icon: CaseSensitive, tone: "purple" },
  "8-bit-veteran": { icon: Binary, tone: "bronze" },
  "half-kilo-hacker": { icon: Terminal, tone: "amber" },
  "1kb-committer": { icon: GitCommitHorizontal, tone: "blue" },
  "buffer-boss": { icon: MemoryStick, tone: "purple" },
  "page-frame": { icon: FileStack, tone: "silver" },
  "core-maintainer": { icon: Wrench, tone: "green" },
  "8kb-overclock": { icon: Gauge, tone: "rose" },
  "root-access": { icon: KeyRound, tone: "gold" },
  "hex-burst": { icon: Hexagon, tone: "amber" },
  "double-word": { icon: Layers2, tone: "purple" },
  "thread-ripper": { icon: Network, tone: "gold" },
} satisfies Record<ContributionAwardId, Pick<AwardDefinition, "icon" | "tone">>

const awardGroups = [
  {
    title: "Challenge milestones",
    category: "challenge-milestones",
    awards: [
      {
        id: "streak-record",
        title: "Streak Record",
        criteria: "Hold the outright record for consecutive daily goals met.",
        icon: Flame,
        tone: "amber",
      },
      {
        id: "monthly-champion",
        title: "Monthly Champion",
        criteria:
          "Finish a UTC month with more effective contributions than your opponent.",
        icon: Trophy,
        tone: "purple",
      },
      {
        id: "week-champion",
        title: "Weekly Champion",
        criteria: "Finish a UTC week with more points than your opponent.",
        icon: Medal,
        tone: "blue",
      },
      {
        id: "high-volume-week",
        title: "High-Volume Week",
        criteria:
          "Log at least 5 raw contributions on each day of a full UTC week.",
        icon: Zap,
        tone: "green",
      },
    ],
  },
  {
    title: "Continuous Streaks",
    category: "continuous-streaks",
    awards: [
      {
        id: "streak-bronze",
        title: "Bronze Streak",
        criteria: "Meet the daily goal on 7 consecutive UTC days.",
        icon: Medal,
        tone: "bronze",
      },
      {
        id: "streak-silver",
        title: "Silver Streak",
        criteria: "Meet the daily goal on 15 consecutive UTC days.",
        icon: Medal,
        tone: "silver",
      },
      {
        id: "streak-gold",
        title: "Gold Streak",
        criteria: "Meet the daily goal on 30 consecutive UTC days.",
        icon: Medal,
        tone: "gold",
      },
    ],
  },
  ...contributionAwardGroups.map(({ title, category, awards }) => ({
    title,
    category,
    awards: awards.map(({ id, title, threshold }) => {
      const count = number.format(threshold)
      return {
        id,
        title,
        criteria:
          category === "daily-bursts"
            ? `Log ${count}+ contributions in one UTC day.`
            : `Reach ${count} total contributions during the challenge.`,
        ...contributionAwardMedals[id],
      }
    }),
  })),
  {
    title: "Missed days",
    category: "missed-days",
    awards: [
      {
        id: "missed-2",
        title: "2 Missed Days",
        criteria: "Log zero contributions on 2 consecutive completed UTC days.",
        icon: Moon,
        tone: "blue",
      },
      {
        id: "missed-3",
        title: "3 Missed Days",
        criteria: "Log zero contributions on 3 consecutive completed UTC days.",
        icon: MoonStar,
        tone: "purple",
      },
      {
        id: "missed-4",
        title: "4 Missed Days",
        criteria: "Log zero contributions on 4 consecutive completed UTC days.",
        icon: AlarmClockOff,
        tone: "rose",
      },
    ],
  },
  {
    title: "Weekly losses",
    category: "weekly-losses",
    awards: [
      {
        id: "weekly-loss-2",
        title: "2 Weekly Losses",
        criteria:
          "Finish behind your opponent on points for 2 consecutive completed UTC weeks.",
        icon: CalendarMinus,
        tone: "blue",
      },
      {
        id: "weekly-loss-3",
        title: "3 Weekly Losses",
        criteria:
          "Finish behind your opponent on points for 3 consecutive completed UTC weeks.",
        icon: TrendingDown,
        tone: "purple",
      },
      {
        id: "weekly-loss-4",
        title: "4 Weekly Losses",
        criteria:
          "Finish behind your opponent on points for 4 consecutive completed UTC weeks.",
        icon: FlagOff,
        tone: "rose",
      },
    ],
  },
] as const satisfies readonly {
  title: string
  category: AwardCategory
  awards: readonly AwardDefinition[]
}[]

const awardCount = awardGroups.reduce(
  (total, group) => total + group.awards.length,
  0
)

function AwardMedal({
  award,
  unlocked,
}: {
  award: AwardDefinition
  unlocked: boolean
}) {
  const Icon = award.icon
  const muted =
    "border-[#7b8da4]/55 bg-[radial-gradient(circle_at_35%_22%,#445268,#2b3648_64%,#222d3c)] text-[#c6d0df]"

  return (
    <div
      aria-hidden="true"
      className={`relative grid size-16 shrink-0 place-items-center rounded-full border ${unlocked ? medalColors[award.tone] : muted}`}
    >
      <span className="absolute inset-1.5 rounded-full border border-current/25" />
      <span className="absolute inset-2.5 rounded-full border border-current/10" />
      <Icon className="relative size-[1.7rem]" strokeWidth={1.8} />
    </div>
  )
}

function AwardCard({
  award,
  record,
  players,
  complete,
  loading,
}: {
  award: AwardDefinition
  record: AwardResult | undefined
  players: { id: PlayerId; login: string }[]
  complete: boolean
  loading: boolean
}) {
  const unlocked = players.some(({ id }) => Boolean(record?.[id]))
  const isStreakRecord = award.id === "streak-record"

  return (
    <Card className="min-w-0 gap-0 overflow-hidden rounded-xl border border-border p-0 shadow-none ring-0">
      <div className="flex flex-1 items-start gap-3 p-4 min-[540px]:flex-col min-[540px]:gap-3.5 sm:p-5">
        <AwardMedal award={award} unlocked={unlocked} />
        <div className="min-w-0 space-y-1">
          <h3 className="text-base font-semibold tracking-tight">
            {award.title}
          </h3>
          <p className="text-sm leading-relaxed text-muted-foreground">
            {award.criteria}
          </p>
        </div>
      </div>
      <ul className="divide-y divide-border/55 border-t border-border/70 bg-muted/20">
        {players.map(({ id, login }) => {
          const earn = record?.[id]
          const repeatCount =
            !isStreakRecord && earn && earn.count > 1
              ? number.format(earn.count)
              : null
          return (
            <li
              key={id}
              className="flex min-h-11 min-w-0 flex-wrap items-center justify-between gap-x-2 gap-y-1 px-4 py-2 sm:px-5"
            >
              <span
                className={`flex min-w-0 items-center gap-1.5 text-xs font-semibold wrap-anywhere ${id === "a" ? "text-player-a" : "text-player-b"}`}
              >
                <span
                  className="size-1.5 shrink-0 rounded-full bg-current"
                  aria-hidden="true"
                />
                {login}
              </span>
              {loading ? (
                <Skeleton className="h-4 w-14 rounded-md motion-reduce:animate-none" />
              ) : earn ? (
                <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <Badge
                    variant="outline"
                    className={`text-gold tabular-nums ${repeatCount ? "border-gold/45 bg-gold/15 font-semibold" : "border-gold/35 bg-gold/5"}`}
                  >
                    {isStreakRecord ? (
                      `${number.format(earn.count)} ${earn.count === 1 ? "day" : "days"}`
                    ) : repeatCount ? (
                      <>
                        <span aria-hidden="true">×{repeatCount}</span>
                        <span className="sr-only">
                          Earned {repeatCount} times
                        </span>
                      </>
                    ) : (
                      "Unlocked"
                    )}
                  </Badge>
                  <time
                    dateTime={earn.date}
                    className="text-xs whitespace-nowrap text-muted-foreground tabular-nums"
                  >
                    {earnedDate.format(new Date(`${earn.date}T00:00:00Z`))}
                  </time>
                </span>
              ) : (
                <span className="flex items-center gap-1 text-xs text-muted-foreground">
                  {record && complete && (
                    <Lock aria-hidden="true" className="size-3" />
                  )}
                  {!record
                    ? "Unavailable"
                    : complete
                      ? "Locked"
                      : "Unconfirmed"}
                </span>
              )}
            </li>
          )
        })}
      </ul>
    </Card>
  )
}

export function AwardsContent() {
  const { data, loading } = useChallenge()
  const [playerFilter, setPlayerFilter] = useState<PlayerId | "both">("both")
  const accounts = {
    a: data?.players.a ?? { login: challengeConfig.PLAYER_A, avatarUrl: null },
    b: data?.players.b ?? { login: challengeConfig.PLAYER_B, avatarUrl: null },
  }
  const players = (playerFilter === "both" ? playerIds : [playerFilter]).map(
    (id) => ({ id, ...accounts[id] })
  )
  const records = new Map(data?.awards.map((record) => [record.id, record]))
  const complete = data?.standingsComplete === true
  const initialLoading = loading && !data

  return (
    <div className="space-y-7 sm:space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2">
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            Awards
          </h1>
          <p className="text-sm text-muted-foreground sm:text-base">
            Track streak records, challenge titles, and other milestones.
          </p>
        </div>
        <Select
          value={playerFilter}
          onValueChange={(value) => setPlayerFilter(value as PlayerId | "both")}
        >
          <SelectTrigger
            aria-label="Filter awards by player"
            className="min-h-9 max-w-full sm:min-w-40"
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="both">Both players</SelectItem>
            {playerIds.map((id) => (
              <SelectItem key={id} value={id}>
                {accounts[id].login}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </header>

      <div aria-busy={initialLoading} className="space-y-7 sm:space-y-8">
        {initialLoading && (
          <span className="sr-only" role="status">
            Loading award progress
          </span>
        )}
        <Card className="relative min-w-0 gap-4 overflow-hidden rounded-xl border border-border px-4 py-5 shadow-none ring-0 sm:grid sm:grid-cols-[minmax(0,1fr)_9rem] sm:items-center sm:px-6">
          <div className="min-w-0 space-y-4">
            <h2 className="text-lg font-semibold tracking-tight">
              Unlocked awards
            </h2>
            <ul className="grid max-w-2xl gap-x-8 gap-y-3 min-[540px]:grid-cols-2">
              {players.map(({ id, login, avatarUrl }) => {
                const count = data?.awards.filter(
                  (record) => record[id] !== null
                ).length
                return (
                  <li
                    key={id}
                    className={`flex min-w-0 items-center gap-2.5 ${id === "a" ? "text-player-a" : "text-player-b"}`}
                  >
                    <Avatar className="size-8 shrink-0">
                      {avatarUrl && <AvatarImage src={avatarUrl} alt="" />}
                      <AvatarFallback
                        className={`font-semibold text-inherit ${id === "a" ? "bg-player-a/15" : "bg-player-b/15"}`}
                      >
                        {login.slice(0, 2).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <span className="min-w-0 text-sm font-semibold wrap-anywhere">
                      {login}
                    </span>
                    {initialLoading ? (
                      <Skeleton className="h-5 w-14 rounded-md motion-reduce:animate-none" />
                    ) : (
                      <Badge
                        variant="outline"
                        className="border-border bg-muted/50 text-xs text-foreground tabular-nums"
                      >
                        {count === undefined
                          ? "Unavailable"
                          : `${count} / ${awardCount}`}
                      </Badge>
                    )}
                  </li>
                )
              })}
            </ul>
            {data && !complete && (
              <p className="text-sm text-gold">
                Some GitHub activity is missing. The totals show confirmed
                awards.
              </p>
            )}
            {data?.state === "upcoming" && (
              <p className="text-sm text-muted-foreground">
                Award progress begins when the challenge starts.
              </p>
            )}
            {!data && !initialLoading && (
              <p className="text-sm text-muted-foreground">
                Refresh the challenge to try loading award progress.
              </p>
            )}
          </div>
          <Image
            src="/award-images/concept-of-achievement-with-trophy-and-medal.png"
            alt=""
            width={500}
            height={500}
            sizes="144px"
            className="-my-4 hidden h-auto w-36 object-contain sm:block"
          />
        </Card>

        {awardGroups.map((group) => (
          <section
            key={group.category}
            aria-label={group.title}
            className="space-y-3"
          >
            <h2 className="text-lg font-semibold tracking-tight">
              {group.title}
            </h2>
            <div
              className={`grid gap-3 min-[540px]:grid-cols-2 sm:gap-4 ${group.awards.length >= 4 ? "lg:grid-cols-4" : "lg:grid-cols-3"}`}
            >
              {group.awards.map((award) => (
                <AwardCard
                  key={award.id}
                  award={award}
                  record={records.get(award.id)}
                  players={players}
                  complete={complete}
                  loading={initialLoading}
                />
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  )
}
