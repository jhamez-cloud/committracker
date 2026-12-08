export const contributionMilestones = {
  title: "Contribution milestones",
  category: "contribution-milestones",
  awards: [
    { id: "64-bit-architect", title: "64-Bit Architect", threshold: 64 },
    { id: "century-script", title: "Century Script", threshold: 100 },
    { id: "ascii-artisan", title: "ASCII Artisan", threshold: 128 },
    { id: "8-bit-veteran", title: "8-Bit Veteran", threshold: 256 },
    { id: "half-kilo-hacker", title: "Half-Kilo Hacker", threshold: 500 },
    { id: "1kb-committer", title: "1KB Committer", threshold: 1_024 },
    { id: "buffer-boss", title: "Buffer Boss", threshold: 2_048 },
    { id: "page-frame", title: "Page Frame", threshold: 4_096 },
    { id: "core-maintainer", title: "Core Maintainer", threshold: 5_000 },
    { id: "8kb-overclock", title: "8KB Overclock", threshold: 8_192 },
    { id: "root-access", title: "Root Access", threshold: 10_000 },
  ],
} as const

export const dailyBursts = {
  title: "Daily contribution bursts",
  category: "daily-bursts",
  awards: [
    { id: "hex-burst", title: "Hex Burst", threshold: 16 },
    { id: "double-word", title: "Double Word (DWORD)", threshold: 32 },
    { id: "thread-ripper", title: "Thread Ripper", threshold: 64 },
  ],
} as const

export const contributionAwardGroups = [
  contributionMilestones,
  dailyBursts,
] as const
export type ContributionAwardId =
  (typeof contributionAwardGroups)[number]["awards"][number]["id"]
