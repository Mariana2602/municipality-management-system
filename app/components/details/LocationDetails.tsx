"use client"

import { MapPin } from "lucide-react"
import { LocationType } from "@/app/types"

interface LocationDetailsProps {
  data: LocationType | null
}

export default function LocationDetails({ data }: LocationDetailsProps) {
  if (!data) return <p className="text-slate-600 dark:text-slate-300">Sin datos para mostrar.</p>

  return (
    <div className="space-y-4">
      <div>
        <p className="text-sm text-slate-500 dark:text-slate-400">Nombre</p>
        <p className="text-lg font-semibold text-slate-800 dark:text-white">{data.location_name}</p>
      </div>
      <div>
        <p className="text-sm text-slate-500 dark:text-slate-400">Google Maps</p>
        <a
          href={data.google_maps_link}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-1 text-sky-600 hover:text-sky-700 text-sm font-medium"
        >
          <MapPin size={14} /> Abrir en Google Maps
        </a>
      </div>
      <div>
        <p className="text-sm text-slate-500 dark:text-slate-400">Dirección / Referencias</p>
        <p className="text-slate-800 dark:text-white whitespace-pre-wrap">{data.address || "Sin información"}</p>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <p className="text-sm text-slate-500 dark:text-slate-400">Urbanización</p>
          <p className="text-slate-800 dark:text-white">{data.community_number ? `Urbanización ${data.community_number}` : "—"}</p>
        </div>
        <div>
          <p className="text-sm text-slate-500 dark:text-slate-400">Sector</p>
          <p className="text-slate-800 dark:text-white">{data.community_name || "—"}</p>
        </div>
      </div>
      <div>
        <p className="text-sm text-slate-500 dark:text-slate-400">Clasificación</p>
        <p className="text-slate-800 dark:text-white">{data.classification || "Sin clasificación"}</p>
      </div>
    </div>
  )
}
