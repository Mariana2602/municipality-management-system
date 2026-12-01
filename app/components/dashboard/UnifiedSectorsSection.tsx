"use client"

import Link from "next/link"
import { useMemo, useState } from "react"
import { FoldVertical } from "lucide-react"
import { UnifiedSectorEntry } from "@/app/lib/analytics/citizenAnalytics"
import { Card, CardContent, CardHeader, CardTitle } from "@/app/components/ui"

type UnifiedSectorsSectionProps = {
  data: UnifiedSectorEntry[]
}

export function UnifiedSectorsSection({ data }: UnifiedSectorsSectionProps) {
  const [search, setSearch] = useState("")

  const filtered = useMemo(() => {
    if (!search.trim()) return data
    const q = search.toLowerCase()
    return data.filter(
      (u) =>
        u.canonical.toLowerCase().includes(q) ||
        u.variants.some((v) => v.toLowerCase().includes(q))
    )
  }, [data, search])

  return (
    <Card className="border-0 shadow-sm overflow-hidden">
      <CardHeader className="flex flex-col gap-4 pb-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1">
          <CardTitle className="text-base font-semibold">Unificación de sectores</CardTitle>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Urbanizaciones agrupadas bajo un nombre canónico para normalizar el Excel.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center rounded-full bg-violet-100 px-3 py-1 text-xs font-medium text-violet-700 dark:bg-violet-900/40 dark:text-violet-100">
            {data.length} grupos
          </span>
          <Link
            href="/dashboard/community"
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <FoldVertical className="h-4 w-4" />
            Gestionar unificaciones
          </Link>
        </div>
      </CardHeader>
      <CardContent className="space-y-4 p-0 pb-4">
        <div className="px-6">
          <input
            type="search"
            placeholder="Buscar por nombre canónico o variante..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full sm:w-80 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-violet-200"
          />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500 dark:bg-slate-800 dark:text-slate-300">
              <tr className="border-y border-slate-100 dark:border-slate-800">
                <th className="px-6 py-3 font-semibold">Nombre canónico</th>
                <th className="px-4 py-3 font-semibold">Variantes unificadas</th>
                <th className="px-6 py-3 font-semibold text-right">Ciudadanos</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={3} className="px-6 py-10 text-center text-slate-400">
                    {data.length === 0
                      ? "Sin unificaciones creadas. Gestiona sectores para agrupar variantes del Excel."
                      : "No se encontraron registros"}
                  </td>
                </tr>
              ) : (
                filtered.map((u) => (
                  <tr key={u.canonical} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="px-6 py-2.5 font-medium text-slate-800 dark:text-white">{u.canonical}</td>
                    <td className="px-4 py-2.5 text-slate-500 dark:text-slate-400 text-xs">
                      {u.variants.length === 0 ? (
                        <span className="text-slate-400">—</span>
                      ) : (
                        <div className="flex flex-wrap gap-1">
                          {u.variants.map((v) => (
                            <span
                              key={v}
                              className="inline-flex items-center rounded-full bg-slate-100 px-2 py-0.5 text-slate-600 dark:bg-slate-700 dark:text-slate-300"
                            >
                              {v}
                            </span>
                          ))}
                        </div>
                      )}
                    </td>
                    <td className="px-6 py-2.5 text-right text-slate-500 dark:text-slate-400">{u.count.toLocaleString("es-VE")}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  )
}
