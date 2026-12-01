"use client"

import { useEffect, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle, Skeleton } from "@/app/components/ui"

type SectorEntry = { sector: string; community: string; municipality: string; count: number }
type UnifiedEntry = { canonical: string; variants: string[]; count: number }

export default function SectoresCrudoPage() {
  const [data, setData] = useState<SectorEntry[]>([])
  const [unified, setUnified] = useState<UnifiedEntry[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [search, setSearch] = useState("")

  useEffect(() => {
    Promise.all([
      fetch("/api/citizen/sector-urbanizaciones").then(r => r.ok ? r.json() : []),
      fetch("/api/urbanizacion-group").then(r => r.ok ? r.json() : []),
      fetch("/api/citizen/raw").then(r => r.ok ? r.json() : [])
    ]).then(([sectors, groups, raw]) => {
      // Tabla 1: sectores del Excel
      const rows: SectorEntry[] = []
      for (const s of sectors) {
        for (const u of s.urbanizaciones) {
          rows.push({ sector: u.name, community: s.sector_name, municipality: "", count: u.count })
        }
      }
      const sectorMuni = new Map<string, string>()
      for (const c of raw) {
        if (c.sector && !sectorMuni.has(c.sector)) sectorMuni.set(c.sector, c.municipality || "")
      }
      setData(rows.map(r => ({ ...r, municipality: sectorMuni.get(r.sector) || "" })))

      // Tabla 2: urbanizaciones unificadas
      const unifiedRows: UnifiedEntry[] = []
      for (const g of groups) {
        let total = 0
        // Sumar conteos de sector-urbanizaciones donde name coincide con canonical_name o variant_name
        for (const s of sectors) {
          for (const u of s.urbanizaciones) {
            if (u.name === g.canonical_name) total += u.count
            for (const v of g.variants) {
              if (u.name === v.variant_name) total += u.count
            }
          }
        }
        unifiedRows.push({
          canonical: g.canonical_name,
          variants: g.variants.map((v: any) => v.variant_name),
          count: total
        })
      }
      setUnified(unifiedRows.sort((a, b) => b.count - a.count))
    }).catch(() => {}).finally(() => setIsLoading(false))
  }, [])

  const filtered = search
    ? data.filter(d =>
        d.sector.toLowerCase().includes(search.toLowerCase()) ||
        d.community.toLowerCase().includes(search.toLowerCase()) ||
        d.municipality.toLowerCase().includes(search.toLowerCase())
      )
    : data

  const filteredUnified = search
    ? unified.filter(u =>
        u.canonical.toLowerCase().includes(search.toLowerCase()) ||
        u.variants.some(v => v.toLowerCase().includes(search.toLowerCase()))
      )
    : unified

  return (
    <div className="space-y-6 flex-1 overflow-y-auto p-6">
      <Card className="border-0 bg-gradient-to-r from-blue-50 via-white to-blue-50 shadow-md dark:from-slate-900 dark:via-slate-900 dark:to-slate-900">
        <CardHeader className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <CardTitle className="text-2xl">Sectores Crudos</CardTitle>
            <p className="text-sm text-slate-600 dark:text-slate-300">Lista original de sectores y urbanizaciones del Excel, mas unificaciones</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center rounded-full bg-blue-100 px-3 py-1 text-xs font-medium text-blue-700 dark:bg-blue-900/40 dark:text-blue-100">{data.length} sectores</span>
            <span className="inline-flex items-center rounded-full bg-violet-100 px-3 py-1 text-xs font-medium text-violet-700 dark:bg-violet-900/40 dark:text-violet-100">{unified.length} grupos</span>
          </div>
        </CardHeader>
        <CardContent>
          <input type="search" placeholder="Buscar por sector, urbanizacion o municipio..." value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full sm:w-80 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-200" />
        </CardContent>
      </Card>

      {isLoading ? (
        <div className="space-y-6">
          <div className="space-y-3">{[1,2,3,4,5].map(i => <Skeleton key={i} className="h-8 w-full" />)}</div>
          <Skeleton className="h-6 w-48" />
          <div className="space-y-3">{[1,2,3].map(i => <Skeleton key={i} className="h-8 w-full" />)}</div>
        </div>
      ) : (
        <>
          <Card className="border-0 shadow-sm overflow-hidden">
            <CardHeader className="pb-2"><CardTitle className="text-base">Sectores y urbanizaciones del Excel</CardTitle></CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-sm">
                  <thead className="bg-slate-50 text-xs uppercase text-slate-500 dark:bg-slate-800 dark:text-slate-300">
                    <tr className="border-b border-slate-100 dark:border-slate-800">
                      <th className="px-4 py-3 font-semibold">Sector (Excel)</th>
                      <th className="px-4 py-3 font-semibold">Comunidad (sector sistema)</th>
                      <th className="px-4 py-3 font-semibold">Municipio</th>
                      <th className="px-4 py-3 font-semibold text-right">Ciudadanos</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {filtered.length === 0 ? (
                      <tr><td colSpan={4} className="px-4 py-10 text-center text-slate-400">No se encontraron registros</td></tr>
                    ) : (
                      filtered.map((d, i) => (
                        <tr key={i} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                          <td className="px-4 py-2.5 text-slate-800 dark:text-white font-medium">{d.sector}</td>
                          <td className="px-4 py-2.5 text-slate-600 dark:text-slate-300">{d.community}</td>
                          <td className="px-4 py-2.5 text-slate-500 dark:text-slate-400 text-xs">{d.municipality || "—"}</td>
                          <td className="px-4 py-2.5 text-slate-500 dark:text-slate-400 text-xs text-right">{d.count}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>

          <Card className="border-0 shadow-sm overflow-hidden">
            <CardHeader className="pb-2"><CardTitle className="text-base">Urbanizaciones Unificadas</CardTitle></CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-sm">
                  <thead className="bg-slate-50 text-xs uppercase text-slate-500 dark:bg-slate-800 dark:text-slate-300">
                    <tr className="border-b border-slate-100 dark:border-slate-800">
                      <th className="px-4 py-3 font-semibold">Nombre Canonico</th>
                      <th className="px-4 py-3 font-semibold">Variantes unificadas</th>
                      <th className="px-4 py-3 font-semibold text-right">Ciudadanos</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {filteredUnified.length === 0 ? (
                      <tr><td colSpan={3} className="px-4 py-10 text-center text-slate-400">Sin unificaciones creadas</td></tr>
                    ) : (
                      filteredUnified.map((u, i) => (
                        <tr key={i} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                          <td className="px-4 py-2.5 text-slate-800 dark:text-white font-medium">{u.canonical}</td>
                          <td className="px-4 py-2.5 text-slate-500 dark:text-slate-400 text-xs">
                            <div className="flex flex-wrap gap-1">
                              {u.variants.map((v, j) => (
                                <span key={j} className="inline-flex items-center rounded-full bg-slate-100 dark:bg-slate-700 px-2 py-0.5 text-slate-600 dark:text-slate-300">{v}</span>
                              ))}
                            </div>
                          </td>
                          <td className="px-4 py-2.5 text-slate-500 dark:text-slate-400 text-xs text-right">{u.count}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  )
}
