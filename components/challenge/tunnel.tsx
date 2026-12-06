"use client"

import dynamic from "next/dynamic"
import { useSyncExternalStore } from "react"

const LightTunnel = dynamic(() => import("@/components/LightTunnel"), {
  ssr: false,
})
const motionQuery =
  "(min-width: 880px) and (prefers-reduced-motion: no-preference)"

function subscribeMotion(update: () => void) {
  const query = window.matchMedia(motionQuery)
  query.addEventListener("change", update)
  return () => query.removeEventListener("change", update)
}

export function ChallengeTunnel() {
  const animated = useSyncExternalStore(
    subscribeMotion,
    () => window.matchMedia(motionQuery).matches,
    () => false
  )

  return (
    <div className="challenge-tunnel" aria-hidden="true">
      {animated ? (
        <LightTunnel
          cableColor="#6ba7ce"
          pulseColor="#91dfff"
          tunnelColor="#568fb3"
          cableCount={16}
          centerX={0.24}
          centerY={0.45}
          dpr={1}
          speed={0.045}
          pulseSpeed={0.75}
          pulseDensity={0.2}
          tunnelOpacity={0.13}
          brightness={0.65}
          opacity={0.36}
          colorVariance={false}
          mouseInteraction={false}
          clickSurge={false}
          intro={false}
        />
      ) : null}
    </div>
  )
}
