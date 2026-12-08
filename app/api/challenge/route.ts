import { createHash } from "node:crypto"
import { unstable_cache } from "next/cache"
import { challengeConfig } from "@/config/challenge"
import { utcDate } from "@/lib/challenge-dates"
import { loadChallenge } from "@/lib/github"
import {
  createPrismaScoringArchive,
  getPrismaClient,
} from "@/lib/prisma-scoring-archive"

export async function GET() {
  const token = process.env.GITHUB_TOKEN?.trim()
  const databaseUrl = process.env.DATABASE_URL?.trim()
  const now = new Date()
  const day = utcDate(now)
  const load = () =>
    loadChallenge({
      config: challengeConfig,
      now,
      token,
      archive: databaseUrl
        ? createPrismaScoringArchive(
            challengeConfig,
            getPrismaClient(databaseUrl)
          )
        : undefined,
    })
  const result =
    (token || databaseUrl) && day >= challengeConfig.START_DATE
      ? await unstable_cache(
          load,
          [
            "challenge-archive-v2",
            JSON.stringify(challengeConfig),
            day,
            createHash("sha256")
              .update(JSON.stringify([token, databaseUrl]))
              .digest("hex"),
          ],
          {
            revalidate: 300,
          }
        )()
      : await load()

  return Response.json(result, { headers: { "Cache-Control": "no-store" } })
}
