"use client"

import { useSession } from "next-auth/react"
import { useEffect } from "react"

const HEARTBEAT_MS = 25_000

export function usePresenceHeartbeat() {
  const { status } = useSession()

  useEffect(() => {
    if (status !== "authenticated") return

    const ping = () => {
      void fetch("/api/presence", { method: "POST" }).catch(() => {})
    }

    ping()
    const intervalId = window.setInterval(ping, HEARTBEAT_MS)
    return () => window.clearInterval(intervalId)
  }, [status])
}
