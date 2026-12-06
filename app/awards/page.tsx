import type { Metadata } from "next"

import { AwardsContent } from "@/components/challenge/awards-content"

export const metadata: Metadata = { title: "Awards" }

export default function AwardsPage() {
  return <AwardsContent />
}
