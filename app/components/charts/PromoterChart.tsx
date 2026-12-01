"use client"

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"
import { Card, CardContent, CardHeader, CardTitle, Skeleton } from "@/app/components/ui"

type PromoterChartProps = {
  data: Array<{ label: string; value: number }>
  isLoading?: boolean
}

export function PromoterChart({ data, isLoading }: PromoterChartProps) {
  const chartWidth = Math.max(data.length * 60, 480)

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle className="text-base font-semibold">Promotores</CardTitle>
        <p className="text-sm text-slate-500">Ciudadanos VIP por promotor</p>
      </CardHeader>
      <CardContent className="h-72">
        {isLoading ? (
          <Skeleton className="h-full w-full" />
        ) : (
          <div className="h-full overflow-x-auto">
            <div style={{ width: chartWidth, height: "100%" }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data} margin={{ top: 12, right: 12, left: 0, bottom: 32 }}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-slate-200 dark:stroke-slate-700" />
                  <XAxis dataKey="label" tick={{ fontSize: 11 }} axisLine={false} tickLine={false} interval={0} angle={-15} textAnchor="end" height={50} />
                  <YAxis tick={{ fontSize: 12 }} axisLine={false} tickLine={false} />
                  <Tooltip />
                  <Bar dataKey="value" radius={[8, 8, 0, 0]} fill="#0ea5e9" isAnimationActive={false} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
