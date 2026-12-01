"use client"

import React from 'react'

export type RecentRegistrationPoint = {
  monthLabel: string
  count: number
}

export default function RecentRegistrationsChart({ data }: { data: RecentRegistrationPoint[] }) {
  const max = Math.max(1, ...data.map(d => d.count))
  return (
    <div className="h-64 flex items-end justify-between pt-4">
      {data.map((d, idx) => (
        <div key={idx} className="flex flex-col items-center">
          <div
            className="w-10 rounded-t-lg transition-all duration-300"
            style={{ height: `${Math.round((d.count / max) * 100)}%`, backgroundColor: '#2563eb' }}
          />
          <span className="mt-2 text-xs text-gray-500">{d.monthLabel}</span>
        </div>
      ))}
    </div>
  )
}
