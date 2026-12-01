"use client"

import dynamic from "next/dynamic"
import { Card, CardHeader, CardTitle, Skeleton } from "@/app/components/ui"

const PromotersPageClient = dynamic(() => import("./PromoterDashboardClient"), {
  ssr: false,
  loading: () => (
    <div className="flex-1 overflow-y-auto p-6 space-y-6">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold text-slate-900 dark:text-white">Promotores</h1>
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <Skeleton className="h-24 rounded-xl" />
        <Skeleton className="h-24 rounded-xl" />
        <Skeleton className="h-24 rounded-xl" />
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <Skeleton className="lg:col-span-2 h-96 rounded-xl" />
        <Skeleton className="lg:col-span-1 h-96 rounded-xl" />
      </div>
    </div>
  ),
})

export default function PromotersPage() {
  return <PromotersPageClient />
}
