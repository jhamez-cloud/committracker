import type { Metadata } from "next"

import { StatsContent } from "@/components/challenge/stats-content"

export const metadata: Metadata = { title: "Stats" }

export default function StatsPage() {
  return <StatsContent />
}
