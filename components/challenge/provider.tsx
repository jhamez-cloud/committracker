"use client"

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react"

import { addUtcDays, utcDate } from "@/lib/challenge-dates"
import type { ChallengeResponse } from "@/lib/scoring"

type ChallengeContextValue = {
  data: ChallengeResponse | null
  loading: boolean
  refreshing: boolean
  requestError: string | null
  refresh: () => Promise<void>
}

const ChallengeContext = createContext<ChallengeContextValue | null>(null)

export function ChallengeProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<ChallengeResponse | null>(null)
  const [refreshing, setRefreshing] = useState(false)
  const [requestError, setRequestError] = useState<string | null>(null)
  const request = useRef<AbortController | null>(null)

  const refresh = useCallback(async () => {
    if (request.current) return
    const controller = new AbortController()
    request.current = controller
    setRefreshing(true)

    try {
      const response = await fetch("/api/challenge", {
        cache: "no-store",
        signal: controller.signal,
        headers: { Accept: "application/json" },
      })
      if (!response.ok) throw new Error("Challenge request failed")
      const next: ChallengeResponse = await response.json()
      if (controller.signal.aborted) return
      setData(next)
      setRequestError(null)
    } catch {
      if (!controller.signal.aborted) {
        setRequestError("Couldn’t reach the challenge service. Try refreshing.")
      }
    } finally {
      if (request.current === controller) {
        request.current = null
        setRefreshing(false)
      }
    }
  }, [])

  useEffect(() => {
    let resetTimer: number
    const scheduleReset = () => {
      const now = new Date()
      const midnight = Date.parse(addUtcDays(utcDate(now), 1) + "T00:00:00Z")
      resetTimer = window.setTimeout(
        () => {
          void refresh()
          scheduleReset()
        },
        midnight - now.getTime() + 250
      )
    }

    const firstLoad = window.setTimeout(() => void refresh(), 0)
    scheduleReset()
    return () => {
      window.clearTimeout(firstLoad)
      window.clearTimeout(resetTimer)
      request.current?.abort()
      request.current = null
    }
  }, [refresh])

  return (
    <ChallengeContext.Provider
      value={{
        data,
        loading: data === null && requestError === null,
        refreshing,
        requestError,
        refresh,
      }}
    >
      {children}
    </ChallengeContext.Provider>
  )
}

export function useChallenge() {
  const context = useContext(ChallengeContext)
  if (!context) throw new Error("ChallengeProvider is required")
  return context
}
