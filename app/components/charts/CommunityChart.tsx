"use client"

import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts"
import { Card, CardContent, CardHeader, CardTitle, Skeleton } from "@/app/components/ui"

type CommunityChartProps = {
  data: Array<{ label: string; value: number }>
  isLoading?: boolean
}

const COLORS = ["#a855f7", "#9333ea", "#7e22ce", "#6b21a8", "#c084fc", "#d8b4fe", "#581c87", "#94a3b8"]

const MAX_SLICES = 8

function buildChartData(data: Array<{ label: string; value: number }>) {
  const sorted = [...data].sort((a, b) => b.value - a.value)
  const top = sorted.slice(0, MAX_SLICES)
  const othersTotal = sorted.slice(MAX_SLICES).reduce((sum, item) => sum + item.value, 0)

  if (othersTotal > 0) {
    return [...top, { label: "Otros", value: othersTotal }]
  }

  return top
}

export function CommunityChart({ data, isLoading }: CommunityChartProps) {
  const chartData = buildChartData(data)
  const total = chartData.reduce((sum, item) => sum + item.value, 0)

  const formatTooltip = (value: number, name: string) => {
    const count = Number(value) || 0
    const pct = total > 0 ? (count / total) * 100 : 0
    return [`${count.toLocaleString("es-VE")} (${pct.toFixed(1)}%)`, name]
  }

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle className="text-base font-semibold">Sectores</CardTitle>
        <p className="text-sm text-slate-500 dark:text-slate-300">Ciudadanos por sector</p>
      </CardHeader>
      <CardContent className="flex h-80 flex-col gap-3 py-4">
        {isLoading ? (
          <Skeleton className="h-full w-full" />
        ) : chartData.length === 0 ? (
          <div className="flex flex-1 items-center justify-center text-sm text-slate-400">Sin datos</div>
        ) : (
          <>
            <div className="min-h-[148px] flex-1">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart margin={{ top: 4, right: 4, left: 4, bottom: 4 }}>
                  <Pie
                    data={chartData}
                    dataKey="value"
                    nameKey="label"
                    cx="50%"
                    cy="50%"
                    innerRadius="52%"
                    outerRadius="88%"
                    paddingAngle={2}
                  >
                    {chartData.map((entry, index) => (
                      <Cell key={`cell-${entry.label}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={formatTooltip} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <ul className="grid shrink-0 grid-cols-2 gap-x-3 gap-y-1.5 text-xs text-slate-500 dark:text-slate-400">
              {chartData.map((entry, index) => (
                <li key={entry.label} className="flex min-w-0 items-center gap-1.5">
                  <span
                    className="h-2 w-2 shrink-0 rounded-full"
                    style={{ backgroundColor: COLORS[index % COLORS.length] }}
                  />
                  <span className="truncate" title={entry.label}>
                    {entry.label}
                  </span>
                </li>
              ))}
            </ul>
          </>
        )}
      </CardContent>
    </Card>
  )
}
