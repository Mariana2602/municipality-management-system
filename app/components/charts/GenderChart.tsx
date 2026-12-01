"use client"

import { Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts"
import { Card, CardContent, CardHeader, CardTitle, Skeleton } from "@/app/components/ui"

type GenderChartProps = {
  data: Array<{ label: string; value: number }>
  isLoading?: boolean
}

const COLORS = ["#2563eb", "#14b8a6", "#94a3b8", "#f59e0b"]

const normalizeGenderLabel = (label: string) => label.trim().toLowerCase()

const displayGenderLabel = (label: string) => {
  const normalized = normalizeGenderLabel(label)
  if (normalized === "masculino") return "Masculino"
  if (normalized === "femenino") return "Femenino"
  if (normalized === "otro") return "Otro"
  return label.trim() || "Sin dato"
}

export function GenderChart({ data, isLoading }: GenderChartProps) {
  const mergedData = Object.values(
    data.reduce<Record<string, { label: string; value: number }>>((acc, item) => {
      const key = normalizeGenderLabel(item.label)
      if (!key) return acc
      if (!acc[key]) {
        acc[key] = { label: displayGenderLabel(item.label), value: 0 }
      }
      acc[key].value += Number(item.value) || 0
      return acc
    }, {})
  )

  const total = mergedData.reduce((sum, item) => sum + item.value, 0)

  const formatTooltip = (value: number, name: string) => {
    const count = Number(value) || 0
    const pct = total > 0 ? (count / total) * 100 : 0
    return [`${count.toLocaleString("es-VE")} (${pct.toFixed(1)}%)`, name]
  }

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle className="text-base font-semibold">Distribución por sexo</CardTitle>
        <p className="text-sm text-slate-500 dark:text-slate-300">Porcentaje sobre el total</p>
      </CardHeader>
      <CardContent className="h-80">
        {isLoading ? (
          <Skeleton className="h-full w-full" />
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={mergedData}
                dataKey="value"
                nameKey="label"
                innerRadius={45}
                outerRadius={75}
                cy="40%"
                paddingAngle={2}
              >
                {mergedData.map((entry, index) => (
                  <Cell key={`cell-${entry.label}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip formatter={formatTooltip} />
              <Legend
                verticalAlign="bottom"
                align="center"
                iconType="circle"
                iconSize={10}
                wrapperStyle={{ fontSize: "12px", paddingTop: "8px" }}
              />
            </PieChart>
          </ResponsiveContainer>
        )}
      </CardContent>
    </Card>
  )
}
