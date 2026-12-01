"use client"

import { useMemo, useState } from "react"
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"
import { Card, CardContent, CardHeader, CardTitle, Skeleton } from "@/app/components/ui"

type SectorChartProps = {
  data: Array<{ label: string; value: number }>
  isLoading?: boolean
}

const CHART_VIEWPORT_HEIGHT = "33rem"

export function SectorChart({ data, isLoading }: SectorChartProps) {
  const [search, setSearch] = useState("")

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    const sorted = [...data].sort((a, b) => b.value - a.value)
    if (!q) return sorted
    return sorted.filter((item) => item.label.toLowerCase().includes(q))
  }, [data, search])

  const chartHeight = Math.max(filtered.length * 30, 420)

  const subtitle = search.trim()
    ? `${filtered.length} resultado${filtered.length === 1 ? "" : "s"}`
    : `${data.length} urbanizaciones`

  return (
    <Card>
      <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <CardTitle className="text-base font-semibold">Distribucion por Sector</CardTitle>
          <p className="text-sm text-slate-500 dark:text-slate-300">{subtitle}</p>
        </div>
        <input
          type="search"
          placeholder="Filtrar por urbanizacion..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full shrink-0 sm:w-64 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-200"
        />
      </CardHeader>
      <CardContent className="px-3 py-3">
        {isLoading ? (
          <Skeleton className="h-[33rem] w-full" />
        ) : filtered.length === 0 ? (
          <div className="flex h-[33rem] items-center justify-center text-sm text-slate-400">
            {search.trim() ? "No se encontraron urbanizaciones" : "Sin datos"}
          </div>
        ) : (
          <div className="overflow-y-auto pr-1" style={{ height: CHART_VIEWPORT_HEIGHT }}>
            <div style={{ height: chartHeight }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={filtered}
                  layout="vertical"
                  margin={{ top: 8, right: 24, left: 8, bottom: 8 }}
                  barCategoryGap="18%"
                >
                  <CartesianGrid strokeDasharray="3 3" className="stroke-slate-200 dark:stroke-slate-700" />
                  <XAxis type="number" tick={{ fontSize: 12 }} axisLine={false} tickLine={false} />
                  <YAxis
                    type="category"
                    dataKey="label"
                    width={180}
                    tick={{ fontSize: 12 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip formatter={(value: number) => [value.toLocaleString("es-VE"), "Ciudadanos"]} />
                  <Bar dataKey="value" barSize={22} radius={[0, 8, 8, 0]} fill="#22c55e" isAnimationActive={false} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
