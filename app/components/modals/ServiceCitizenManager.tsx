"use client"

import { useEffect, useState } from "react"
import { Search, X, Plus, Loader2, Trash2 } from "lucide-react"

type CitizenOption = {
  citizen_id: number
  first_name: string
  last_name: string
  dni: string
}

type EventOption = {
  event_id: number
  event_name: string
}

type Participant = {
  citizen_id: number
  event_id: number
  service_id: number
  first_name: string
  last_name: string
  dni: string
  event_name: string
  participation_date: string | null
  notes?: string | null
}

interface ServiceCitizenManagerProps {
  serviceId: number
  serviceName: string
  onClose: () => void
  onSaved: () => void
}

const formatDate = (value?: string | null) => {
  if (!value) return "--"
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return "--"
  return new Intl.DateTimeFormat("es-ES", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "UTC" }).format(d)
}

const getFullName = (p: { first_name: string; last_name: string }) =>
  [p.first_name, p.last_name].filter(Boolean).join(" ") || "--"

export default function ServiceCitizenManager({ serviceId, serviceName, onClose, onSaved }: ServiceCitizenManagerProps) {
  const [events, setEvents] = useState<EventOption[]>([])
  const [selectedEvent, setSelectedEvent] = useState<number | null>(null)
  const [searchTerm, setSearchTerm] = useState("")
  const [citizens, setCitizens] = useState<CitizenOption[]>([])
  const [selectedCitizens, setSelectedCitizens] = useState<Set<number>>(new Set())
  const [searching, setSearching] = useState(false)
  const [adding, setAdding] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [added, setAdded] = useState<Set<number>>(new Set())

  const [participants, setParticipants] = useState<Participant[]>([])
  const [participantSearch, setParticipantSearch] = useState("")
  const [loadingParticipants, setLoadingParticipants] = useState(false)
  const [showParticipants, setShowParticipants] = useState(true)

  useEffect(() => {
    fetch("/api/event")
      .then(r => r.json())
      .then((data: EventOption[]) => setEvents(data))
      .catch(() => setError("Error cargando eventos"))
  }, [])

  const fetchParticipants = async (search?: string) => {
    setLoadingParticipants(true)
    try {
      const params = new URLSearchParams()
      if (search) params.set("search", search)
      const qs = params.toString()
      const res = await fetch(`/api/service/${serviceId}/participants${qs ? `?${qs}` : ""}`)
      const data: Participant[] = await res.json()
      setParticipants(data)
    } catch {
      setParticipants([])
    } finally {
      setLoadingParticipants(false)
    }
  }

  useEffect(() => {
    fetchParticipants()
  }, [serviceId])

  const handleParticipantSearch = () => {
    fetchParticipants(participantSearch.trim() || undefined)
  }

  const handleRemoveParticipant = async (p: Participant) => {
    try {
      const res = await fetch(`/api/service/${serviceId}/participants?citizen_id=${p.citizen_id}&event_id=${p.event_id}&service_id=${p.service_id}`, {
        method: "DELETE"
      })
      if (res.ok) {
        setParticipants(prev => prev.filter(pp =>
          !(pp.citizen_id === p.citizen_id && pp.event_id === p.event_id && pp.service_id === p.service_id)
        ))
        onSaved()
      }
    } catch {
      setError("Error al eliminar participante")
    }
  }

  const handleSearch = async () => {
    const term = searchTerm.trim()
    if (!term) return
    try {
      setSearching(true)
      setError(null)
      const res = await fetch(`/api/citizen?search=${encodeURIComponent(term)}`)
      const data: CitizenOption[] = await res.json()
      setCitizens(data)
      setSelectedCitizens(new Set())
      if (data.length === 0) setError("No se encontraron ciudadanos")
    } catch {
      setError("Error al buscar ciudadanos")
    } finally {
      setSearching(false)
    }
  }

  const toggleCitizen = (id: number) => {
    setSelectedCitizens(prev => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const selectAll = () => {
    if (selectedCitizens.size === citizens.length) {
      setSelectedCitizens(new Set())
    } else {
      setSelectedCitizens(new Set(citizens.map(c => c.citizen_id)))
    }
  }

  const handleAddCitizens = async () => {
    if (!selectedEvent || selectedCitizens.size === 0) {
      setError("Seleccione un evento y al menos un ciudadano")
      return
    }
    try {
      setAdding(true)
      setError(null)
      const ids = Array.from(selectedCitizens)
      let successCount = 0

      for (const citizenId of ids) {
        const res = await fetch(`/api/citizen/${citizenId}/participation`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ event_id: selectedEvent, service_id: serviceId })
        })
        if (res.ok || res.status === 409) {
          successCount++
          setAdded(prev => new Set(prev).add(citizenId))
        }
      }

      setSelectedCitizens(new Set())
      if (successCount > 0) {
        fetchParticipants()
        onSaved()
        if (successCount === ids.length) {
          setError(null)
        } else {
          setError(`${successCount} de ${ids.length} ciudadanos fueron agregados`)
        }
      } else {
        setError("No se pudo agregar ningún ciudadano")
      }
    } catch {
      setError("Error al agregar ciudadanos")
    } finally {
      setAdding(false)
    }
  }

  const participantCount = participants.length
  const filteredParticipants = participants

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <div className="bg-white dark:bg-slate-900 w-full max-w-6xl max-h-[90vh] rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800 shrink-0">
          <div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">Agregar ciudadanos</h3>
            <p className="text-sm text-slate-500 dark:text-slate-400">Servicio: {serviceName}</p>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-700 dark:hover:text-white">
            <X size={20} />
          </button>
        </div>

        <div className="flex flex-col lg:flex-row gap-0 divide-y lg:divide-y-0 lg:divide-x divide-slate-200 dark:divide-slate-800 flex-1 min-h-0 overflow-hidden">
          <div className="flex-1 p-6 space-y-4 overflow-y-auto">
            <div>
              <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">Evento *</label>
              <select
                value={selectedEvent ?? ""}
                onChange={(e) => setSelectedEvent(e.target.value ? Number(e.target.value) : null)}
                className="w-full p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm"
              >
                <option value="">Seleccionar evento</option>
                {events.map((ev) => (
                  <option key={ev.event_id} value={ev.event_id}>{ev.event_name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">Buscar ciudadanos</label>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && handleSearch()}
                    placeholder="Buscar por nombre o cédula..."
                    className="w-full pl-9 pr-3 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:border-blue-400 focus:ring-2 focus:ring-blue-200 dark:focus:ring-blue-800"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleSearch}
                  disabled={searching || !searchTerm.trim()}
                  className="px-4 py-2.5 rounded-lg bg-blue-500 text-white font-semibold text-sm hover:bg-blue-600 disabled:opacity-60 shrink-0"
                >
                  {searching ? <Loader2 size={18} className="animate-spin" /> : "Buscar"}
                </button>
              </div>
            </div>

            {error && (
              <p className="text-sm text-red-500 bg-red-50 dark:bg-red-900/30 p-3 rounded-lg">{error}</p>
            )}

            {citizens.length > 0 && (
              <>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-slate-500 dark:text-slate-400">
                    {citizens.length} encontrados · {selectedCitizens.size} seleccionados
                  </span>
                  <button
                    type="button"
                    onClick={selectAll}
                    className="text-xs text-blue-600 dark:text-blue-400 hover:underline"
                  >
                    {selectedCitizens.size === citizens.length ? "Deseleccionar todo" : "Seleccionar todo"}
                  </button>
                </div>

                <div className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800 max-h-56 overflow-y-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-slate-50 text-xs uppercase text-slate-500 dark:bg-slate-800 dark:text-slate-300 sticky top-0">
                      <tr>
                        <th className="px-3 py-3 w-10 text-center">#</th>
                        <th className="px-3 py-3 text-left font-semibold">Nombre</th>
                        <th className="px-3 py-3 text-left font-semibold">Cédula</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {citizens.map((c) => (
                        <tr
                          key={c.citizen_id}
                          className={`hover:bg-slate-50/70 dark:hover:bg-slate-800/40 cursor-pointer ${selectedCitizens.has(c.citizen_id) ? "bg-blue-50 dark:bg-blue-900/20" : ""}`}
                          onClick={() => toggleCitizen(c.citizen_id)}
                        >
                          <td className="px-3 py-2.5 text-center">
                            <input
                              type="checkbox"
                              checked={selectedCitizens.has(c.citizen_id)}
                              onChange={() => toggleCitizen(c.citizen_id)}
                              className="rounded"
                            />
                          </td>
                          <td className="px-3 py-2.5 font-medium text-slate-900 dark:text-white">
                            {getFullName(c)}
                            {added.has(c.citizen_id) && (
                              <span className="ml-2 text-xs text-emerald-600 dark:text-emerald-400">Agregado</span>
                            )}
                          </td>
                          <td className="px-3 py-2.5 text-slate-600 dark:text-slate-300">{c.dni}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={handleAddCitizens}
                    disabled={adding || !selectedEvent || selectedCitizens.size === 0}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-blue-500 text-white font-semibold text-sm hover:bg-blue-600 disabled:opacity-60"
                  >
                    {adding ? (
                      <><Loader2 size={18} className="animate-spin" /> Agregando...</>
                    ) : (
                      <><Plus size={18} /> Agregar seleccionados ({selectedCitizens.size})</>
                    )}
                  </button>
                </div>
              </>
            )}

            {citizens.length === 0 && !searching && searchTerm.trim() && (
              <p className="text-sm text-slate-500 dark:text-slate-400 text-center py-6">
                Realice una búsqueda para encontrar ciudadanos
              </p>
            )}
          </div>

          <div className="w-full lg:w-80 xl:w-96 p-6 space-y-3 overflow-y-auto shrink-0">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                Participantes ({participantCount})
              </h4>
              <button
                onClick={() => fetchParticipants()}
                className="text-xs text-blue-600 dark:text-blue-400 hover:underline"
                title="Actualizar"
              >
                Actualizar
              </button>
            </div>

            <div className="flex gap-2">
              <div className="relative flex-1">
                <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={participantSearch}
                  onChange={(e) => setParticipantSearch(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleParticipantSearch()}
                  placeholder="Filtrar participantes..."
                  className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs focus:border-blue-400 focus:ring-2 focus:ring-blue-200 dark:focus:ring-blue-800"
                />
              </div>
              <button
                type="button"
                onClick={handleParticipantSearch}
                className="px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-xs hover:bg-slate-200 dark:hover:bg-slate-700 shrink-0"
              >
                Filtrar
              </button>
              {participantSearch && (
                <button
                  type="button"
                  onClick={() => { setParticipantSearch(""); fetchParticipants() }}
                  className="px-2 py-1.5 rounded-lg text-slate-400 hover:text-slate-600 shrink-0"
                >
                  <X size={14} />
                </button>
              )}
            </div>

            <div className="flex-1 min-h-0">
              {loadingParticipants ? (
                <div className="flex items-center gap-2 text-sm text-slate-500 py-4">
                  <Loader2 size={14} className="animate-spin" /> Cargando...
                </div>
              ) : filteredParticipants.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400 py-4 text-center">
                  {participantSearch ? "Sin resultados" : "Sin participantes aún"}
                </p>
              ) : (
                <div className="space-y-1">
                  {filteredParticipants.map((p, i) => (
                    <div
                      key={`${p.citizen_id}-${p.event_id}-${p.service_id}`}
                      className="flex items-start justify-between gap-2 p-2 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800/60 group"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-slate-900 dark:text-white truncate">
                          {getFullName(p)}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          Cédula: {p.dni}
                        </p>
                        <p className="text-xs text-slate-400 dark:text-slate-500 truncate">
                          {p.event_name}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveParticipant(p)}
                        title="Eliminar"
                        className="shrink-0 p-1 rounded text-red-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/30 opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
