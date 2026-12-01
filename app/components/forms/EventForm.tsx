"use client"

import { useCallback, useEffect, useState } from "react"
import { EventType } from "@/app/types"
import { Button, Input, Label, Select } from "@/app/components/ui"
import ServiceSelector from "@/app/components/modals/ServiceSelector"
import PromoterSelector from "@/app/components/modals/PromoterSelector"
import { Plus } from "lucide-react"

interface EventFormProps {
  initialData?: EventType | null
  onSubmit: (data: EventType & { service_ids?: number[] }) => Promise<void>
}

type CommunityOption = { community_id: number; full_name: string }

export default function EventForm({ initialData, onSubmit }: EventFormProps) {
  const isEditing = !!initialData

  const [formData, setFormData] = useState<EventType>({
    event_name: "",
    event_date: "",
    description: "",
    community_id: undefined,
  })
  const [eventType, setEventType] = useState<"micro" | "macro">("micro")
  const [serviceIds, setServiceIds] = useState<number[]>([])
  const [promoter, setPromoter] = useState<{ promoter_id: number; name: string } | null>(null)
  const [communities, setCommunities] = useState<CommunityOption[]>([])
  const [isSubmitting, setIsSubmitting] = useState(false)

  useEffect(() => {
    if (initialData) {
      setFormData({
        event_id: initialData.event_id,
        event_name: initialData.event_name,
        event_date: initialData.event_date
          ? new Date(initialData.event_date).toISOString().split("T")[0]
          : "",
        description: initialData.description ?? "",
        community_id: initialData.community_id,
        event_type: initialData.event_type,
      })
      if (initialData.promoter_id && initialData.promoter) {
        setPromoter({ promoter_id: initialData.promoter_id, name: initialData.promoter })
      }
    }
  }, [initialData])

  const fetchCommunities = useCallback(async () => {
    try {
      const res = await fetch("/api/community")
      const list: CommunityOption[] = await res.json()
      setCommunities(list)
    } catch (error) {
      console.error("Error loading communities", error)
    }
  }, [])

  useEffect(() => { fetchCommunities() }, [fetchCommunities])

  const handleChange = (field: keyof EventType, value: string | number) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
  }

  const handleServiceChange = (index: number, id: number | null) => {
    setServiceIds(prev => {
      const next = [...prev]
      if (id === null) {
        next.splice(index, 1)
      } else {
        next[index] = id
      }
      return next
    })
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!formData.event_name.trim() || !formData.event_date) return

    if (!isEditing && serviceIds.length === 0) return

    try {
      setIsSubmitting(true)
      await onSubmit({
        ...formData,
        event_name: formData.event_name.trim(),
        description: formData.description?.trim() ?? "",
        event_type: isEditing ? formData.event_type : eventType,
        service_ids: isEditing ? undefined : serviceIds,
        promoter_id: promoter?.promoter_id ?? undefined,
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  const macroSlotCount = Math.max(serviceIds.length + 1, 1)

  return (
    <form className="space-y-4" onSubmit={handleSubmit}>
      {!isEditing && (
        <div className="space-y-2">
          <Label>Tipo de evento</Label>
          <div className="flex gap-3">
            <label className={`flex items-center gap-2 px-4 py-2.5 rounded-lg border cursor-pointer text-sm font-medium transition ${
              eventType === "micro"
                ? "border-blue-500 bg-blue-50 text-blue-700 dark:border-blue-400 dark:bg-blue-900/20 dark:text-blue-300"
                : "border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 hover:border-slate-300"
            }`}>
              <input
                type="radio"
                name="event_type"
                value="micro"
                checked={eventType === "micro"}
                onChange={() => { setEventType("micro"); setServiceIds(prev => prev.slice(0, 1)) }}
                className="sr-only"
              />
              Micro (1 servicio)
            </label>
            <label className={`flex items-center gap-2 px-4 py-2.5 rounded-lg border cursor-pointer text-sm font-medium transition ${
              eventType === "macro"
                ? "border-blue-500 bg-blue-50 text-blue-700 dark:border-blue-400 dark:bg-blue-900/20 dark:text-blue-300"
                : "border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 hover:border-slate-300"
            }`}>
              <input
                type="radio"
                name="event_type"
                value="macro"
                checked={eventType === "macro"}
                onChange={() => setEventType("macro")}
                className="sr-only"
              />
              Macro (varios servicios)
            </label>
          </div>
        </div>
      )}

      {!isEditing && (
        <div className="space-y-3 border-t border-slate-200 dark:border-slate-800 pt-4">
          <Label>Servicios</Label>
          {eventType === "micro" ? (
            <ServiceSelector
              key="micro"
              selectedId={serviceIds[0] ?? null}
              onChange={(id) => setServiceIds(id ? [id] : [])}
            />
          ) : (
            <div className="space-y-2">
              {Array.from({ length: macroSlotCount }).map((_, idx) => (
                <div key={`macro-${idx}-${serviceIds.length}`} className="flex items-center gap-1.5">
                  <span className="text-xs text-slate-400 dark:text-slate-500 w-5 shrink-0 text-right">
                    {idx + 1}.
                  </span>
                  <div className="flex-1">
                    <ServiceSelector
                      selectedId={serviceIds[idx] ?? null}
                      onChange={(id) => handleServiceChange(idx, id)}
                      excludeIds={serviceIds.filter((_, i) => i !== idx)}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
          {serviceIds.length === 0 && !isEditing && (
            <p className="text-xs text-amber-600 dark:text-amber-400">Debe seleccionar al menos un servicio</p>
          )}
        </div>
      )}

      <div className="border-t border-slate-200 dark:border-slate-800 pt-4">
        <Label>Datos del evento</Label>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="event_name">Nombre del evento</Label>
          <Input
            id="event_name"
            type="text"
            value={formData.event_name}
            onChange={(e) => handleChange("event_name", e.target.value)}
            placeholder="Ej. Jornada Médica 2025"
            required
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="event_date">Fecha del evento</Label>
          <Input
            id="event_date"
            type="date"
            value={formData.event_date}
            onChange={(e) => handleChange("event_date", e.target.value)}
            required
          />
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="community_id">Comunidad</Label>
        <Select
          id="community_id"
          value={formData.community_id ?? ""}
          onChange={(e) => handleChange("community_id", e.target.value ? Number(e.target.value) : undefined)}
        >
          <option value="">Sin comunidad</option>
          {communities.map((c) => (
            <option key={c.community_id} value={c.community_id}>
              {c.full_name}
            </option>
          ))}
        </Select>
      </div>
      <div className="space-y-2">
        <Label>Promotor</Label>
        <PromoterSelector value={promoter} onChange={setPromoter} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="description">Descripción</Label>
        <textarea
          id="description"
          value={formData.description ?? ""}
          onChange={(e) => handleChange("description", e.target.value)}
          className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm shadow-xs transition focus:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          placeholder="Detalles del evento"
          rows={3}
        />
      </div>
      <div className="flex justify-end gap-3">
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Guardando..." : isEditing ? "Guardar" : "Crear evento"}
        </Button>
      </div>
    </form>
  )
}
