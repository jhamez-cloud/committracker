import type { ChallengeConfig } from "../config/challenge"
import { addUtcDays, datesBetween, utcDate } from "./challenge-dates"
import type { PlayerId } from "./scoring"

export type ArchivedContribution = {
  date: string
  player: PlayerId
  effective: number
  overflowRecoveryTarget: number | null
}

export type ScoringArchive = {
  read: (from: string, through: string) => Promise<ArchivedContribution[]>
  record: (entries: ArchivedContribution[], observedAt: Date) => Promise<void>
}

type ContributionHistory = {
  counts: Map<string, number>
  unavailableDates: Set<string>
}

export async function syncScoringArchive(
  archive: ScoringArchive,
  config: ChallengeConfig,
  now: Date,
  activity: Record<PlayerId, ContributionHistory>
) {
  const yesterday = addUtcDays(utcDate(now), -1)
  const through = yesterday < config.END_DATE ? yesterday : config.END_DATE
  const dates = datesBetween(config.START_DATE, through)
  if (dates.length === 0) return true

  const observed: ArchivedContribution[] = []
  for (const date of dates) {
    for (const player of ["a", "b"] as const) {
      const count = activity[player].counts.get(date)
      if (count === undefined) continue

      const effective = Math.min(count, config.DAILY_CAP)
      observed.push({
        date,
        player,
        effective,
        // The cap hides the count that determines the next missed-day target.
        overflowRecoveryTarget: count > effective ? count * 2 : null,
      })
    }
  }

  let synced = true
  if (observed.length < dates.length * 2) {
    try {
      const saved = await archive.read(config.START_DATE, through)
      for (const entry of saved) {
        const { counts, unavailableDates } = activity[entry.player]
        if (counts.has(entry.date)) continue

        const count =
          entry.overflowRecoveryTarget === null
            ? entry.effective
            : entry.overflowRecoveryTarget / 2
        counts.set(entry.date, count)
        unavailableDates.delete(entry.date)
      }
    } catch {
      synced = false
    }
  }

  try {
    // Only explicit observations from GitHub can update the archive.
    if (observed.length > 0) await archive.record(observed, now)
  } catch {
    synced = false
  }

  return synced
}
