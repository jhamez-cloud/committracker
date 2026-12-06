"use client"

import {
  BarChart3,
  CalendarDays,
  CloudOff,
  RefreshCw,
  Swords,
  Trophy,
} from "lucide-react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import type { ReactNode } from "react"

import { useChallenge } from "@/components/challenge/provider"
import { ChallengeTunnel } from "@/components/challenge/tunnel"
import { Button } from "@/components/ui/button"

const navigation = [
  { href: "/", label: "Scoreboard", icon: CalendarDays },
  { href: "/stats", label: "Stats", icon: BarChart3 },
  { href: "/awards", label: "Awards", icon: Trophy },
]

export function ChallengeShell({ children }: { children: ReactNode }) {
  const pathname = usePathname()
  const { data, refreshing, requestError, refresh } = useChallenge()
  const errors = [requestError, ...(data?.errors ?? [])].filter(Boolean)

  return (
    <div className="challenge-shell">
      <ChallengeTunnel />
      <a className="challenge-skip-link" href="#main-content">
        Skip to content
      </a>
      <header className="challenge-nav">
        <Link
          className="challenge-brand"
          href="/"
          aria-label="CommitTracker home"
        >
          <span className="challenge-brand-mark">
            <Swords size={20} aria-hidden="true" />
          </span>
          Commit<span>Tracker</span>
        </Link>
        <nav className="challenge-nav-links" aria-label="Challenge pages">
          {navigation.map(({ href, label, icon: Icon }) => (
            <Link
              href={href}
              key={href}
              aria-current={pathname === href ? "page" : undefined}
            >
              <Icon size={16} aria-hidden="true" />
              {label}
            </Link>
          ))}
        </nav>
        <Button
          type="button"
          variant="outline"
          className="challenge-refresh"
          disabled={refreshing}
          onClick={() => void refresh()}
          aria-label={
            refreshing ? "Refreshing GitHub data" : "Refresh GitHub data"
          }
        >
          <RefreshCw
            className={refreshing ? "motion-safe:animate-spin" : undefined}
            aria-hidden="true"
          />
          {refreshing ? "Syncing" : "Refresh"}
        </Button>
      </header>
      <main id="main-content" className="challenge-main" tabIndex={-1}>
        {errors.length > 0 ? (
          <div className="challenge-notice" role="status">
            <CloudOff size={18} aria-hidden="true" />
            <div>
              <strong>Challenge sync needs attention</strong>
              {errors.map((error, index) => (
                <p key={index}>{error}</p>
              ))}
            </div>
          </div>
        ) : null}
        {children}
      </main>
    </div>
  )
}
