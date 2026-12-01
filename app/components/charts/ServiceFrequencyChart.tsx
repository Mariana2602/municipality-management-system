"use client"

import { useEffect, useState } from "react"
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from "recharts"

interface ServiceFrequencyDatum {
  service_name: string
  count: number
}

interface ServiceFrequencyChartProps {
  data: ServiceFrequencyDatum[]
}

const COLORS = ["#3b82f6", "#8b5cf6", "#06b6d4", "#10b981", "#f59e0b", "#ef4444", "#ec4899", "#6366f1"]

function useIsDark() {
  const [isDark, setIsDark] = useState(false)
  useEffect(() => {
    const check = () => setIsDark(document.documentElement.classList.contains("dark"))
    check()
    const observer = new MutationObserver(check)
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] })
    return () => observer.disconnect()
  }, [])
  return isDark
}

export default function ServiceFrequencyChart({ data }: ServiceFrequencyChartProps) {
  const isDark = useIsDark()

  if (data.length === 0) {
    return (
      <div className="flex items-center justify-center h-48 text-sm text-slate-400 dark:text-slate-500">
        Sin datos suficientes para mostrar gráfico
      </div>
    )
  }

  const tooltipStyle = isDark
    ? { borderRadius: "8px", border: "1px solid #475569", backgroundColor: "#1e293b", fontSize: "12px" }
    : { borderRadius: "8px", border: "1px solid #e2e8f0", backgroundColor: "#fff", fontSize: "12px" }

  return (
    <ResponsiveContainer width="100%" height={Math.max(180, data.length * 40 + 40)}>
      <BarChart
        data={data.slice().sort((a, b) => b.count - a.count)}
        layout="vertical"
        margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
      >
        <CartesianGrid strokeDasharray="3 3" className="stroke-slate-200 dark:stroke-slate-700" />
        <XAxis
          type="number"
          allowDecimals={false}
          tick={{ fontSize: 12 }}
          className="text-slate-500 dark:text-slate-400"
        />
        <YAxis
          type="category"
          dataKey="service_name"
          width={140}
          tick={{ fontSize: 12 }}
          className="text-slate-500 dark:text-slate-400"
        />
        <Tooltip
          contentStyle={tooltipStyle}
          labelStyle={{ fontWeight: "bold" }}
          formatter={(value: number) => [`${value} participaciones`, "Frecuencia"]}
        />
        <Bar dataKey="count" radius={[0, 4, 4, 0]} barSize={20}>
          {data.map((_, index) => (
            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  )
}
