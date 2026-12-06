import type { ChallengeConfig } from "../config/challenge"
import { addUtcDays, datesBetween, utcDate } from "./challenge-dates"
import { syncScoringArchive, type ScoringArchive } from "./scoring-archive"
import {
  scoreChallenge,
  type ChallengeResponse,
  type PlayerId,
} from "./scoring"

const endpoint = "https://api.github.com/graphql"
const rateLimitMessage = "GitHub's contribution API rate limit was reached."
const invalidResponseMessage = "GitHub returned incomplete contribution data."
const missingTokenMessage =
  "GitHub contributions are unavailable because GITHUB_TOKEN is missing."
const players: readonly PlayerId[] = ["a", "b"]

const contributionQuery = `
  query ChallengeContributions($a: String!, $b: String!, $from: DateTime!, $to: DateTime!) {
    a: user(login: $a) { ...PlayerContributions }
    b: user(login: $b) { ...PlayerContributions }
  }

  fragment PlayerContributions on User {
    login
    avatarUrl
    contributionsCollection(from: $from, to: $to) {
      contributionCalendar {
        totalContributions
        weeks {
          contributionDays {
            date
            contributionCount
          }
        }
      }
    }
  }
`

type JsonObject = Record<string, unknown>

type DateRange = {
  first: string
  last: string
  from: string
  to: string
}

type ChunkResult =
  | { data: JsonObject; errors: JsonObject[]; rateExhausted: boolean }
  | { error: string; stop?: boolean }

type Activity = {
  login?: string
  avatarUrl?: string
  counts: Map<string, number>
  unavailableDates: Set<string>
}

function isObject(value: unknown): value is JsonObject {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

function isUtcDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false
  }
  const date = new Date(`${value}T00:00:00.000Z`)
  return Number.isFinite(date.getTime()) && utcDate(date) === value
}

function contributionRanges(config: ChallengeConfig, now: Date): DateRange[] {
  const nowIso = now.toISOString()
  const today = utcDate(now)
  const through = today < config.END_DATE ? today : config.END_DATE
  const ranges: DateRange[] = []

  for (let first = config.START_DATE; first <= through;) {
    const limit = addUtcDays(first, 364)
    const last = limit < through ? limit : through
    const dayEnd = `${last}T23:59:59.999Z`
    ranges.push({
      first,
      last,
      from: `${first}T00:00:00.000Z`,
      to: nowIso < dayEnd ? nowIso : dayEnd,
    })
    first = addUtcDays(last, 1)
  }

  return ranges
}

function errorType(error: JsonObject): unknown {
  const code = isObject(error.extensions) ? error.extensions.code : undefined
  return error.type ?? code
}

function isRateLimit(error: JsonObject): boolean {
  const type = errorType(error)
  return (
    type === "RATE_LIMITED" ||
    type === "RATE_LIMIT" ||
    type === "RATE_LIMIT_EXCEEDED" ||
    (typeof error.message === "string" && /\brate limit\b/i.test(error.message))
  )
}

async function requestChunk(
  range: DateRange,
  logins: Record<PlayerId, string>,
  token: string,
  fetcher: typeof fetch
): Promise<ChunkResult> {
  let response: Response
  try {
    response = await fetcher(endpoint, {
      method: "POST",
      headers: {
        accept: "application/json",
        authorization: `Bearer ${token}`,
        "content-type": "application/json",
        "user-agent": "CommitTracker",
      },
      body: JSON.stringify({
        query: contributionQuery,
        variables: { ...logins, from: range.from, to: range.to },
      }),
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(10_000),
    })
  } catch {
    return { error: "GitHub could not be reached for contribution data." }
  }

  const body: unknown = await response.json().catch(() => null)
  const errors =
    isObject(body) && Array.isArray(body.errors)
      ? body.errors.map((error: unknown) => (isObject(error) ? error : {}))
      : []
  const rateExhausted =
    errors.some(isRateLimit) ||
    response.headers.get("x-ratelimit-remaining") === "0"

  if (!response.ok) {
    if (
      response.status === 429 ||
      rateExhausted ||
      (response.status === 403 &&
        (response.headers.has("retry-after") ||
          (isObject(body) && isRateLimit(body))))
    ) {
      return { error: rateLimitMessage, stop: true }
    }
    if (response.status === 401 || response.status === 403) {
      return { error: "GitHub denied access to contribution data.", stop: true }
    }
    return {
      error: `GitHub could not load contribution data (HTTP ${response.status}).`,
    }
  }

  if (!isObject(body) || !isObject(body.data)) {
    return rateExhausted
      ? { error: rateLimitMessage, stop: true }
      : { error: invalidResponseMessage }
  }

  return { data: body.data, errors, rateExhausted }
}

function createActivity(): Activity {
  return {
    counts: new Map(),
    unavailableDates: new Set(),
  }
}

function markMissing(activity: Activity, range: DateRange) {
  for (const date of datesBetween(range.first, range.last)) {
    if (!activity.counts.has(date)) activity.unavailableDates.add(date)
  }
}

function collectCalendar(
  activity: Activity,
  range: DateRange,
  user: unknown,
  errors: JsonObject[]
): boolean {
  if (!isObject(user)) {
    markMissing(activity, range)
    return false
  }

  if (typeof user.login === "string" && user.login) activity.login = user.login
  if (
    typeof user.avatarUrl === "string" &&
    user.avatarUrl.startsWith("https://")
  ) {
    activity.avatarUrl = user.avatarUrl
  }

  const collection = user.contributionsCollection
  const calendar = isObject(collection) ? collection.contributionCalendar : null
  if (!isObject(calendar) || !Array.isArray(calendar.weeks)) {
    markMissing(activity, range)
    return false
  }

  let incomplete = errors.some((error) => {
    const field = Array.isArray(error.path) ? error.path[1] : undefined
    return field !== "login" && field !== "avatarUrl"
  })
  let invalidCount = false

  for (const week of calendar.weeks) {
    if (!isObject(week) || !Array.isArray(week.contributionDays)) {
      incomplete = true
      continue
    }

    for (const day of week.contributionDays) {
      if (!isObject(day) || !isUtcDate(day.date)) {
        incomplete = true
        continue
      }
      const { date, contributionCount } = day
      if (date < range.first || date > range.last) continue

      const previous = activity.counts.get(date)
      if (
        typeof contributionCount !== "number" ||
        !Number.isSafeInteger(contributionCount) ||
        contributionCount < 0 ||
        (previous !== undefined && previous !== contributionCount)
      ) {
        invalidCount = true
        activity.counts.delete(date)
        activity.unavailableDates.add(date)
      } else if (!activity.unavailableDates.has(date)) {
        activity.counts.set(date, contributionCount)
      }
    }
  }

  if (incomplete) markMissing(activity, range)
  return !incomplete && !invalidCount
}

export async function loadChallenge({
  config,
  token,
  now = new Date(),
  fetcher = fetch,
  archive,
}: {
  config: ChallengeConfig
  token?: string
  now?: Date
  fetcher?: typeof fetch
  archive?: ScoringArchive
}): Promise<ChallengeResponse> {
  const activity = { a: createActivity(), b: createActivity() }
  const logins = { a: config.PLAYER_A, b: config.PLAYER_B }
  const errors = new Set<string>()
  let stopReason = token ? undefined : missingTokenMessage

  for (const range of contributionRanges(config, now)) {
    if (!token || stopReason) {
      errors.add(stopReason ?? missingTokenMessage)
      for (const player of players) markMissing(activity[player], range)
      continue
    }

    const result = await requestChunk(range, logins, token, fetcher)
    if ("error" in result) {
      errors.add(result.error)
      if (result.stop) stopReason = result.error
      for (const player of players) markMissing(activity[player], range)
      continue
    }

    if (result.rateExhausted) stopReason = rateLimitMessage
    for (const player of players) {
      const user = result.data[player]
      const userErrors = result.errors.filter(
        (error) =>
          !Array.isArray(error.path) ||
          error.path.length === 0 ||
          error.path[0] === player
      )
      const complete = collectCalendar(
        activity[player],
        range,
        user,
        userErrors
      )
      if (userErrors.some(isRateLimit)) {
        errors.add(rateLimitMessage)
      } else if (
        user === null ||
        userErrors.some(
          (error) =>
            errorType(error) === "NOT_FOUND" &&
            Array.isArray(error.path) &&
            error.path.length === 1
        )
      ) {
        errors.add(`GitHub could not find the user ${logins[player]}.`)
      } else if (!complete || userErrors.length > 0) {
        errors.add(
          `GitHub returned incomplete contribution data for ${logins[player]}.`
        )
      }
    }
  }

  if (archive && !(await syncScoringArchive(archive, config, now, activity))) {
    errors.add("The historical scoring archive could not sync.")
  }

  return scoreChallenge({ config, now, activity, errors: [...errors] })
}
