"use client"

import { Eye, PenLine, Trash2 } from "lucide-react"
import { Citizen } from "@/app/types"
import { Badge, Card, CardContent, CardHeader, CardTitle, Skeleton } from "@/app/components/ui"

type CitizenTableProps = {
  data: Citizen[]
  totalCount?: number
  isLoading?: boolean
  onOpenProfile: (citizen: Citizen) => void
  onView: (citizen: Citizen) => void
  onEdit: (citizen: Citizen) => void
  onDelete: (citizen: Citizen) => void
}

const formatDate = (value?: string) => {
  if (!value) return "--"
  const match = value.match(/^(\d{4})-(\d{2})-(\d{2})$/)
  const date = match
    ? new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]), 12))
    : new Date(value)
  if (Number.isNaN(date.getTime())) return "--"
  return new Intl.DateTimeFormat("es-ES", { day: "2-digit", month: "short", year: "numeric", timeZone: "UTC" }).format(date)
}

const calculateAge = (birthdate?: string) => {
  if (!birthdate) return null
  const match = birthdate.match(/^(\d{4})-(\d{2})-(\d{2})$/)
  const dob = match
    ? new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]), 12))
    : new Date(birthdate)
  if (Number.isNaN(dob.getTime())) return null
  const today = new Date()
  const year = today.getUTCFullYear()
  const month = today.getUTCMonth()
  const day = today.getUTCDate()
  let age = year - dob.getUTCFullYear()
  const monthDiff = month - dob.getUTCMonth()
  if (monthDiff < 0 || (monthDiff === 0 && day < dob.getUTCDate())) {
    age -= 1
  }
  return age >= 0 ? age : null
}

const normalizeNamePart = (value?: string | null) => {
  const text = String(value ?? "").trim()
  if (!text) return ""
  const withoutTrailingUnderscore = text.replace(/\s*_+\s*$/g, "").trim()
  if (!withoutTrailingUnderscore || /^_+$/.test(withoutTrailingUnderscore)) return ""
  return withoutTrailingUnderscore
}

export function CitizenTable({ data, totalCount, isLoading, onOpenProfile, onView, onEdit, onDelete }: CitizenTableProps) {
  const showEmpty = !isLoading && data.length === 0
  const displayCount = totalCount ?? data.length

  return (
    <Card className="overflow-hidden border-0 shadow-md">
      <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <CardTitle className="text-xl">Ciudadanos</CardTitle>
          <p className="text-sm text-slate-500 dark:text-slate-300">Tabla con datos clave y acciones rápidas.</p>
        </div>
        <Badge className="bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200">{`${displayCount} registros`}</Badge>
      </CardHeader>
      <CardContent className="p-0">
        <div className="overflow-x-auto">
          <table className="w-full caption-bottom text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-left text-slate-600 dark:border-slate-800 dark:text-slate-300">
                <th className="min-w-[160px] px-4 py-3 font-medium">Ciudadano</th>
                <th className="min-w-[110px] px-4 py-3 font-medium">Cédula</th>
                <th className="min-w-[90px] px-4 py-3 font-medium">Sexo</th>
                <th className="min-w-[140px] px-4 py-3 font-medium">Fecha de nacimiento</th>
                <th className="min-w-[70px] px-4 py-3 font-medium">Edad</th>
                <th className="min-w-[140px] px-4 py-3 font-medium">Teléfono</th>
                <th className="min-w-[180px] px-4 py-3 font-medium">Sectores</th>
                <th className="min-w-[200px] px-4 py-3 font-medium">Centro electoral</th>
                <th className="min-w-[180px] px-4 py-3 font-medium">Promotor</th>
                <th className="min-w-[80px] px-4 py-3 font-medium">VIP</th>
                <th className="min-w-[120px] px-4 py-3 text-right font-medium">Acciones</th>
              </tr>
            </thead>
            <tbody className="[&_tr:last-child]:border-0">
              {isLoading && (
                [...Array(6)].map((_, idx) => (
                  <tr key={`skeleton-${idx}`} className="border-b border-slate-100 dark:border-slate-800">
                    <td className="px-4 py-3"><Skeleton className="h-4 w-32" /></td>
                    <td className="px-4 py-3"><Skeleton className="h-4 w-20" /></td>
                    <td className="px-4 py-3"><Skeleton className="h-4 w-10" /></td>
                    <td className="px-4 py-3"><Skeleton className="h-4 w-24" /></td>
                    <td className="px-4 py-3"><Skeleton className="h-4 w-10" /></td>
                    <td className="px-4 py-3"><Skeleton className="h-4 w-24" /></td>
                    <td className="px-4 py-3"><Skeleton className="h-4 w-28" /></td>
                    <td className="px-4 py-3"><Skeleton className="h-4 w-32" /></td>
                    <td className="px-4 py-3"><Skeleton className="h-4 w-20" /></td>
                    <td className="px-4 py-3 text-right"><Skeleton className="ml-auto h-4 w-20" /></td>
                  </tr>
                ))
              )}

              {showEmpty && (
                <tr className="border-b border-slate-100 dark:border-slate-800">
                  <td colSpan={11} className="px-4 py-8 text-center text-slate-500 dark:text-slate-300">
                    No se encontraron ciudadanos con los criterios seleccionados.
                  </td>
                </tr>
              )}

              {!isLoading && data.map((citizen) => {
                const age = calculateAge(citizen.birthdate)
                const fullName = [normalizeNamePart(citizen.first_name), normalizeNamePart(citizen.last_name)]
                  .filter(Boolean)
                  .join(" ") || "--"
                const openProfile = () => {
                  if (!citizen.citizen_id) return
                  onOpenProfile(citizen)
                }

                return (
                  <tr
                    key={citizen.citizen_id ?? `${citizen.dni}-${citizen.first_name}`}
                    className="cursor-pointer border-b border-slate-100 hover:bg-slate-50/70 dark:border-slate-800 dark:hover:bg-slate-800/40"
                    onClick={openProfile}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault()
                        openProfile()
                      }
                    }}
                    tabIndex={0}
                  >
                    <td className="px-4 py-3 font-semibold text-slate-900 dark:text-white">
                      {fullName}
                    </td>
                    <td className="px-4 py-3">{citizen.dni}</td>
                    <td className="px-4 py-3">
                      {citizen.sex || "--"}
                    </td>
                    <td className="px-4 py-3">{formatDate(citizen.birthdate)}</td>
                    <td className="px-4 py-3">
                      {age !== null ? (
                        <Badge className="bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-100">{age}</Badge>
                      ) : "--"}
                    </td>
                    <td className="px-4 py-3">{citizen.phone_number || "--"}</td>
                    <td className="px-4 py-3">{citizen.community?.name || "Sin comunidad"}</td>
                    <td className="px-4 py-3">{citizen.polling_station || "--"}</td>
                    <td className="px-4 py-3">{citizen.promoter_name || "Sin promotor asignado"}</td>
                    <td className="px-4 py-3">
                      <Badge className={citizen.vip ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-100" : "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200"}>
                        {citizen.vip ? "VIP" : "No"}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex justify-end gap-2 text-slate-500">
                        <button onClick={(event) => { event.stopPropagation(); onView(citizen) }} title="Ver" className="transition hover:text-blue-600">
                          <Eye size={18} />
                        </button>
                        <button onClick={(event) => { event.stopPropagation(); onEdit(citizen) }} title="Editar" className="transition hover:text-amber-500">
                          <PenLine size={18} />
                        </button>
                        <button onClick={(event) => { event.stopPropagation(); onDelete(citizen) }} title="Eliminar" className="transition hover:text-red-500">
                          <Trash2 size={18} />
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  )
}
