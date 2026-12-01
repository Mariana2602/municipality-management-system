"use client"

import { useSession } from "next-auth/react"
import { Users } from "lucide-react"
import { useCallback, useEffect, useRef, useState } from "react"

type OnlineUser = {
  userId: string
  name: string
  email: string
  roleName: string
  lastSeen: number
}

const POLL_MS = 15_000

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("")
}

export default function ConnectedUsersPanel() {
  const { data: session } = useSession()
  const [open, setOpen] = useState(false)
  const [online, setOnline] = useState<OnlineUser[]>([])
  const [loading, setLoading] = useState(false)
  const panelRef = useRef<HTMLDivElement>(null)

  const currentUserId = session?.user?.id ? String(session.user.id) : null

  const fetchOnline = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch("/api/presence")
      if (!res.ok) return
      const data = (await res.json()) as OnlineUser[]
      setOnline(data)
    } catch {
      /* ignore */
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void fetchOnline()
    const intervalId = window.setInterval(() => void fetchOnline(), POLL_MS)
    return () => window.clearInterval(intervalId)
  }, [fetchOnline])

  useEffect(() => {
    if (!open) return
    void fetchOnline()
  }, [open, fetchOnline])

  useEffect(() => {
    if (!open) return
    const onPointerDown = (event: MouseEvent) => {
      if (!panelRef.current?.contains(event.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener("mousedown", onPointerDown)
    return () => document.removeEventListener("mousedown", onPointerDown)
  }, [open])

  const badgeCount = online.length

  return (
    <div ref={panelRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        title="Usuarios activos"
        aria-expanded={open}
        aria-haspopup="true"
        className="relative p-2.5 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
      >
        <Users className="w-5 h-5" />
        {badgeCount > 0 ? (
          <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-emerald-500 text-[10px] font-bold text-white flex items-center justify-center">
            {badgeCount > 9 ? "9+" : badgeCount}
          </span>
        ) : null}
      </button>

      {open ? (
        <div className="absolute right-0 top-full mt-2 w-80 rounded-xl border border-slate-200 bg-white shadow-xl dark:border-slate-700 dark:bg-slate-900 z-50 overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80">
            <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">Usuarios activos</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {loading ? "Actualizando…" : `${online.length} en línea`}
            </p>
          </div>

          <ul className="max-h-72 overflow-y-auto py-2">
            {online.length === 0 ? (
              <li className="px-4 py-6 text-center text-sm text-slate-500 dark:text-slate-400">
                No hay usuarios activos en este momento
              </li>
            ) : (
              online.map((user) => {
                const isYou = user.userId === currentUserId
                return (
                  <li
                    key={user.userId}
                    className="flex items-center gap-3 px-4 py-2.5 hover:bg-slate-50 dark:hover:bg-slate-800/60"
                  >
                    <div className="relative shrink-0">
                      <div className="w-9 h-9 rounded-full bg-blue-600 text-white text-xs font-semibold flex items-center justify-center">
                        {initials(user.name) || "?"}
                      </div>
                      <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-slate-900" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-slate-800 dark:text-slate-100 truncate">
                        {user.name}
                        {isYou ? (
                          <span className="ml-1 text-xs font-normal text-emerald-600 dark:text-emerald-400">(tú)</span>
                        ) : null}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{user.roleName}</p>
                    </div>
                  </li>
                )
              })
            )}
          </ul>
        </div>
      ) : null}
    </div>
  )
}
