"use client"

import { ChangeEvent, useMemo } from "react"
import { Badge, Button, Card, CardContent, CardHeader, CardTitle, Input, Label, Select } from "@/app/components/ui"

export type CitizenFiltersState = {
  search: string
  sex: string
  communityId: string
  pollingStation: string
  sector: string
  birthMonth: string
  vip: string
  promoterName: string
  ageRange: {
    min?: number
    max?: number
  }
  tagIds: number[]
}

type CitizenFiltersProps = {
  filters: CitizenFiltersState
  onChange: (next: CitizenFiltersState) => void
  onReset: () => void
  communities: Array<{ community_id: number; full_name: string }>
  pollingStations: string[]
  sectors: string[]
  tags: Array<{ tag_id: number; tag_name: string }>
}

const monthOptions = [
  { value: "", label: "Todos" },
  { value: "1", label: "Enero" },
  { value: "2", label: "Febrero" },
  { value: "3", label: "Marzo" },
  { value: "4", label: "Abril" },
  { value: "5", label: "Mayo" },
  { value: "6", label: "Junio" },
  { value: "7", label: "Julio" },
  { value: "8", label: "Agosto" },
  { value: "9", label: "Septiembre" },
  { value: "10", label: "Octubre" },
  { value: "11", label: "Noviembre" },
  { value: "12", label: "Diciembre" }
]

export function CitizenFilters({ filters, onChange, onReset, communities, pollingStations, sectors, tags }: CitizenFiltersProps) {
  const hasActiveFilters = useMemo(() => {
    const { search, sex, communityId, pollingStation, sector, birthMonth, vip, promoterName, ageRange, tagIds } = filters
    return Boolean(
      search ||
      sex ||
      communityId ||
      pollingStation ||
      sector ||
      birthMonth ||
      vip ||
      promoterName ||
      ageRange.min !== undefined ||
      ageRange.max !== undefined ||
      (tagIds && tagIds.length > 0)
    )
  }, [filters])

  const handleTextChange = (field: keyof CitizenFiltersState) => (event: ChangeEvent<HTMLInputElement>) => {
    const value = event.target.value
    onChange({ ...filters, [field]: value })
  }

  const handleSelectChange = (field: keyof CitizenFiltersState) => (event: ChangeEvent<HTMLSelectElement>) => {
    const value = event.target.value
    onChange({ ...filters, [field]: value })
  }

  const handleAgeChange = (field: "min" | "max") => (event: ChangeEvent<HTMLInputElement>) => {
    const value = event.target.value
    onChange({
      ...filters,
      ageRange: {
        ...filters.ageRange,
        [field]: value ? Number(value) : undefined
      }
    })
  }

  const handleTagToggle = (tagId: number) => {
    const currentTagIds = filters.tagIds || []
    const newTagIds = currentTagIds.includes(tagId)
      ? currentTagIds.filter(id => id !== tagId)
      : [...currentTagIds, tagId]
    onChange({ ...filters, tagIds: newTagIds })
  }

  return (
    <Card className="border-0 bg-gradient-to-br from-slate-50 to-white shadow-md dark:from-slate-900 dark:to-slate-900/80">
      <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <CardTitle className="text-xl">Filtros avanzados</CardTitle>
          <p className="text-sm text-slate-500 dark:text-slate-300">Combina criterios para segmentar la lista.</p>
        </div>
        {hasActiveFilters && (
          <Badge className="bg-blue-50 text-blue-700 dark:bg-blue-900/40 dark:text-blue-100">{"Filtros activos"}</Badge>
        )}
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-4">
          <div className="space-y-2">
            <Label>Buscar</Label>
            <Input
              placeholder="Nombre, apellido o cédula"
              value={filters.search}
              onChange={handleTextChange("search")}
            />
          </div>

          <div className="space-y-2">
            <Label>Sexo</Label>
            <Select value={filters.sex} onChange={handleSelectChange("sex")}>
              <option value="">Todos</option>
              <option value="Masculino">Masculino</option>
              <option value="Femenino">Femenino</option>
              <option value="Otro">Otro</option>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>Urbanismos</Label>
            <Select value={filters.sector} onChange={handleSelectChange("sector")}>
              <option value="">Todos</option>
              {sectors.map((sector) => (
                <option key={sector} value={sector}>{sector}</option>
              ))}
            </Select>
          </div>

          <div className="space-y-2">
            <Label>Centro electoral</Label>
            <Select value={filters.pollingStation} onChange={handleSelectChange("pollingStation")}>
              <option value="">Todos</option>
              {pollingStations.map((station) => (
                <option key={station} value={station}>{station}</option>
              ))}
            </Select>
          </div>

          <div className="space-y-2">
            <Label>Promotor</Label>
            <Input
              placeholder="Nombre del promotor"
              value={filters.promoterName}
              onChange={handleTextChange("promoterName")}
            />
          </div>

          <div className="space-y-2">
            <Label>VIP</Label>
            <Select value={filters.vip} onChange={handleSelectChange("vip")}>
              <option value="">Todos</option>
              <option value="true">Solo VIP</option>
              <option value="false">No VIP</option>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>Sectores</Label>
            <Select value={filters.communityId} onChange={handleSelectChange("communityId")}>
              <option value="">Todas</option>
              {communities.map((community) => (
                <option key={community.community_id} value={community.community_id}>
                  {community.full_name}
                </option>
              ))}
            </Select>
          </div>

          <div className="space-y-2">
            <Label>Mes de nacimiento</Label>
            <Select value={filters.birthMonth} onChange={handleSelectChange("birthMonth")}>
              {monthOptions.map((month) => (
                <option key={month.value || "all"} value={month.value}>{month.label}</option>
              ))}
            </Select>
          </div>

          <div className="space-y-2">
            <Label>Edad mínima</Label>
            <Input
              type="number"
              min={0}
              inputMode="numeric"
              placeholder="Ej. 18"
              value={filters.ageRange.min ?? ""}
              onChange={handleAgeChange("min")}
            />
          </div>

          <div className="space-y-2">
            <Label>Edad máxima</Label>
            <Input
              type="number"
              min={0}
              inputMode="numeric"
              placeholder="Ej. 65"
              value={filters.ageRange.max ?? ""}
              onChange={handleAgeChange("max")}
            />
          </div>

          <div className="space-y-2 lg:col-span-2">
            <Label>Etiquetas</Label>
            <div className="flex flex-wrap gap-2 p-2 border border-slate-200 rounded-lg dark:border-slate-700 min-h-[42px]">
              {tags && tags.length > 0 ? (
                tags.map(tag => (
                  <button
                    key={tag.tag_id}
                    type="button"
                    onClick={() => handleTagToggle(tag.tag_id)}
                    className={`px-3 py-1 rounded-full text-sm transition-colors ${
                      (filters.tagIds || []).includes(tag.tag_id)
                        ? "bg-blue-500 text-white"
                        : "bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                    }`}
                  >
                    {tag.tag_name}
                  </button>
                ))
              ) : (
                <span className="text-sm text-slate-500 dark:text-slate-400">No hay etiquetas disponibles</span>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" onClick={onReset} className="bg-red-400 text-slate-800 hover:bg-slate-200 dark:bg-slate-800 dark:text-white dark:hover:bg-slate-700">
            Limpiar filtros
          </Button>
          {hasActiveFilters && (
            <div className="flex flex-wrap gap-2 text-xs text-slate-600 dark:text-slate-300">
              {filters.search && <Badge>Buscar: {filters.search}</Badge>}
              {filters.sex && <Badge>Sexo: {filters.sex}</Badge>}
              {filters.communityId && <Badge>Comunidad ID: {filters.communityId}</Badge>}
              {filters.pollingStation && <Badge>Centro: {filters.pollingStation}</Badge>}
              {filters.sector && <Badge>Sector: {filters.sector}</Badge>}
              {filters.birthMonth && <Badge>Mes: {monthOptions.find((m) => m.value === filters.birthMonth)?.label}</Badge>}
              {filters.promoterName && <Badge>Promotor: {filters.promoterName}</Badge>}
              {filters.vip && <Badge>VIP: {filters.vip === "true" ? "Sí" : "No"}</Badge>}
              {(filters.ageRange.min !== undefined || filters.ageRange.max !== undefined) && (
                <Badge>
                  Edad: {filters.ageRange.min ?? "0"} - {filters.ageRange.max ?? "∞"}
                </Badge>
              )}
              {filters.tagIds && filters.tagIds.length > 0 && (
                <>
                  {filters.tagIds.map(tagId => {
                    const tag = tags?.find(t => t.tag_id === tagId)
                    return tag ? <Badge key={tagId}>Etiqueta: {tag.tag_name}</Badge> : null
                  })}
                </>
              )}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
