"use client"

import { useEffect, useState } from "react"
import { Users, Trash2, Loader2 } from "lucide-react"
import { EventType, ServiceType } from "@/app/types"
import ServiceCitizenManager from "@/app/components/modals/ServiceCitizenManager"

type EventServiceEntry = { event_id: number; service_id: number; service_name: string; notes?: string | null }

interface EventDetailsProps {
  data: EventType | null
}

const formatDate = (value?: string | null) => {
  if (!value) return "--"
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return "--"
  return new Intl.DateTimeFormat("es-ES", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    timeZone: "UTC",
  }).format(date)
}

export default function EventDetails({ data }: EventDetailsProps) {
  const [services, setServices] = useState<EventServiceEntry[]>([])
  const [loadingServices, setLoadingServices] = useState(false)
  const [citizenModalService, setCitizenModalService] = useState<ServiceType | null>(null)
  const [refreshKey, setRefreshKey] = useState(0)

  useEffect(() => {
    if (!data?.event_id) return
    setLoadingServices(true)
    fetch(`/api/event/${data.event_id}/service`)
      .then(r => r.json())
      .then((data: EventServiceEntry[]) => setServices(data))
      .catch(() => setServices([]))
      .finally(() => setLoadingServices(false))
  }, [data?.event_id, refreshKey])

  if (!data) return <p className="text-slate-600 dark:text-slate-300">Sin datos para mostrar.</p>

  return (
    <>
      <div className="space-y-4">
        <div>
          <p className="text-sm text-slate-500 dark:text-slate-400">Nombre</p>
          <p className="text-lg font-semibold text-slate-800 dark:text-white">{data.event_name}</p>
        </div>
        <div>
          <p className="text-sm text-slate-500 dark:text-slate-400">Fecha</p>
          <p className="text-slate-800 dark:text-white">{formatDate(data.event_date)}</p>
        </div>
        <div>
          <p className="text-sm text-slate-500 dark:text-slate-400">Descripción</p>
          <p className="text-slate-800 dark:text-white whitespace-pre-wrap">{data.description || "Sin descripción"}</p>
        </div>
        <div>
          <p className="text-sm text-slate-500 dark:text-slate-400">Comunidad</p>
          <p className="text-slate-800 dark:text-white">{data.community ?? "Sin comunidad"}</p>
        </div>
        <div>
          <p className="text-sm text-slate-500 dark:text-slate-400">Promotor</p>
          <p className="text-slate-800 dark:text-white">{data.promoter ?? "Sin promotor"}</p>
        </div>

        <div className="border-t border-slate-200 dark:border-slate-800 pt-4 space-y-3">
          <h4 className="text-sm font-semibold text-slate-700 dark:text-slate-300">
            Servicios asignados ({services.length})
          </h4>
          {loadingServices ? (
            <div className="flex items-center gap-2 text-sm text-slate-500 py-4">
              <Loader2 size={16} className="animate-spin" /> Cargando servicios...
            </div>
          ) : services.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400 py-2">
              Sin servicios asignados. Agrega servicios desde la página del evento.
            </p>
          ) : (
            <div className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800">
              <table className="w-full border-collapse text-sm">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500 dark:bg-slate-800 dark:text-slate-300">
                  <tr>
                    <th className="px-4 py-3 font-semibold text-left">Servicio</th>
                    <th className="px-4 py-3 font-semibold text-left">Notas</th>
                    <th className="px-4 py-3 w-10"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {services.map((es) => (
                    <tr key={es.service_id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                      <td className="px-4 py-3 font-medium text-slate-900 dark:text-white">{es.service_name}</td>
                      <td className="px-4 py-3 text-slate-600 dark:text-slate-300 text-xs">{es.notes || "—"}</td>
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() => setCitizenModalService({ service_id: es.service_id, service_name: es.service_name })}
                          title="Agregar ciudadanos"
                          className="rounded-lg p-1.5 text-violet-600 hover:bg-violet-50 dark:text-violet-400 dark:hover:bg-violet-900/30"
                        >
                          <Users size={16} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {citizenModalService && (
        <ServiceCitizenManager
          serviceId={citizenModalService.service_id!}
          serviceName={citizenModalService.service_name}
          onClose={() => setCitizenModalService(null)}
          onSaved={() => setRefreshKey(k => k + 1)}
        />
      )}
    </>
  )
}
