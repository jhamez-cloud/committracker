import type { Metadata } from "next"

import { Scoreboard } from "@/components/challenge/scoreboard"

export const metadata: Metadata = { title: "Scoreboard" }

export default function Page() {
  return <Scoreboard />
}
