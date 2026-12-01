"use client"

import { CommunityType } from "@/app/types"

interface CommunityDetailsProps {
  data: CommunityType | null
}

export default function CommunityDetails({ data }: CommunityDetailsProps) {
  if (!data) return <p className="text-slate-600 dark:text-slate-300">Sin datos para mostrar.</p>

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <p className="text-sm text-slate-500 dark:text-slate-400">ID</p>
          <p className="text-lg font-semibold text-slate-800 dark:text-white">{data.community_id ?? "--"}</p>
        </div>
        <div>
          <p className="text-sm text-slate-500 dark:text-slate-400">Número</p>
          <p className="text-lg font-semibold text-slate-800 dark:text-white">{data.community_number}</p>
        </div>
        <div>
          <p className="text-sm text-slate-500 dark:text-slate-400">Nombre corto</p>
          <p className="text-lg font-semibold text-slate-800 dark:text-white">{data.short_name}</p>
        </div>
      </div>
      <div>
        <p className="text-sm text-slate-500 dark:text-slate-400">Nombre completo</p>
        <p className="text-slate-800 dark:text-white whitespace-pre-wrap">{data.full_name}</p>
      </div>
    </div>
  )
}
