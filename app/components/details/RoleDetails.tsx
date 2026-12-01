"use client"

import { RoleType } from "@/app/types"

interface RoleDetailsProps {
  data: RoleType | null
}

export default function RoleDetails({ data }: RoleDetailsProps) {
  if (!data) return <p className="text-slate-600 dark:text-slate-300">Sin datos para mostrar.</p>

  return (
    <div className="space-y-4">
      <div>
        <p className="text-sm text-slate-500 dark:text-slate-400">Nombre</p>
        <p className="text-lg font-semibold text-slate-800 dark:text-white">{data.role_name}</p>
      </div>
      <div>
        <p className="text-sm text-slate-500 dark:text-slate-400">Descripción</p>
        <p className="text-slate-800 dark:text-white whitespace-pre-wrap">{data.description || "Sin descripción"}</p>
      </div>
    </div>
  )
}
