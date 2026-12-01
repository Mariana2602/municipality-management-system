"use client"

import { useEffect, useState } from "react"
import { X } from "lucide-react"

interface EventOption {
  event_id: number
  event_name: string
}

interface ServiceOption {
  service_id: number
  service_name: string
}

interface CitizenParticipationFormProps {
  citizenId: number
  onClose: () => void
  onSaved: () => void
}

export default function CitizenParticipationForm({ citizenId, onClose, onSaved }: CitizenParticipationFormProps) {
  const [events, setEvents] = useState<EventOption[]>([])
  const [services, setServices] = useState<ServiceOption[]>([])
  const [selectedEvent, setSelectedEvent] = useState<number | null>(null)
  const [selectedService, setSelectedService] = useState<number | null>(null)
  const [participationDate, setParticipationDate] = useState("")
  const [notes, setNotes] = useState("")
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    fetch("/api/event")
      .then(r => r.json())
      .then((data: EventOption[]) => setEvents(data))
      .catch(() => setError("Error cargando eventos"))
  }, [])

  useEffect(() => {
    if (!selectedEvent) {
      setServices([])
      return
    }
    fetch(`/api/event/${selectedEvent}/service`)
      .then(r => r.json())
      .then((data: ServiceOption[]) => {
        if (Array.isArray(data)) {
          setServices(data.map((s: any) => ({ service_id: s.service_id, service_name: s.service_name })))
        }
      })
      .catch(() => setError("Error cargando servicios"))
  }, [selectedEvent])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedEvent || !selectedService) {
      setError("Debe seleccionar un evento y un servicio")
      return
    }
    try {
      setIsSubmitting(true)
      setError(null)

      const res = await fetch(`/api/citizen/${citizenId}/participation`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          event_id: selectedEvent,
          service_id: selectedService,
          participation_date: participationDate || undefined,
          notes: notes.trim() || undefined
        })
      })

      if (!res.ok) {
        const body = await res.json().catch(() => ({}))
        throw new Error(body.error || "Error al guardar")
      }

      onSaved()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al guardar")
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <div className="bg-white dark:bg-slate-900 w-full max-w-lg rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800">
          <h3 className="text-lg font-bold text-slate-900 dark:text-white">Agregar participación en servicio</h3>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-700 dark:hover:text-white">
            <X size={20} />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && <p className="text-sm text-red-500 bg-red-50 dark:bg-red-900/30 p-2 rounded">{error}</p>}
          <div>
            <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">Evento *</label>
            <select
              value={selectedEvent ?? ""}
              onChange={(e) => { setSelectedEvent(e.target.value ? Number(e.target.value) : null); setSelectedService(null) }}
              className="w-full p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm"
              required
            >
              <option value="">Seleccionar evento</option>
              {events.map((ev) => (
                <option key={ev.event_id} value={ev.event_id}>{ev.event_name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">Servicio *</label>
            <select
              value={selectedService ?? ""}
              onChange={(e) => setSelectedService(e.target.value ? Number(e.target.value) : null)}
              className="w-full p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm"
              required
              disabled={!selectedEvent || services.length === 0}
            >
              <option value="">Seleccionar servicio</option>
              {services.map((sv) => (
                <option key={sv.service_id} value={sv.service_id}>{sv.service_name}</option>
              ))}
            </select>
            {selectedEvent && services.length === 0 && (
              <p className="text-xs text-amber-600 mt-1">Este evento no tiene servicios asignados. Asigne servicios desde la página del evento.</p>
            )}
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">Fecha de participación</label>
            <input
              type="date"
              value={participationDate}
              onChange={(e) => setParticipationDate(e.target.value)}
              className="w-full p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">Notas</label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm"
              placeholder="Observaciones adicionales"
            />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={onClose} className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-white text-sm">Cancelar</button>
            <button type="submit" disabled={isSubmitting} className="px-4 py-2 rounded-lg bg-blue-500 text-white font-semibold text-sm hover:bg-blue-600 disabled:opacity-60">
              {isSubmitting ? "Guardando..." : "Guardar"}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
