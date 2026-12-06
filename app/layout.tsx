import type { Metadata } from "next"
import { Geist, Geist_Mono } from "next/font/google"
import type { ReactNode } from "react"

import { ChallengeProvider } from "@/components/challenge/provider"
import { ChallengeShell } from "@/components/challenge/shell"
import "./globals.css"

const sans = Geist({ subsets: ["latin"], variable: "--font-geist-sans" })
const mono = Geist_Mono({ subsets: ["latin"], variable: "--font-geist-mono" })

export const metadata: Metadata = {
  title: { default: "CommitTracker", template: "%s | CommitTracker" },
  description: "A two-player daily GitHub contribution challenge.",
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`dark ${sans.variable} ${mono.variable}`}>
      <body>
        <ChallengeProvider>
          <ChallengeShell>{children}</ChallengeShell>
        </ChallengeProvider>
      </body>
    </html>
  )
}
