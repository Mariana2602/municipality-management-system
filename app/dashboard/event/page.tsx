'use client'

import { useCallback, useEffect, useRef, useState } from "react"
import { Eye, PenLine, Plus, Search, Trash2, X, FileDown, HandPlatter } from "lucide-react"
import { generatePDF } from "@/app/lib/pdfGenerator"
import DataModal from "@/app/components/modals/DataModal"
import WarningModal from "@/app/components/modals/WarningModal"
import EventForm from "@/app/components/forms/EventForm"
import EventDetails from "@/app/components/details/EventDetails"
import { EventType, ServiceType } from "@/app/types"
import { Badge, Button, Card, CardContent, CardHeader, CardTitle, Input, Label, Select } from "@/app/components/ui"

type CommunityOption = { community_id: number; full_name: string }
type EventServiceEntry = { event_id: number; service_id: number; service_name: string; notes?: string | null }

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

export default function EventPage() {
  const [events, setEvents] = useState<EventType[]>([])
  const [communities, setCommunities] = useState<CommunityOption[]>([])
  const [searchTerm, setSearchTerm] = useState("")
  const [communityFilter, setCommunityFilter] = useState("")
  const [isLoading, setIsLoading] = useState(true)
  const [modalMode, setModalMode] = useState<"create" | "edit" | "view" | null>(null)
  const [selectedEvent, setSelectedEvent] = useState<EventType | null>(null)
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false)
  const [eventToDelete, setEventToDelete] = useState<EventType | null>(null)
  const [successModal, setSuccessModal] = useState<{ open: boolean; message: string }>({ open: false, message: "" })
  const [warningModal, setWarningModal] = useState<{ open: boolean; message: string }>({ open: false, message: "" })
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  const [servicesModalOpen, setServicesModalOpen] = useState(false)
  const [selectedEventForServices, setSelectedEventForServices] = useState<EventType | null>(null)
  const [eventServices, setEventServices] = useState<EventServiceEntry[]>([])
  const [allServices, setAllServices] = useState<ServiceType[]>([])
  const [newServiceId, setNewServiceId] = useState<number | null>(null)
  const [serviceNotes, setServiceNotes] = useState("")
  const [loadingServices, setLoadingServices] = useState(false)

  const fetchEvents = useCallback(async () => {
    try {
      setIsLoading(true)
      const params = new URLSearchParams()
      if (searchTerm) params.set("event_name", searchTerm)
      if (communityFilter) params.set("community_id", communityFilter)

      const qs = params.toString()
      const res = await fetch(qs ? `/api/event?${qs}` : "/api/event")
      const data: Array<Record<string, unknown>> = await res.json()

      const normalized: EventType[] = data.map((e) => {
        const ee = e as unknown as EventType & { community?: string }
        return { ...ee, community: ee.community ?? undefined }
      })

      setEvents(normalized)
    } catch (error) {
      console.error("Error loading events", error)
    } finally {
      setIsLoading(false)
    }
  }, [searchTerm, communityFilter])

  const fetchCommunities = useCallback(async () => {
    try {
      const res = await fetch("/api/community")
      const list: CommunityOption[] = await res.json()
      setCommunities(list)
    } catch (error) {
      console.error("Error loading communities", error)
    }
  }, [])

  useEffect(() => { fetchEvents() }, [fetchEvents])
  useEffect(() => { fetchCommunities() }, [fetchCommunities])

  const handleCreate = () => { setSelectedEvent(null); setModalMode("create") }
  const handleView = (e: EventType) => { setSelectedEvent(e); setModalMode("view") }
  const handleEdit = (e: EventType) => { setSelectedEvent(e); setModalMode("edit") }
  const handleClose = () => { setModalMode(null); setSelectedEvent(null) }

  const handleSaveEvent = async (formData: EventType & { service_ids?: number[] }) => {
    try {
      const isEditing = modalMode === "edit"
      const targetId = isEditing ? (selectedEvent?.event_id ?? formData.event_id) : undefined
      const url = isEditing ? `/api/event/${targetId}` : "/api/event"
      const method = isEditing ? "PATCH" : "POST"

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      })

      if (res.ok) {
        await fetchEvents()
        handleClose()
        setSuccessModal({ open: true, message: isEditing ? "Evento actualizado" : "Evento creado" })
      } else {
        const errData = await res.json().catch(() => ({}))
        setWarningModal({ open: true, message: errData?.error || "Error al guardar el evento" })
      }
    } catch (error) {
      console.error("Error al guardar evento", error)
      setWarningModal({ open: true, message: "Error al guardar evento" })
    }
  }

  const handleDeleteClick = (e: EventType) => { setEventToDelete(e); setConfirmDeleteOpen(true) }
  const handleConfirmDelete = async () => {
    if (!eventToDelete?.event_id) return
    try {
      const res = await fetch(`/api/event/${eventToDelete.event_id}`, { method: "DELETE" })
      if (res.ok) {
        await fetchEvents()
        setSuccessModal({ open: true, message: "Evento eliminado" })
      } else {
        setWarningModal({ open: true, message: "No se puede eliminar porque el evento está asociado a otros datos." })
      }
    } catch {
      setWarningModal({ open: true, message: "No se puede eliminar porque el evento está asociado a otros datos." })
    } finally {
      setConfirmDeleteOpen(false)
      setEventToDelete(null)
    }
  }
  const handleCancelDelete = () => { setConfirmDeleteOpen(false); setEventToDelete(null) }
  const closeSuccessModal = () => setSuccessModal({ open: false, message: "" })
  const closeWarningModal = () => setWarningModal({ open: false, message: "" })

  const handleExportPDF = () => {
    generatePDF({
      title: 'Reporte de Eventos',
      columns: [
        { header: 'Nombre', dataKey: 'event_name' },
        { header: 'Fecha', dataKey: 'event_date' },
        { header: 'Descripción', dataKey: 'description' },
        { header: 'Comunidad', dataKey: 'community' }
      ],
      data: events.map(e => ({ ...e, event_date: formatDate(e.event_date) })),
      fileName: `eventos-${new Date().toISOString().split('T')[0]}.pdf`,
      orientation: 'landscape'
    })
  }

  const handleBulkUploadClick = () => { fileInputRef.current?.click() }

  const handleBulkUploadChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    try {
      const formData = new FormData()
      formData.append('file', file)
      const res = await fetch('/api/event/bulk', { method: 'POST', body: formData })
      if (res.ok) {
        await fetchEvents()
        setSuccessModal({ open: true, message: 'Carga masiva realizada exitosamente' })
      } else {
        const data = await res.json().catch(() => ({ error: 'Error desconocido' }))
        setWarningModal({ open: true, message: data?.error || 'Error al procesar la carga masiva' })
      }
    } catch {
      setWarningModal({ open: true, message: 'Error al subir el archivo' })
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  const openServicesModal = async (event: EventType) => {
    setSelectedEventForServices(event)
    setServicesModalOpen(true)
    setNewServiceId(null)
    setServiceNotes("")
    setLoadingServices(true)
    try {
      const [servicesRes, allRes] = await Promise.all([
        fetch(`/api/event/${event.event_id}/service`),
        fetch("/api/service")
      ])
      const servicesData: EventServiceEntry[] = await servicesRes.json()
      const allData: ServiceType[] = await allRes.json()
      setEventServices(servicesData)
      setAllServices(allData)
    } catch (error) {
      console.error("Error loading services", error)
    } finally {
      setLoadingServices(false)
    }
  }

  const handleAddServiceToEvent = async () => {
    if (!selectedEventForServices || !newServiceId) return
    try {
      const res = await fetch(`/api/event/${selectedEventForServices.event_id}/service`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ service_id: newServiceId, notes: serviceNotes.trim() || undefined })
      })
      if (res.ok) {
        await openServicesModal(selectedEventForServices)
        setNewServiceId(null)
        setServiceNotes("")
        setSuccessModal({ open: true, message: "Servicio agregado al evento" })
      } else {
        setWarningModal({ open: true, message: "Error al agregar el servicio" })
      }
    } catch {
      setWarningModal({ open: true, message: "Error al agregar el servicio" })
    }
  }

  const handleRemoveServiceFromEvent = async (serviceId: number) => {
    if (!selectedEventForServices) return
    try {
      const res = await fetch(`/api/event/${selectedEventForServices.event_id}/service/${serviceId}`, { method: "DELETE" })
      if (res.ok) {
        await openServicesModal(selectedEventForServices)
        setSuccessModal({ open: true, message: "Servicio removido del evento" })
      } else {
        setWarningModal({ open: true, message: "Error al remover el servicio" })
      }
    } catch {
      setWarningModal({ open: true, message: "Error al remover el servicio" })
    }
  }

  const availableServices = allServices.filter(s => !eventServices.some(es => es.service_id === s.service_id))

  const selectedCommunityName = communities.find((c) => String(c.community_id) === communityFilter)?.full_name

  return (
    <>
      <div className="space-y-6">
        <Card className="border-0 from-blue-50 via-white to-blue-50 shadow-sm dark:from-slate-900 dark:via-slate-900 dark:to-slate-900">
          <CardHeader className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
            <div>
              <CardTitle className="text-2xl">Gestión de Eventos</CardTitle>
              <p className="text-sm text-slate-500 dark:text-slate-300">Jornadas y actividades por comunidad</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button type="button" onClick={handleExportPDF} className="bg-emerald-600 hover:bg-emerald-700">
                <FileDown size={18} /> Exportar PDF
              </Button>
              <Button type="button" onClick={handleBulkUploadClick} className="bg-amber-500 hover:bg-amber-600">
                Carga masiva
              </Button>
              <Button type="button" onClick={handleCreate}>
                <Plus size={18} /> Nuevo evento
              </Button>
            </div>
          </CardHeader>
        </Card>

        <Card className="border-0 shadow-sm">
          <CardHeader>
            <CardTitle className="text-lg">Filtros</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <form
              className="grid gap-4 md:grid-cols-2"
              onSubmit={(e) => {
                e.preventDefault()
                fetchEvents()
              }}
            >
              <div className="space-y-2">
                <Label htmlFor="search">Buscar</Label>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <Input
                    id="search"
                    className="pl-9"
                    placeholder="Buscar por nombre"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="communityFilter">Comunidad</Label>
                <Select
                  id="communityFilter"
                  value={communityFilter}
                  onChange={(e) => setCommunityFilter(e.target.value)}
                >
                  <option value="">Todas las comunidades</option>
                  {communities.map((c) => (
                    <option key={c.community_id} value={c.community_id}>
                      {c.full_name}
                    </option>
                  ))}
                </Select>
              </div>
            </form>

            {(searchTerm || communityFilter) ? (
              <div className="flex flex-wrap gap-2">
                {searchTerm ? (
                  <Badge>
                    Nombre: {searchTerm}
                    <X size={12} className="ml-1 cursor-pointer" onClick={() => setSearchTerm("")} />
                  </Badge>
                ) : null}
                {communityFilter ? (
                  <Badge>
                    Comunidad: {selectedCommunityName}
                    <X size={12} className="ml-1 cursor-pointer" onClick={() => setCommunityFilter("")} />
                  </Badge>
                ) : null}
              </div>
            ) : null}
          </CardContent>
        </Card>

        <Card className="border-0 shadow-sm">
          <CardHeader>
            <CardTitle className="text-lg">Listado</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500 dark:bg-slate-800 dark:text-slate-300">
                  <tr className="border-b border-slate-100 dark:border-slate-800">
                    <th className="px-4 py-3 font-semibold">Nombre</th>
                    <th className="px-4 py-3 font-semibold">Fecha</th>
                    <th className="px-4 py-3 font-semibold">Descripción</th>
                    <th className="px-4 py-3 font-semibold">Comunidad</th>
                    <th className="px-4 py-3 font-semibold">Promotor</th>
                    <th className="px-4 py-3 font-semibold text-right">Opciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {isLoading ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-10 text-center text-slate-500 dark:text-slate-400">
                        Cargando eventos...
                      </td>
                    </tr>
                  ) : events.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-10 text-center text-slate-500 dark:text-slate-400">
                        No se encontraron registros.
                      </td>
                    </tr>
                  ) : (
                    events.map((e) => (
                      <tr
                        key={e.event_id ?? e.event_name}
                        className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                      >
                        <td className="px-4 py-3 font-semibold text-slate-900 dark:text-white whitespace-nowrap">
                          {e.event_name}
                        </td>
                        <td className="px-4 py-3 text-slate-700 dark:text-slate-200 whitespace-nowrap">
                          {formatDate(e.event_date)}
                        </td>
                        <td className="px-4 py-3 text-slate-700 dark:text-slate-200 max-w-xs truncate">
                          {e.description || "—"}
                        </td>
                        <td className="px-4 py-3 text-slate-700 dark:text-slate-200">
                          {e.community ?? "—"}
                        </td>
                        <td className="px-4 py-3 text-slate-700 dark:text-slate-200">
                          {e.promoter ?? "—"}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="flex justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => openServicesModal(e)}
                              title="Gestionar servicios"
                              className="rounded-lg p-2 text-violet-600 hover:bg-violet-50 dark:text-violet-400 dark:hover:bg-violet-900/30"
                            >
                              <HandPlatter size={18} />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleView(e)}
                              title="Ver detalles"
                              className="rounded-lg p-2 text-blue-600 hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-blue-900/30"
                            >
                              <Eye size={18} />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleEdit(e)}
                              title="Editar"
                              className="rounded-lg p-2 text-amber-600 hover:bg-amber-50 dark:text-amber-400 dark:hover:bg-amber-900/30"
                            >
                              <PenLine size={18} />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteClick(e)}
                              title="Eliminar"
                              className="rounded-lg p-2 text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-900/30"
                            >
                              <Trash2 size={18} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>

        <input ref={fileInputRef} type="file" accept=".xlsx,.xls" className="hidden" onChange={handleBulkUploadChange} />
      </div>

      <DataModal
        isOpen={modalMode !== null}
        onClose={handleClose}
        title={
          modalMode === "view" ? "Detalles del Evento" :
            modalMode === "edit" ? "Editar Evento" :
              "Registrar Evento"
        }
      >
        {modalMode === "view" ? (
          <EventDetails data={selectedEvent} />
        ) : (
          <EventForm initialData={selectedEvent} onSubmit={handleSaveEvent} />
        )}
      </DataModal>

      <DataModal
        isOpen={servicesModalOpen && !!selectedEventForServices}
        onClose={() => setServicesModalOpen(false)}
        title={`Servicios — ${selectedEventForServices?.event_name ?? ""}`}
      >
        <div className="space-y-6">
          <div className="space-y-2">
            <h4 className="text-sm font-semibold text-slate-700 dark:text-slate-300">
              Servicios asignados ({eventServices.length})
            </h4>
            {loadingServices ? (
              <p className="text-sm text-slate-500 dark:text-slate-400">Cargando...</p>
            ) : eventServices.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Sin servicios asignados. Agrega servicios desde abajo.
              </p>
            ) : (
              <div className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800">
                <table className="w-full border-collapse text-sm">
                  <thead className="bg-slate-50 text-xs uppercase text-slate-500 dark:bg-slate-800 dark:text-slate-300">
                    <tr>
                      <th className="px-4 py-3 font-semibold text-left">Servicio</th>
                      <th className="px-4 py-3 font-semibold text-left">Notas</th>
                      <th className="px-4 py-3 w-10" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {eventServices.map((es) => (
                      <tr key={es.service_id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                        <td className="px-4 py-3 font-medium text-slate-900 dark:text-white">{es.service_name}</td>
                        <td className="px-4 py-3 text-slate-600 dark:text-slate-300 text-xs">{es.notes || "—"}</td>
                        <td className="px-4 py-3">
                          <button
                            type="button"
                            onClick={() => handleRemoveServiceFromEvent(es.service_id)}
                            title="Remover"
                            className="rounded-lg p-1.5 text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-900/30"
                          >
                            <Trash2 size={16} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="space-y-3 border-t border-slate-200 pt-4 dark:border-slate-800">
            <h4 className="text-sm font-semibold text-slate-700 dark:text-slate-300">Agregar servicio</h4>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
              <div className="flex-1 space-y-2">
                <Label htmlFor="newServiceId">Servicio</Label>
                <Select
                  id="newServiceId"
                  value={newServiceId ?? ""}
                  onChange={(e) => setNewServiceId(e.target.value ? Number(e.target.value) : null)}
                >
                  <option value="">Seleccionar servicio</option>
                    {availableServices.map((s) => (
                      <option key={s.service_id} value={s.service_id}>
                        {s.service_name}
                      </option>
                  ))}
                </Select>
              </div>
              <div className="w-full space-y-2 sm:w-48">
                <Label htmlFor="serviceNotes">Notas</Label>
                <Input
                  id="serviceNotes"
                  value={serviceNotes}
                  onChange={(e) => setServiceNotes(e.target.value)}
                  placeholder="Opcional"
                />
              </div>
              <Button type="button" onClick={handleAddServiceToEvent} disabled={!newServiceId}>
                <Plus size={18} /> Agregar
              </Button>
            </div>
            {availableServices.length === 0 && !loadingServices ? (
              <p className="text-xs text-amber-600 dark:text-amber-400">
                Todos los servicios están asignados. Crea servicios nuevos desde la página de Servicios.
              </p>
            ) : null}
          </div>
        </div>
      </DataModal>

      {confirmDeleteOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-slate-900 w-full max-w-md rounded-xl shadow-2xl p-6 border border-slate-200 dark:border-slate-800">
            <h3 className="text-xl font-bold text-slate-800 dark:text-white mb-2">Confirmar eliminación</h3>
            <p className="text-sm text-slate-600 dark:text-slate-300 mb-4">¿Seguro que deseas eliminar el evento {eventToDelete?.event_name}? Esta acción no se puede deshacer.</p>
            <div className="flex justify-end gap-3">
              <button onClick={handleCancelDelete} className="px-4 py-2 rounded-md border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-white">Cancelar</button>
              <button onClick={handleConfirmDelete} className="px-4 py-2 rounded-md bg-red-500 text-white font-semibold hover:bg-red-600">Eliminar</button>
            </div>
          </div>
        </div>
      )}

      {successModal.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-slate-900 w-full max-w-sm rounded-xl shadow-2xl p-6 border border-slate-200 dark:border-slate-800 text-center">
            <h3 className="text-xl font-bold text-slate-800 dark:text-white mb-2">Operación exitosa</h3>
            <p className="text-sm text-slate-600 dark:text-slate-300 mb-4">{successModal.message}</p>
            <button onClick={closeSuccessModal} className="px-4 py-2 rounded-md bg-blue-500 text-white font-semibold hover:bg-blue-600">Aceptar</button>
          </div>
        </div>
      )}

      <WarningModal
        isOpen={warningModal.open}
        message={warningModal.message}
        onClose={closeWarningModal}
      />
    </>
  )
}
