"use client"

import { useParams, useRouter } from "next/navigation"
import { useEffect, useState } from "react"
import Link from "next/link"
import { ArrowLeft, Calendar, User, HandPlatter } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle, Skeleton } from "@/app/components/ui"

type PromoterProfile = {
  promoter_id: number
  name: string
  citizen?: { citizen_id: number; first_name: string; last_name: string; dni: string } | null
  events: Array<{ event_id: number; event_name: string; event_date: string }>
  services: Array<{ service_id: number; service_name: string }>
  _count: { events: number; services: number }
}

export default function PromoterProfilePage() {
  const params = useParams()
  const router = useRouter()
  const [profile, setProfile] = useState<PromoterProfile | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!params.id) return
    fetch(`/api/promoter/${params.id}`)
      .then(async (res) => {
        if (!res.ok) throw new Error("Promotor no encontrado")
        return res.json()
      })
      .then(setProfile)
      .catch((e) => setError(e.message))
      .finally(() => setIsLoading(false))
  }, [params.id])

  if (isLoading) {
    return (
      <div className="flex-1 overflow-y-auto p-6 space-y-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-40 w-full" />
        <Skeleton className="h-60 w-full" />
      </div>
    )
  }

  if (error || !profile) {
    return (
      <div className="flex-1 overflow-y-auto p-6">
        <Card>
          <CardContent className="py-8 text-center">
            <p className="text-red-500">{error || "Promotor no encontrado"}</p>
          </CardContent>
        </Card>
      </div>
    )
  }

  const formatDate = (v?: string) => {
    if (!v) return ""
    const d = new Date(v)
    if (isNaN(d.getTime())) return ""
    return new Intl.DateTimeFormat("es-ES", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "UTC" }).format(d)
  }

  return (
    <div className="flex-1 overflow-y-auto p-6 space-y-6">
      <button onClick={() => router.back()} className="flex items-center gap-2 text-sm text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200">
        <ArrowLeft size={16} /> Volver
      </button>

      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold text-slate-900 dark:text-white">{profile.name}</h1>
        <div className="flex gap-4 text-sm text-slate-500">
          <span className="flex items-center gap-1"><Calendar size={14} /> {profile._count.events} eventos</span>
          <span className="flex items-center gap-1"><HandPlatter size={14} /> {profile._count.services} servicios</span>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {profile.citizen && (
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2"><User size={16} /> Ciudadano vinculado</CardTitle>
            </CardHeader>
            <CardContent>
              <Link href={`/dashboard/citizen/${profile.citizen.citizen_id}`} className="text-sky-600 hover:text-sky-700 font-medium">
                {profile.citizen.first_name} {profile.citizen.last_name}
              </Link>
              <p className="text-sm text-slate-500 mt-1">Cédula: {profile.citizen.dni}</p>
            </CardContent>
          </Card>
        )}

        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2"><Calendar size={16} /> Eventos ({profile.events.length})</CardTitle>
          </CardHeader>
          <CardContent>
            {profile.events.length === 0 ? (
              <p className="text-sm text-slate-400">Sin eventos asignados</p>
            ) : (
              <ul className="space-y-2">
                {profile.events.map((ev) => (
                  <li key={ev.event_id} className="flex items-center justify-between rounded-lg border border-slate-100 px-3 py-2 dark:border-slate-700">
                    <span className="text-sm font-medium text-slate-800 dark:text-white">{ev.event_name}</span>
                    <span className="text-xs text-slate-400">{formatDate(ev.event_date)}</span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2"><HandPlatter size={16} /> Servicios ({profile.services.length})</CardTitle>
          </CardHeader>
          <CardContent>
            {profile.services.length === 0 ? (
              <p className="text-sm text-slate-400">Sin servicios asignados</p>
            ) : (
              <ul className="space-y-2">
                {profile.services.map((s) => (
                  <li key={s.service_id} className="rounded-lg border border-slate-100 px-3 py-2 text-sm font-medium text-slate-800 dark:border-slate-700 dark:text-white">
                    {s.service_name}
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
