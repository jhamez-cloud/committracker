import { createHash } from "node:crypto"
import { PrismaPg } from "@prisma/adapter-pg"

import type { ChallengeConfig } from "../config/challenge"
import { utcDate } from "./challenge-dates"
import { PrismaClient } from "./generated/prisma/client"
import type { ArchivedContribution, ScoringArchive } from "./scoring-archive"

const prismaGlobal = globalThis as typeof globalThis & {
  commitTrackerPrisma?: PrismaClient
}

export function getPrismaClient(connectionString: string) {
  return (prismaGlobal.commitTrackerPrisma ??= new PrismaClient({
    adapter: new PrismaPg({
      connectionString,
      connectionTimeoutMillis: 5_000,
      max: 3,
    }),
  }))
}

export function createPrismaScoringArchive(
  config: ChallengeConfig,
  db: Pick<PrismaClient, "challengeDayArchive" | "$executeRaw">
): ScoringArchive {
  const challengeKey = createHash("sha256")
    .update(
      JSON.stringify([
        config.PLAYER_A.toLowerCase(),
        config.PLAYER_B.toLowerCase(),
        config.START_DATE,
      ])
    )
    .digest("hex")

  return {
    async read(from, through) {
      const records = await db.challengeDayArchive.findMany({
        where: {
          challengeKey,
          date: {
            gte: new Date(from + "T00:00:00Z"),
            lte: new Date(through + "T00:00:00Z"),
          },
        },
        select: {
          date: true,
          player: true,
          effective: true,
          overflowRecoveryTarget: true,
        },
      })

      const entries: ArchivedContribution[] = []
      for (const record of records) {
        if (record.player !== "a" && record.player !== "b") continue
        entries.push({
          date: utcDate(record.date),
          player: record.player,
          effective: record.effective,
          overflowRecoveryTarget:
            record.overflowRecoveryTarget === null
              ? null
              : Number(record.overflowRecoveryTarget),
        })
      }
      return entries
    },

    async record(entries, observedAt) {
      // Commit the batch atomically and ignore responses that arrived out of order.
      await db.$executeRaw`
        INSERT INTO "ChallengeDayArchive" AS saved
          ("challengeKey", "date", "player", "effective", "overflowRecoveryTarget", "observedAt")
        SELECT ${challengeKey}, "date"::date, "player", "effective",
          "overflowRecoveryTarget", ${observedAt}::timestamptz
        FROM jsonb_to_recordset(${JSON.stringify(entries)}::jsonb)
          AS data("date" text, "player" text, "effective" integer, "overflowRecoveryTarget" bigint)
        ON CONFLICT ("challengeKey", "date", "player") DO UPDATE
          SET "effective" = EXCLUDED."effective",
            "overflowRecoveryTarget" = EXCLUDED."overflowRecoveryTarget",
            "observedAt" = EXCLUDED."observedAt"
          WHERE saved."observedAt" < EXCLUDED."observedAt"
      `
    },
  }
}
