"use client"

import { useEffect, useState } from "react"
import { MapPin } from "lucide-react"
import { LocationClassificationType, LocationType, SectorType } from "@/app/types"

type CommunityOption = { community_id: number; community_number: string; full_name: string; short_name: string; sector_id: number; google_maps_link?: string | null }

interface LocationFormProps {
  initialData?: LocationType | null
  onSubmit: (data: LocationType) => Promise<void>
}

export default function LocationForm({ initialData, onSubmit }: LocationFormProps) {
  const [formData, setFormData] = useState<LocationType>({
    location_name: "",
    google_maps_link: "",
    address: "",
    classification_id: undefined,
    community_id: undefined,
  })
  const [classifications, setClassifications] = useState<LocationClassificationType[]>([])
  const [sectors, setSectors] = useState<SectorType[]>([])
  const [communities, setCommunities] = useState<CommunityOption[]>([])
  const [selectedSectorId, setSelectedSectorId] = useState("")
  const [isSubmitting, setIsSubmitting] = useState(false)

  const fetchData = async () => {
    try {
      const [cRes, sRes, comRes] = await Promise.all([
        fetch("/api/location-classification"),
        fetch("/api/sector"),
        fetch("/api/community")
      ])
      if (cRes.ok) setClassifications(await cRes.json())
      if (sRes.ok) setSectors(await sRes.json())
      if (comRes.ok) setCommunities(await comRes.json())
    } catch {}
  }

  useEffect(() => { fetchData() }, [])

  useEffect(() => {
    if (initialData) {
      setFormData({
        location_id: initialData.location_id,
        location_name: initialData.location_name,
        google_maps_link: initialData.google_maps_link ?? "",
        address: initialData.address ?? "",
        classification_id: initialData.classification_id ?? undefined,
        community_id: initialData.community_id ?? undefined,
      })
      if (initialData.community_number) {
        const urb = communities.find(c => c.community_number === initialData.community_number)
        if (urb) setSelectedSectorId(String(urb.sector_id))
      } else if (initialData.community_id) {
        const urb = communities.find(c => c.community_id === initialData.community_id)
        if (urb) setSelectedSectorId(String(urb.sector_id))
      }
    }
  }, [initialData, communities])

  const filteredUrbs = communities.filter(c => String(c.sector_id) === selectedSectorId)
  const selectedUrb = communities.find(c => c.community_id === formData.community_id)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!formData.location_name.trim() || !formData.google_maps_link.trim()) return
    try {
      setIsSubmitting(true)
      await onSubmit({
        ...formData,
        location_name: formData.location_name.trim(),
        google_maps_link: formData.google_maps_link.trim(),
        address: formData.address?.trim() || "",
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <form className="space-y-4" onSubmit={handleSubmit}>
      <div>
        <label className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1" htmlFor="location_name">Nombre *</label>
        <input id="location_name" type="text" value={formData.location_name} onChange={(e) => setFormData(p => ({ ...p, location_name: e.target.value }))}
          className="w-full p-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white" placeholder="Ej. Plaza Bolívar" required />
      </div>
      <div>
        <label className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1" htmlFor="google_maps_link">Link de Google Maps *</label>
        <input id="google_maps_link" type="url" value={formData.google_maps_link} onChange={(e) => setFormData(p => ({ ...p, google_maps_link: e.target.value }))}
          className="w-full p-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white" placeholder="https://maps.google.com/..." required />
        <p className="text-xs text-slate-400 mt-1">Pega el enlace completo de Google Maps</p>
      </div>
      <div>
        <label className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1" htmlFor="address">Dirección / Puntos de referencia</label>
        <textarea id="address" value={formData.address ?? ""} onChange={(e) => setFormData(p => ({ ...p, address: e.target.value }))}
          className="w-full p-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white" placeholder="Referencias, puntos de interés cercanos..." rows={3} />
      </div>
      <div>
        <label className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1">Sector / Urbanización</label>
        <div className="grid grid-cols-2 gap-3">
          <select value={selectedSectorId} onChange={(e) => { setSelectedSectorId(e.target.value); setFormData(p => ({ ...p, community_id: undefined })) }}
            className="w-full p-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white">
            <option value="">Seleccionar sector</option>
            {sectors.map(s => <option key={s.sector_id} value={s.sector_id}>{s.name}</option>)}
          </select>
          <select value={formData.community_id ?? ""} onChange={(e) => setFormData(p => ({ ...p, community_id: e.target.value ? Number(e.target.value) : undefined }))}
            disabled={!selectedSectorId}
            className="w-full p-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white disabled:opacity-50">
            <option value="">Seleccionar urbanización</option>
            {filteredUrbs.map(c => (
              <option key={c.community_id} value={c.community_id}>
                {c.community_number} - {c.full_name || c.short_name}{c.google_maps_link ? " \uD83D\uDCCD" : ""}
              </option>
            ))}
          </select>
        </div>
        {selectedUrb?.google_maps_link && (
          <a href={selectedUrb.google_maps_link} target="_blank" rel="noopener noreferrer"
            className="inline-flex items-center gap-1 mt-1 text-xs text-sky-600 hover:text-sky-700">
            <MapPin size={12} /> Ver urbanización en Google Maps
          </a>
        )}
      </div>
      <div>
        <label className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1" htmlFor="classification">Clasificación</label>
        <select id="classification" value={formData.classification_id ?? ""} onChange={(e) => setFormData(p => ({ ...p, classification_id: e.target.value ? Number(e.target.value) : undefined }))}
          className="w-full p-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white">
          <option value="">Sin clasificación</option>
          {classifications.map(c => <option key={c.classification_id} value={c.classification_id}>{c.name}</option>)}
        </select>
      </div>
      <div className="flex justify-end gap-3">
        <button type="submit" disabled={isSubmitting} className="px-4 py-2 rounded-md bg-blue-500 text-white font-semibold hover:bg-blue-600 disabled:opacity-60">
          {isSubmitting ? "Guardando..." : "Guardar"}
        </button>
      </div>
    </form>
  )
}
