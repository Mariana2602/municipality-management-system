"use client"

import { useMemo, useState } from "react"
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"
import { Card, CardContent, CardHeader, CardTitle, Skeleton } from "@/app/components/ui"

type PollingStationChartProps = {
  data: Array<{ label: string; value: number }>
  isLoading?: boolean
}

const truncate = (text: string, max = 26) => {
  if (text.length <= max) return text
  return `${text.slice(0, max - 1)}…`
}

export function PollingStationChart({ data, isLoading }: PollingStationChartProps) {
  const [search, setSearch] = useState("")

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    const sorted = [...data].sort((a, b) => b.value - a.value)
    if (!q) return sorted.slice(0, 14)
    return sorted.filter((item) => item.label.toLowerCase().includes(q))
  }, [data, search])

  const chartData = filtered.map((item) => ({
    ...item,
    shortLabel: truncate(item.label, 28),
  }))

  const subtitle = search.trim()
    ? `${filtered.length} resultado${filtered.length === 1 ? "" : "s"}`
    : "Top 14 por cantidad"

  return (
    <Card className="h-full">
      <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <CardTitle className="text-base font-semibold">Centros electorales</CardTitle>
          <p className="text-sm text-slate-500 dark:text-slate-300">{subtitle}</p>
        </div>
        <input
          type="search"
          placeholder="Filtrar por nombre..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full shrink-0 sm:w-64 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-200"
        />
      </CardHeader>
      <CardContent className="h-[33rem] px-3 py-3">
        {isLoading ? (
          <Skeleton className="h-full w-full" />
        ) : chartData.length === 0 ? (
          <div className="flex h-full items-center justify-center text-sm text-slate-400">
            {search.trim() ? "No se encontraron centros electorales" : "Sin datos"}
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} layout="vertical" margin={{ top: 6, right: 8, left: 0, bottom: 6 }} barCategoryGap="18%">
              <CartesianGrid strokeDasharray="3 3" className="stroke-slate-200 dark:stroke-slate-700" />
              <XAxis type="number" tick={{ fontSize: 12 }} axisLine={false} tickLine={false} />
              <YAxis
                type="category"
                dataKey="shortLabel"
                width={168}
                tick={{ fontSize: 12 }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                formatter={(value: number) => [value.toLocaleString("es-VE"), "Cantidad"]}
                labelFormatter={(_label, payload) => payload?.[0]?.payload?.label ?? ""}
              />
              <Bar dataKey="value" barSize={23} radius={[0, 8, 8, 0]} fill="#0ea5e9" isAnimationActive={false} />
            </BarChart>
          </ResponsiveContainer>
        )}
      </CardContent>
    </Card>
  )
}
