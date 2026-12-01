"use client"

import dynamic from "next/dynamic"
import { BarChart3, Building2, MapPin, Users, Star } from "lucide-react"
import { CitizenDashboardData } from "@/app/lib/analytics/citizenAnalytics"
import { Card, CardContent, Skeleton } from "@/app/components/ui"

const PollingStationChart = dynamic(() => import("@/app/components/charts/PollingStationChart").then((m) => m.PollingStationChart), {
  ssr: false,
  loading: () => <Skeleton className="h-72 w-full" />,
})

const SectorChart = dynamic(() => import("@/app/components/charts/SectorChart").then((m) => m.SectorChart), {
  ssr: false,
  loading: () => <Skeleton className="h-96 w-full" />,
})

const AgeChart = dynamic(() => import("@/app/components/charts/AgeChart").then((m) => m.AgeChart), {
  ssr: false,
  loading: () => <Skeleton className="h-72 w-full" />,
})

const GenderChart = dynamic(() => import("@/app/components/charts/GenderChart").then((m) => m.GenderChart), {
  ssr: false,
  loading: () => <Skeleton className="h-72 w-full" />,
})

const CommunityChart = dynamic(() => import("@/app/components/charts/CommunityChart").then((m) => m.CommunityChart), {
  ssr: false,
  loading: () => <Skeleton className="h-72 w-full" />,
})

type VipDashboardClientProps = {
  data: CitizenDashboardData
}

export function VipDashboardClient({ data }: VipDashboardClientProps) {
  const summary = [
    { label: "Ciudadanos VIP", value: data.totalCitizens.toLocaleString("es-VE"), icon: Star, accent: "bg-amber-100 text-amber-700" },
    { label: "Sectores con VIPs", value: data.sectors.length.toLocaleString("es-VE"), icon: MapPin, accent: "bg-blue-100 text-blue-700" },
    { label: "C. Electorales con VIPs", value: data.pollingStations.length.toLocaleString("es-VE"), icon: BarChart3, accent: "bg-emerald-100 text-emerald-700" },
    { label: "Comunidades con VIPs", value: data.communities.length.toLocaleString("es-VE"), icon: Building2, accent: "bg-violet-100 text-violet-700" },
  ]

  return (
    <div className="flex-1 overflow-y-auto p-6 space-y-6">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold text-slate-900 dark:text-white">Dashboard VIP</h1>
        <p className="text-sm text-slate-500 dark:text-slate-300">Visión general estadística exclusiva para ciudadanos marcados como VIP</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {summary.map((item) => {
          const Icon = item.icon
          return (
            <Card key={item.label} className="border-0 bg-gradient-to-br from-white to-slate-50 shadow-sm dark:from-slate-900 dark:to-slate-900/60">
              <CardContent className="flex items-center justify-between p-5">
                <div>
                  <p className="text-sm text-slate-500 dark:text-slate-300">{item.label}</p>
                  <p className="text-2xl font-bold text-slate-900 dark:text-white">{item.value}</p>
                </div>
                <span className={`flex h-12 w-12 items-center justify-center rounded-xl ${item.accent} dark:bg-slate-800 dark:text-white`}>
                  <Icon className="h-6 w-6" />
                </span>
              </CardContent>
            </Card>
          )
        })}
      </div>

      <div className="grid auto-rows-fr gap-4 lg:grid-cols-6">
        <div className="lg:col-span-6"><PollingStationChart data={data.pollingStations} /></div>
        <div className="lg:col-span-2"><GenderChart data={data.sexDistribution} /></div>
        <div className="lg:col-span-2"><AgeChart data={data.ageRanges} /></div>
        <div className="lg:col-span-2"><CommunityChart data={data.communities} /></div>
      </div>

      <SectorChart data={data.sectors} />
    </div>
  )
}
