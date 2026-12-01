'use client'

import { Moon, Sun } from "lucide-react";
import { useSession } from "next-auth/react"
import { useEffect, useState } from "react"
import Image from "next/image"
import ConnectedUsersPanel from "./ConnectedUsersPanel"

export default function Header() {
  const { data: session } = useSession()
  const [isDark, setIsDark] = useState(false)

  const fullName = String(session?.user?.name || "").trim()
  const displayName = fullName || "Usuario"

  useEffect(() => {
    const saved = localStorage.getItem("theme")
    const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches
    const shouldBeDark = saved === "dark" || (!saved && prefersDark)
    setIsDark(shouldBeDark)
    if (shouldBeDark) {
      document.documentElement.classList.add("dark")
    } else {
      document.documentElement.classList.remove("dark")
    }
  }, [])

  const toggleDark = () => {
    const next = !isDark
    setIsDark(next)
    if (next) {
      document.documentElement.classList.add("dark")
      localStorage.setItem("theme", "dark")
    } else {
      document.documentElement.classList.remove("dark")
      localStorage.setItem("theme", "light")
    }
  }

  return (
    <div className="bg-blue-100 dark:bg-slate-900 backdrop-blur-xl border-b border-slate-200/50 dark:border-slate-700/50 px-6 py-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <h1 className="text-xl font-bold text-slate-800 dark:text-slate-100 hidden md:block">Panel de Administración</h1>
        </div>

        <div className="flex items-center space-x-3">
          <ConnectedUsersPanel />

          <button
            onClick={toggleDark}
            title={isDark ? "Cambiar a modo claro" : "Cambiar a modo oscuro"}
            className="p-2.5 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            {isDark ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
          </button>

          <div className="pl-3 text-right">
            <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">{displayName}</p>
            <p className="text-xs text-slate-500 dark:text-slate-300">{session?.user?.role_name ?? "Sesion activa"}</p>
          </div>

          <div className="ml-4 h-10 w-10 relative rounded-full overflow-hidden border-2 border-slate-200 dark:border-slate-700">
            <Image src="/pedrito.png" alt="pedrito" fill className="object-cover" />
          </div>
        </div>
      </div>
    </div>
  )
}