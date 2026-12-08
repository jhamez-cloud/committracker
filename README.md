# CommitTracker

CommitTracker is a two-player GitHub contribution challenge for `jhamez-cloud` and `Fausty099`. The configured challenge runs from December 6, 2026 through December 31, 2027, inclusive. All dates, rounds, and deadlines use UTC.

## Run locally

Use Node.js 22 LTS (22.12 or newer) or Node.js 24 LTS. Install dependencies from the repository root.

```bash
npm ci
```

If the checkout needs an environment file, copy `.env.example` to `.env`. Set `GITHUB_TOKEN` to a classic GitHub personal access token with the `read:user` scope. Set `DATABASE_URL` to the direct Prisma Postgres connection URL to enable the scoring archive. Keep both credentials in the ignored environment file.

With a database configured, run `npx prisma migrate deploy` to apply the checked-in schema before the first sync. Generate Prisma Client before starting the development server.

```bash
npx prisma generate
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Use **Refresh** in the header to request another snapshot. The request uses the five-minute server cache.

## Pages and features

| Route | What you can do |
| --- | --- |
| `/` Scoreboard | Compare points, the lead, current streaks, and longest streaks. See each player's progress toward today's goal and the time until the next UTC reset. Check the hours left in the day, week, and challenge. |
| `/` Calendar and timeline | Switch months or alternate between the month grid and a daily timeline. Each day shows both raw counts and marks the winner using the capped counts. Select a date and switch between Day and Week in **Activity details** to inspect totals, points, streaks, and recovery. |
| `/stats` Stats | Compare challenge totals, wins, goal days, missed days, and streaks. Group the period chart by week or month and select a metric or period for a breakdown. |
| `/stats` Heatmaps | Compare both players across the same date range. Week columns start on Monday, each weekday has a row, and month labels align with the cells where the month starts. Click a date or use the arrow keys to inspect both players' counts. |
| `/awards` Awards | Browse all 27 achievements across six categories or filter by player. The summary counts distinct unlocked awards across all categories. A repeated unlock shows a multiplier such as **×2** beside that player's name and displays the most recent earn date. |

The scoreboard's month grid and activity panel share a bottom edge on desktop. The Stats comparison cards also align on desktop. Panels stack on narrow screens. The LightTunnel backdrop spans the page width behind the shared shell and uses a static treatment on small screens or when reduced motion is enabled.

## Configuration

The API and scoreboard rules read the same [challenge configuration](config/challenge.ts).

| Setting | Default | Meaning |
| --- | --- | --- |
| `PLAYER_A` | `jhamez-cloud` | GitHub login for the first player |
| `PLAYER_B` | `Fausty099` | GitHub login for the second player |
| `START_DATE` | `2026-12-06` | First scoring day, inclusive |
| `END_DATE` | `2027-12-31` | Last scoring day, inclusive |
| `DAILY_GOAL` | `1` | Effective contributions needed for goal points |
| `DAILY_CAP` | `15` | Maximum effective contributions per player per day |
| `POINTS_FOR_GOAL` | `1` | Points for meeting the day's goal |
| `POINTS_FOR_DAY_WIN` | `1` | Bonus points for winning that day |

GitHub supplies the raw counts through its contribution calendar. These include eligible commits, pull requests, issues, and reviews. GitHub determines eligibility and private contribution visibility. Use an email linked to your GitHub account for eligible commits.

## Scoring rules

1. Build a UTC date range from the start through today, capped at the challenge end date. Before the start, the challenge is upcoming. After the last day closes, the challenge is finished.
2. For each known count, calculate `effective = min(raw, DAILY_CAP)`. A player who reaches the goal earns goal points and is **Met**. A player below goal is **Pending** on the current UTC date and **Missed** after that date closes. An unknown count after a failed or partial sync is **Unavailable**.
3. When both counts are known and at least one player meets the goal, the higher effective count earns the day-win bonus. Equal effective counts share a draw with no bonus. A day with neither player meeting the goal has no winner. A known player can earn goal points when the opponent's activity is unavailable.
4. A met day extends the current streak and can set a new longest streak. A pending day preserves the current streak. A closed missed day or an unavailable date breaks the verified current streak.
5. Rank players by total points, then by longest streak, then by total effective contributions. An exact tie is a draw. When any scored date has unavailable activity, the scoreboard presents the standings as provisional. Counts from the current day can change on later syncs.

### Missed-day recovery

A closed day with zero raw contributions opens a recovery target at twice the most recent nonzero day's raw count. With no prior activity, the target starts at twice the daily goal. An unavailable date can hide the most recent count, so a known positive day is needed before opening a new target after that gap.

A later day clears the target when its raw count reaches the target. Additional missed days leave an open target fixed. Recovery is tracked separately from points, and can require more than the daily scoring cap.

### Weeks and months

- A weekly round runs Monday through Sunday. The player with more points wins a completed round.
- A monthly round follows the calendar month. The player with more effective contributions wins a completed round.
- Rounds are clipped to the inclusive challenge dates. They settle after their last UTC day closes and both players' data is known throughout the round. A tied round has no single winner.
- Period views show the activity available so far for a round in progress, plus the completion and data-availability status.

## Awards and repeat counts

Each award has one card with separate results for the two players. A first earn shows **Unlocked**, later earns show the total count as **×N**, and an unverified award shows **Unconfirmed** while data is incomplete. The Streak Record shows the number of days in the record.

| Award | Unlock condition |
| --- | --- |
| Streak Record | Hold the outright longest streak of daily goals met with complete challenge data. |
| Bronze, Silver, and Gold Streak | Meet `DAILY_GOAL` on 7, 15, and 30 consecutive UTC days, respectively. |
| Monthly Champion | Win a completed month on effective contributions. |
| Weekly Champion | Win a completed week on points. |
| High-Volume Week | Record at least five raw contributions on each day of a full, completed seven-day week. |
| 2, 3, and 4 Missed Days | Reach the respective threshold of consecutive closed days with zero raw contributions. |
| 2, 3, and 4 Weekly Losses | Reach the respective threshold of consecutive completed rounds lost on points. A draw, win, or unconfirmed result breaks the loss streak. |

Each threshold counts once per qualifying run. A 30-day goal streak earns Bronze on day 7, Silver on day 15, and Gold on day 30; continuing the same streak does not repeat those earns. A later streak after a closed Missed or Unavailable date can earn each tier again, updating its count and most recent date. A four-day miss run earns the two-, three-, and four-day awards once each. Repeating the run earns each again. Weekly and monthly wins can accumulate across rounds. The API derives awards from the scored history on every snapshot, so corrected GitHub activity can change the result.

### Contribution milestones

Each player earns a milestone once, on the first UTC date their known challenge total reaches the threshold. Contribution milestones and daily bursts use uncapped GitHub contribution counts, including today's known activity.

| Challenge total | Award |
| ---: | --- |
| 64 | 64-Bit Architect |
| 100 | Century Script |
| 128 | ASCII Artisan |
| 256 | 8-Bit Veteran |
| 500 | Half-Kilo Hacker |
| 1,024 | 1KB Committer |
| 2,048 | Buffer Boss |
| 4,096 | Page Frame |
| 5,000 | Core Maintainer |
| 8,192 | 8KB Overclock |
| 10,000 | Root Access |

### Daily contribution bursts

A player earns each tier they reach once per UTC day. A day with 64 contributions earns all three tiers. Each later qualifying day adds to the respective multiplier.

| Contributions in one day | Award |
| ---: | --- |
| 16 or more | Hex Burst |
| 32 or more | Double Word (DWORD) |
| 64 or more | Thread Ripper |

## Data workflow

A shared challenge provider loads the same server endpoint for all three pages. It keeps the snapshot while you navigate and requests a fresh one on manual refresh or at UTC midnight. GitHub requests use nonoverlapping windows with a maximum of 365 UTC dates and fetch both players in one GraphQL query per window.

```mermaid
flowchart TD
    Open["Open a page, refresh, or reach UTC midnight"] --> Api["GET /api/challenge"]
    Api --> Start{"Challenge started?"}
    Start -- No --> Upcoming["Return upcoming challenge with no scored days"]
    Start -- Yes --> Check{"Server GitHub token available?"}
    Check -- No --> Unknown["Mark elapsed dates unavailable"]
    Check -- Yes --> Cache{"Usable cached result?"}
    Cache -- Yes --> Render["Show shared snapshot on Scoreboard, Stats, and Awards"]
    Cache -- No --> Query["Query both players in each UTC date window"]
    Query --> Normalize["Keep valid counts and mark failed dates unavailable"]
    Normalize --> Archive["Fill history gaps and record closed-day observations when configured"]
    Unknown --> Archive
    Archive --> Score["Score known activity and derive the standings, rounds, and awards"]
    Score --> Render
    Upcoming --> Render
```

The server cache is keyed by the challenge settings, current UTC date, and a fingerprint of the credentials. Requests bypass browser caching. Missing dates in successfully fetched windows count as zero after checking the archive. Failed windows or unavailable player data remain unknown unless the archive has a saved result. The endpoint can return usable results along with error messages.

### Historical scoring archive

With `DATABASE_URL` configured, successful syncs archive explicit GitHub observations from closed UTC days, including confirmed zero counts. Each row holds a challenge identifier, UTC date, player slot, capped count, and observation time. If the raw count exceeded the cap, the row also holds the recovery target that would follow from that count. This restores the information needed for recovery and the five-a-day award when an older date drops out of a GitHub response.

Explicit GitHub counts take precedence and can update saved rows when GitHub revises a contribution day. A newer observation wins over a slower older request. The app rebuilds totals, streaks, rounds, and award counts from the combined history. It stores no GitHub profiles, credentials, or response payloads in Postgres. Today's activity remains in the live sync until the day closes.

The archive can recover dates it previously observed. A sync warning appears if Prisma is unavailable while GitHub data continues to load.

### Daily decision flow

```mermaid
flowchart TD
    Day["Read one player's raw count for a UTC date"] --> Known{"Count available?"}
    Known -- No --> Unavailable["Mark Unavailable and break the verified streak"]
    Known -- Yes --> Cap["Apply the daily scoring cap"]
    Cap --> Goal{"Effective count reached the goal?"}
    Goal -- Yes --> Met["Mark Met, add goal points, and extend the streak"]
    Goal -- No --> Closed{"UTC date closed?"}
    Closed -- No --> Pending["Mark Pending and carry the streak forward"]
    Closed -- Yes --> Missed["Mark Missed and reset the current streak"]
    Missed --> Zero{"Raw count is zero and a recovery target can open?"}
    Zero -- Yes --> Target["Set target to twice the last known positive daily count or twice the goal"]
    Zero -- No --> Clear
    Target --> Compare
    Pending --> Clear["Clear any open target if this day's raw count reaches it"]
    Met --> Clear
    Clear --> Compare{"Both counts known and a higher count met the goal?"}
    Unavailable --> Compare
    Compare -- Yes --> Bonus["Add the day-win bonus to the higher effective count"]
    Compare -- No --> Totals["Update totals, round results, and awards"]
    Bonus --> Totals
```

### API response

`GET /api/challenge` returns JSON. Player keys `a` and `b` correspond to the two configured logins.

| Field | Contains |
| --- | --- |
| `config`, `generatedAt`, `state` | Active rules, the snapshot timestamp, and `upcoming`, `live`, or `finished` |
| `players` | Identity, avatar, totals, streaks, day counts, and open recovery targets |
| `days`, `today` | Raw and effective counts, per-player status and points, day winner, and recovery details. `today` is null outside the active challenge. |
| `weeks`, `months` | UTC boundaries, completion flags, per-player totals, and round winners |
| `leader`, `pointGap`, `standingsComplete` | Points difference and ranking from available data, plus whether all scored dates are known |
| `awards` | Per-award results for both players and the category identifier (`challenge-milestones`, `continuous-streaks`, `contribution-milestones`, `daily-bursts`, `missed-days`, or `weekly-losses`). `count` is the number of earns, or the streak length for Streak Record. `date` is the latest earn date or the date the record was set. |
| `errors` | User-facing messages about unavailable or incomplete activity |

## Project layout

| Path | Responsibility |
| --- | --- |
| `app/` | Next.js App Router pages, shared layout, and styling |
| `app/api/challenge/route.ts` | Server-only credential use and cached challenge endpoint |
| `components/challenge/` | Shared provider, navigation, scoreboard, calendar, activity details, Stats, and Awards |
| `components/Counter.tsx`, `components/HoloCard.tsx`, `components/LightTunnel.tsx` | Countdown, selected-period detail treatment, and motion backdrop |
| `components/ui/` | Shared UI primitives |
| `config/challenge.ts` | Challenge settings |
| `lib/github.ts` | GitHub GraphQL queries, date windows, and partial-response handling |
| `lib/scoring-archive.ts`, `lib/prisma-scoring-archive.ts` | Historical fallback and Prisma Postgres storage |
| `prisma/`, `prisma7.config.ts` | Archive schema, migrations, and Prisma CLI configuration |
| `lib/scoring.ts`, `lib/challenge-records.ts` | Deterministic day scoring, standings, recovery, round totals, and awards |
| `lib/contribution-awards.ts` | Shared titles and thresholds for contribution milestones and daily bursts |
| `lib/challenge-dates.ts` | UTC date helpers |
| `lib/*.test.ts` | Scoring and GitHub data tests |
| `DESIGN.md` | Visual system and responsive layout |

## Checks and deployment

Run the unit tests with fixed UTC dates and mocked GitHub and archive data. They run without credentials. Run `npx prisma generate` before type checking a fresh checkout. The build generates the client automatically.

```bash
npm test
npm run typecheck
npm run lint
npm run build
```

For Vercel, import the project using the Next.js preset. Add `GITHUB_TOKEN` and `DATABASE_URL` under **Project Settings → Environment Variables** for each environment that needs GitHub sync and an archive. Run `npx prisma migrate deploy` against the target database before deploying. Open the scoreboard after deploying and check both players' activity. The sync banner reports GitHub or archive availability issues.

## How scoring works

Days reset at 00:00 UTC. Reach the daily goal to earn a point. Beat your opponent's capped count to earn the day's bonus point. After a zero-contribution day closes, you can clear your recovery target by reaching twice your last nonzero daily count on a later day. When the challenge finishes, total points decide the winner, followed by longest streak and then total capped contributions. If all three tie, the challenge ends in a draw.
