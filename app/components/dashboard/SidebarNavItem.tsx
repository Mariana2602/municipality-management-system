"use client"

import type { ComponentType } from "react"
import { useRef, useState } from "react"
import { createPortal } from "react-dom"

type SidebarNavItemProps = {
  label: string
  collapsed: boolean
  isActive: boolean
  icon: ComponentType<{ className?: string }>
  onClick: () => void
  variant?: "default" | "danger"
}

export default function SidebarNavItem({
  label,
  collapsed,
  isActive,
  icon: Icon,
  onClick,
  variant = "default",
}: SidebarNavItemProps) {
  const buttonRef = useRef<HTMLButtonElement>(null)
  const [tooltip, setTooltip] = useState<{ top: number; left: number } | null>(null)

  const showTooltip = () => {
    if (!collapsed || !buttonRef.current) return
    const rect = buttonRef.current.getBoundingClientRect()
    setTooltip({
      top: rect.top + rect.height / 2,
      left: rect.right + 10,
    })
  }

  const hideTooltip = () => setTooltip(null)

  const baseClass =
    variant === "danger"
      ? "bg-red-400 hover:bg-red-500 text-white"
      : isActive
        ? "bg-linear-to-r from-blue-300 to-slate-200 text-black dark:text-white"
        : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/50"

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        onClick={onClick}
        onMouseEnter={showTooltip}
        onMouseLeave={hideTooltip}
        onFocus={showTooltip}
        onBlur={hideTooltip}
        className={`relative w-full flex items-center p-3 rounded-xl transition-colors duration-150 ${collapsed ? "justify-center" : ""} ${baseClass}`}
      >
        <Icon className="w-5 h-5 shrink-0" />
        {!collapsed ? <span className="font-medium ml-2">{label}</span> : null}
      </button>

      {collapsed && tooltip && typeof document !== "undefined"
        ? createPortal(
            <span
              role="tooltip"
              className="pointer-events-none fixed z-[100] -translate-y-1/2 whitespace-nowrap rounded-lg bg-slate-800 px-3 py-2 text-sm font-medium text-white shadow-lg dark:bg-slate-950"
              style={{ top: tooltip.top, left: tooltip.left }}
            >
              {label}
            </span>,
            document.body
          )
        : null}
    </>
  )
}
