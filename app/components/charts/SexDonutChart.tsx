"use client"

import React from 'react'

export type SexDistributionItem = {
  label: string
  percentage: number
}

const COLORS: Record<string, string> = {
  Femenino: '#2563eb',
  Masculino: '#14b8a6',
  Otro: '#9ca3af'
}

export default function SexDonutChart({ data }: { data: SexDistributionItem[] }) {
  const radius = 80
  const innerRadius = 50
  const cx = 100
  const cy = 100

  const total = data.reduce((sum, d) => sum + d.percentage, 0) || 1
  let cumulative = 0

  const arcs = data.map((d, idx) => {
    const startAngle = (cumulative / total) * 2 * Math.PI
    cumulative += d.percentage
    const endAngle = (cumulative / total) * 2 * Math.PI

    const x1 = cx + radius * Math.cos(startAngle)
    const y1 = cy + radius * Math.sin(startAngle)
    const x2 = cx + radius * Math.cos(endAngle)
    const y2 = cy + radius * Math.sin(endAngle)
    const largeArc = endAngle - startAngle > Math.PI ? 1 : 0

    const outerArc = `M ${cx} ${cy} L ${x1} ${y1} A ${radius} ${radius} 0 ${largeArc} 1 ${x2} ${y2} Z`
    const innerX1 = cx + innerRadius * Math.cos(endAngle)
    const innerY1 = cy + innerRadius * Math.sin(endAngle)
    const innerX2 = cx + innerRadius * Math.cos(startAngle)
    const innerY2 = cy + innerRadius * Math.sin(startAngle)
    const innerArc = `M ${cx} ${cy} L ${innerX1} ${innerY1} A ${innerRadius} ${innerRadius} 0 ${largeArc} 0 ${innerX2} ${innerY2} Z`

    return { path: `${outerArc} ${innerArc}`, color: COLORS[d.label] || '#2563eb', label: d.label, value: d.percentage }
  })

  return (
    <div className="h-48 flex items-center justify-center">
      <svg width={200} height={200}>
        <circle cx={cx} cy={cy} r={innerRadius} fill="#fff" />
        {arcs.map((a, i) => (
          <path key={i} d={a.path} fill={a.color} opacity={0.9} />
        ))}
      </svg>
    </div>
  )
}
