"use client"

import { useEffect, useRef, useState } from "react"
import { useRouter } from "next/navigation"
import dynamic from "next/dynamic"
import { PenLine, Plus, Trash2, Users, Briefcase, TrendingUp } from "lucide-react"
import { Button, Card, CardContent, CardHeader, CardTitle, Skeleton } from "@/app/components/ui"

const PromoterServiceChart = dynamic(
  () => import("@/app/components/charts/PromoterServiceChart").then((m) => m.PromoterServiceChart),
  { ssr: false, loading: () => <Skeleton className="h-80 w-full" /> }
)

type Promoter = {
  promoter_id: number
  name: string
  citizen_id: number
  citizen?: { citizen_id: number; first_name: string; last_name: string; dni: string } | null
  _count?: { events: number; services: number }
}

export default function PromotersPageClient() {
  const router = useRouter()
  const [promoters, setPromoters] = useState<Promoter[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [editName, setEditName] = useState("")
  const [citizenSearch, setCitizenSearch] = useState("")
  const [citizenResults, setCitizenResults] = useState<Array<{ citizen_id: number; first_name: string; last_name: string; dni: string }>>([])
  const [searchOpen, setSearchOpen] = useState(false)
  const [searchLoading, setSearchLoading] = useState(false)
  const searchRef = useRef<HTMLDivElement>(null)

  const fetchPromoters = async () => {
    try {
      const res = await fetch("/api/promoter")
      if (res.ok) setPromoters(await res.json())
    } catch {} finally {
      setIsLoading(false)
    }
  }

  useEffect(() => { fetchPromoters() }, [])

  const searchCitizens = async (term: string) => {
    if (term.length < 2) { setCitizenResults([]); return }
    setSearchLoading(true)
    try {
      const res = await fetch(`/api/citizen?search=${encodeURIComponent(term)}`)
      if (res.ok) {
        const data = await res.json()
        const existingIds = new Set(promoters.map(p => p.citizen_id).filter(Boolean))
        setCitizenResults(data.filter((c: any) => !existingIds.has(c.citizen_id)))
      }
    } catch {} finally {
      setSearchLoading(false)
    }
  }

  useEffect(() => { searchCitizens(citizenSearch) }, [citizenSearch])

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) setSearchOpen(false)
    }
    document.addEventListener("mousedown", handler)
    return () => document.removeEventListener("mousedown", handler)
  }, [])

  const handleMakePromoter = async (c: { citizen_id: number; first_name: string; last_name: string; dni: string }) => {
    try {
      const res = await fetch("/api/promoter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ citizen_id: c.citizen_id })
      })
      if (res.ok) {
        setCitizenSearch("")
        setCitizenResults([])
        setSearchOpen(false)
        await fetchPromoters()
      }
    } catch {}
  }

  const handleUpdate = async (id: number) => {
    const name = editName.trim()
    if (!name) return
    try {
      const res = await fetch(`/api/promoter/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name })
      })
      if (res.ok) {
        setEditingId(null)
        setEditName("")
        await fetchPromoters()
      }
    } catch {}
  }

  const handleDelete = async (id: number) => {
    try {
      const res = await fetch(`/api/promoter/${id}`, { method: "DELETE" })
      if (res.ok) await fetchPromoters()
    } catch {}
  }

  const totalServices = promoters.reduce((sum, p) => sum + (p._count?.services ?? 0), 0)
  const totalEvents = promoters.reduce((sum, p) => sum + (p._count?.events ?? 0), 0)

  const chartData = promoters
    .map((p) => ({
      label: p.name,
      value: p._count?.events ?? 0,
      percentage: totalEvents > 0 ? Math.round(((p._count?.events ?? 0) / totalEvents) * 100) : 0
    }))
    .sort((a, b) => b.value - a.value)

  const summary = [
    { label: "Promotores", value: promoters.length, icon: Users, accent: "bg-blue-100 text-blue-700" },
    { label: "Servicios totales", value: totalServices, icon: Briefcase, accent: "bg-violet-100 text-violet-700" },
    { label: "Eventos totales", value: totalEvents, icon: TrendingUp, accent: "bg-emerald-100 text-emerald-700" },
  ]

  return (
    <div className="flex-1 overflow-y-auto p-6 space-y-6">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold text-slate-900 dark:text-white">Promotores</h1>
        <p className="text-sm text-slate-500 dark:text-slate-300">Gestión de promotores y estadísticas de servicios</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {summary.map((item) => {
          const Icon = item.icon
          return (
            <Card key={item.label} className="border-0 bg-gradient-to-br from-white to-slate-50 shadow-sm dark:from-slate-900 dark:to-slate-900/60">
              <CardContent className="flex items-center justify-between p-5">
                <div>
                  <p className="text-sm text-slate-500 dark:text-slate-300">{item.label}</p>
                  <p className="text-2xl font-bold text-slate-900 dark:text-white">
                    {isLoading ? "..." : item.value}
                  </p>
                </div>
                <span className={`flex h-12 w-12 items-center justify-center rounded-xl ${item.accent} dark:bg-slate-800 dark:text-white`}>
                  <Icon className="h-6 w-6" />
                </span>
              </CardContent>
            </Card>
          )
        })}
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <PromoterServiceChart data={chartData} isLoading={isLoading} />
        </div>
        <div className="lg:col-span-1">
          <Card className="h-full">
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-base font-semibold">Lista de Promotores</CardTitle>
                <p className="text-sm text-slate-500">Crear, editar o eliminar</p>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {/* Buscar ciudadano para hacerlo promotor */}
              <div ref={searchRef} className="relative">
                <div className="flex items-center rounded-lg border border-slate-300 bg-white px-3 py-2 dark:border-slate-600 dark:bg-slate-800">
                  <span className="text-slate-400 mr-2">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
                  </span>
                  <input
                    type="text"
                    value={citizenSearch}
                    onChange={(e) => { setCitizenSearch(e.target.value); setSearchOpen(true) }}
                    onFocus={() => setSearchOpen(true)}
                    placeholder="Buscar ciudadano por cédula o nombre..."
                    className="w-full bg-transparent text-sm text-slate-700 outline-none placeholder:text-slate-400 dark:text-slate-200"
                  />
                  {searchLoading && (
                    <div className="ml-2 h-4 w-4 animate-spin rounded-full border-2 border-sky-500 border-t-transparent" />
                  )}
                </div>
                {searchOpen && citizenSearch.length >= 2 && (
                  <div className="absolute z-50 mt-1 w-full rounded-lg border border-slate-200 bg-white shadow-lg dark:border-slate-700 dark:bg-slate-800">
                    {citizenResults.length === 0 ? (
                      <div className="p-3 text-center text-sm text-slate-400">
                        {searchLoading ? "Buscando..." : "Sin resultados"}
                      </div>
                    ) : (
                      <ul className="max-h-56 overflow-y-auto py-1">
                        {citizenResults.map((c) => (
                          <li key={c.citizen_id}>
                            <button
                              type="button"
                              onClick={() => handleMakePromoter(c)}
                              className="w-full px-3 py-2 text-left text-sm hover:bg-sky-50 dark:hover:bg-sky-900/20 flex justify-between items-center"
                            >
                              <span>
                                <span className="text-slate-700 dark:text-slate-200">{c.first_name} {c.last_name}</span>
                                <span className="ml-2 text-xs text-sky-600 dark:text-sky-400">
                                  <Plus size={12} className="inline mr-0.5" />Hacer promotor
                                </span>
                              </span>
                              <span className="text-xs text-slate-400">{c.dni}</span>
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
              </div>

              {isLoading ? (
                <div className="space-y-2">
                  <Skeleton className="h-8 w-full" />
                  <Skeleton className="h-8 w-full" />
                  <Skeleton className="h-8 w-full" />
                </div>
              ) : promoters.length === 0 ? (
                <p className="text-center text-sm text-slate-400 py-4">No hay promotores registrados</p>
              ) : (
                <ul className="max-h-96 overflow-y-auto space-y-1">
                  {promoters.map((p) => (
                    <li key={p.promoter_id} className="flex items-center justify-between rounded-lg border border-slate-100 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-800">
                      {editingId === p.promoter_id ? (
                        <div className="flex flex-1 gap-2">
                          <input
                            type="text"
                            value={editName}
                            onChange={(e) => setEditName(e.target.value)}
                            onKeyDown={(e) => { if (e.key === "Enter") handleUpdate(p.promoter_id) }}
                            className="flex-1 rounded border border-slate-300 px-2 py-0.5 text-sm dark:border-slate-600 dark:bg-slate-700 dark:text-white"
                            autoFocus
                          />
                          <button onClick={() => handleUpdate(p.promoter_id)} className="text-xs text-sky-600 hover:text-sky-700 font-medium">Guardar</button>
                          <button onClick={() => { setEditingId(null); setEditName("") }} className="text-xs text-slate-400 hover:text-slate-600">Cancelar</button>
                        </div>
                      ) : (
                        <>
                          <div className="flex-1">
                            <button
                              onClick={() => router.push(`/dashboard/citizen/${p.citizen_id}`)}
                              className="text-sm font-medium text-slate-800 hover:text-sky-600 dark:text-white dark:hover:text-sky-400 text-left"
                            >
                              {p.name}
                            </button>
                            <div className="flex gap-2 mt-0.5 text-xs text-slate-400">
                              <span>{p.citizen?.dni}</span>
                              <span>·</span>
                              <span>{p._count?.services ?? 0} servicios</span>
                              <span>{p._count?.events ?? 0} eventos</span>
                            </div>
                          </div>
                          <div className="flex gap-1 ml-2">
                            <button
                              onClick={() => { setEditingId(p.promoter_id); setEditName(p.name) }}
                              className="rounded p-1 text-slate-400 hover:text-sky-600 hover:bg-sky-50 dark:hover:bg-slate-700"
                            >
                              <PenLine size={14} />
                            </button>
                            <button
                              onClick={() => handleDelete(p.promoter_id)}
                              className="rounded p-1 text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-slate-700"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
