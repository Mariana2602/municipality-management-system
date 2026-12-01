"use client"

import { useCallback, useEffect, useState } from "react"
import { Eye, MapPin, PenLine, Plus, Search, Trash2, X } from "lucide-react"
import DataModal from "@/app/components/modals/DataModal"
import LocationForm from "@/app/components/forms/LocationForm"
import LocationDetails from "@/app/components/details/LocationDetails"
import { LocationClassificationType, LocationType } from "@/app/types"
import { Button, Card, CardContent, CardHeader, CardTitle } from "@/app/components/ui"

type CommunityOption = { community_id: number; community_number: string; full_name: string; short_name: string }

export default function LocationPage() {
  const [locations, setLocations] = useState<LocationType[]>([])
  const [classifications, setClassifications] = useState<LocationClassificationType[]>([])
  const [communities, setCommunities] = useState<CommunityOption[]>([])
  const [searchTerm, setSearchTerm] = useState("")
  const [classificationFilter, setClassificationFilter] = useState("")
  const [urbanizacionFilter, setUrbanizacionFilter] = useState("")
  const [isLoading, setIsLoading] = useState(true)
  const [modalMode, setModalMode] = useState<"create" | "edit" | "view" | null>(null)
  const [selectedLocation, setSelectedLocation] = useState<LocationType | null>(null)
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false)
  const [locationToDelete, setLocationToDelete] = useState<LocationType | null>(null)
  const [successModal, setSuccessModal] = useState<{ open: boolean; message: string }>({ open: false, message: "" })

  const [showClassManager, setShowClassManager] = useState(false)
  const [newClassName, setNewClassName] = useState("")
  const [editingClassId, setEditingClassId] = useState<number | null>(null)
  const [editClassName, setEditClassName] = useState("")

  const fetchLocations = useCallback(async () => {
    try {
      setIsLoading(true)
      const params = new URLSearchParams()
      if (searchTerm) params.set("location_name", searchTerm)
      if (classificationFilter) params.set("classification_id", classificationFilter)
      const qs = params.toString()
      const res = await fetch(qs ? `/api/location?${qs}` : "/api/location")
      let data: LocationType[] = await res.json()
      if (urbanizacionFilter) {
        data = data.filter(l => l.community_number === urbanizacionFilter)
      }
      setLocations(data)
    } catch {} finally {
      setIsLoading(false)
    }
  }, [searchTerm, classificationFilter, urbanizacionFilter])

  const fetchClassifications = async () => {
    try {
      const res = await fetch("/api/location-classification")
      if (res.ok) setClassifications(await res.json())
    } catch {}
  }

  const fetchCommunities = async () => {
    try {
      const res = await fetch("/api/community")
      if (res.ok) setCommunities(await res.json())
    } catch {}
  }

  useEffect(() => { fetchLocations() }, [fetchLocations])
  useEffect(() => { fetchClassifications(); fetchCommunities() }, [])

  const uniqueUrbanizaciones = [...new Set(communities.map(c => c.community_number).filter(Boolean))].sort()

  const handleCreate = () => { setSelectedLocation(null); setModalMode("create") }
  const handleView = (l: LocationType) => { setSelectedLocation(l); setModalMode("view") }
  const handleEdit = (l: LocationType) => { setSelectedLocation(l); setModalMode("edit") }
  const handleClose = () => { setModalMode(null); setSelectedLocation(null) }

  const handleSaveLocation = async (formData: LocationType) => {
    const isEditing = modalMode === "edit"
    const targetId = isEditing ? (selectedLocation?.location_id ?? formData.location_id) : undefined
    const url = isEditing ? `/api/location/${targetId}` : "/api/location"
    const method = isEditing ? "PATCH" : "POST"
    const res = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(formData) })
    if (res.ok) {
      await fetchLocations()
      handleClose()
      setSuccessModal({ open: true, message: isEditing ? "Ubicación actualizada" : "Ubicación creada" })
    }
  }

  const handleDeleteClick = (l: LocationType) => { setLocationToDelete(l); setConfirmDeleteOpen(true) }
  const handleConfirmDelete = async () => {
    if (!locationToDelete?.location_id) return
    await fetch(`/api/location/${locationToDelete.location_id}`, { method: "DELETE" })
    await fetchLocations()
    setConfirmDeleteOpen(false); setLocationToDelete(null)
    setSuccessModal({ open: true, message: "Ubicación eliminada" })
  }

  const handleDeleteClass = async (id: number) => {
    const res = await fetch(`/api/location-classification/${id}`, { method: "DELETE" })
    if (res.ok) { await fetchClassifications(); await fetchLocations() }
  }
  const handleCreateClass = async () => {
    if (!newClassName.trim()) return
    const res = await fetch("/api/location-classification", {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: newClassName.trim() })
    })
    if (res.ok) { setNewClassName(""); await fetchClassifications() }
  }
  const handleUpdateClass = async (id: number) => {
    if (!editClassName.trim()) return
    const res = await fetch(`/api/location-classification/${id}`, {
      method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: editClassName.trim() })
    })
    if (res.ok) { setEditingClassId(null); setEditClassName(""); await fetchClassifications() }
  }

  return (
    <>
      <div className="space-y-6">
        <Card className="border-0 bg-gradient-to-r from-blue-50 via-white to-blue-50 shadow-md dark:from-slate-900 dark:via-slate-900 dark:to-slate-900">
          <CardHeader className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <CardTitle className="text-2xl">Gestión de Ubicaciones</CardTitle>
              <p className="text-sm text-slate-600 dark:text-slate-300">Administra ubicaciones, sectores y clasificaciones</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center rounded-full bg-blue-100 px-3 py-1 text-xs font-medium text-blue-700 dark:bg-blue-900/40 dark:text-blue-100">
                {locations.length} ubicaciones
              </span>
            </div>
          </CardHeader>
          <CardContent className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="search"
                  placeholder="Buscar por nombre..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-9 pr-4 py-2 text-sm rounded-lg border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white w-full sm:w-56 focus:outline-none focus:ring-2 focus:ring-blue-200"
                />
              </div>
              <select
                value={urbanizacionFilter}
                onChange={(e) => setUrbanizacionFilter(e.target.value)}
                className="py-2 px-3 text-sm rounded-lg border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-200"
              >
                <option value="">Todas las urbanizaciones</option>
                {uniqueUrbanizaciones.map((n) => (
                  <option key={n} value={n}>Urbanización {n}</option>
                ))}
              </select>
              <select
                value={classificationFilter}
                onChange={(e) => setClassificationFilter(e.target.value)}
                className="py-2 px-3 text-sm rounded-lg border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-200"
              >
                <option value="">Todas las clasificaciones</option>
                {classifications.map((c) => (
                  <option key={c.classification_id} value={c.classification_id}>{c.name}</option>
                ))}
              </select>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button onClick={() => setShowClassManager(!showClassManager)} className="bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700">
                Clasificaciones
              </Button>
              <Button onClick={handleCreate}>
                <Plus size={18} /> Nueva ubicación
              </Button>
            </div>
          </CardContent>
        </Card>

        {showClassManager && (
          <Card className="border-0 shadow-sm">
            <CardHeader>
              <CardTitle className="text-base">Gestionar Clasificaciones</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newClassName}
                  onChange={(e) => setNewClassName(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter") handleCreateClass() }}
                  placeholder="Nueva clasificación"
                  className="flex-1 rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
                <Button onClick={handleCreateClass} className="bg-sky-600 hover:bg-sky-700 text-sm">Crear</Button>
              </div>
              <ul className="space-y-1">
                {classifications.map((c) => (
                  <li key={c.classification_id} className="flex items-center justify-between rounded-lg border border-slate-100 px-3 py-2 dark:border-slate-700">
                    {editingClassId === c.classification_id ? (
                      <div className="flex flex-1 gap-2">
                        <input
                          type="text" value={editClassName} onChange={(e) => setEditClassName(e.target.value)}
                          onKeyDown={(e) => { if (e.key === "Enter") handleUpdateClass(c.classification_id!) }}
                          className="flex-1 rounded border border-slate-300 px-2 py-0.5 text-sm dark:border-slate-600 dark:bg-slate-700 dark:text-white" autoFocus
                        />
                        <button onClick={() => handleUpdateClass(c.classification_id!)} className="text-xs text-sky-600 font-medium">Guardar</button>
                        <button onClick={() => { setEditingClassId(null); setEditClassName("") }} className="text-xs text-slate-400">Cancelar</button>
                      </div>
                    ) : (
                      <>
                        <span className="text-sm text-slate-700 dark:text-slate-200">{c.name}</span>
                        <span className="text-xs text-slate-400">{c._count?.locations ?? 0} ubicaciones</span>
                        <div className="flex gap-1 ml-2">
                          <button onClick={() => { setEditingClassId(c.classification_id!); setEditClassName(c.name) }} className="p-1 text-slate-400 hover:text-sky-600"><PenLine size={14} /></button>
                          <button onClick={() => handleDeleteClass(c.classification_id!)} className="p-1 text-slate-400 hover:text-red-600"><Trash2 size={14} /></button>
                        </div>
                      </>
                    )}
                  </li>
                ))}
                {classifications.length === 0 && (
                  <p className="text-sm text-slate-400 text-center py-4">No hay clasificaciones creadas</p>
                )}
              </ul>
            </CardContent>
          </Card>
        )}

        {(searchTerm || classificationFilter || urbanizacionFilter) && (
          <div className="flex flex-wrap gap-2">
            {searchTerm && (
              <span className="inline-flex items-center gap-1 rounded-full bg-blue-100 px-3 py-1 text-xs font-medium text-blue-700 dark:bg-blue-900/40 dark:text-blue-100">
                Nombre: {searchTerm}
                <X size={12} className="cursor-pointer" onClick={() => setSearchTerm("")} />
              </span>
            )}
            {urbanizacionFilter && (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-3 py-1 text-xs font-medium text-amber-700 dark:bg-amber-900/40 dark:text-amber-100">
                Urbanización: {urbanizacionFilter}
                <X size={12} className="cursor-pointer" onClick={() => setUrbanizacionFilter("")} />
              </span>
            )}
            {classificationFilter && (
              <span className="inline-flex items-center gap-1 rounded-full bg-violet-100 px-3 py-1 text-xs font-medium text-violet-700 dark:bg-violet-900/40 dark:text-violet-100">
                {classifications.find(c => c.classification_id === Number(classificationFilter))?.name}
                <X size={12} className="cursor-pointer" onClick={() => setClassificationFilter("")} />
              </span>
            )}
          </div>
        )}

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3, 4, 5, 6].map(i => (
              <div key={i} className="h-48 rounded-xl bg-slate-100 dark:bg-slate-800 animate-pulse" />
            ))}
          </div>
        ) : locations.length === 0 ? (
          <Card className="border-0 shadow-sm">
            <CardContent className="flex flex-col items-center justify-center py-16 text-center">
              <MapPin size={48} className="text-slate-300 dark:text-slate-600 mb-4" />
              <p className="text-lg font-medium text-slate-500 dark:text-slate-400">No se encontraron ubicaciones</p>
              <p className="text-sm text-slate-400 dark:text-slate-500 mt-1">Crea una nueva ubicación para empezar</p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {locations.map((l) => (
              <Card key={l.location_id} className="group border-0 shadow-sm hover:shadow-md transition-shadow duration-200">
                <CardContent className="p-5 space-y-3">
                  <div className="flex items-start justify-between">
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold text-slate-900 dark:text-white truncate">{l.location_name}</h3>
                      <div className="flex flex-wrap gap-1.5 mt-1.5">
                        {l.classification && (
                          <span className="inline-flex items-center rounded-full bg-sky-100 px-2 py-0.5 text-xs font-medium text-sky-700 dark:bg-sky-900/40 dark:text-sky-300">
                            {l.classification}
                          </span>
                        )}
                        {l.community_number && (
                          <span className="inline-flex items-center rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-700 dark:bg-amber-900/40 dark:text-amber-300">
                            Urb. {l.community_number}
                          </span>
                        )}
                        {l.community_name && (
                          <span className="inline-flex items-center rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-medium text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300">
                            {l.community_name}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  {l.google_maps_link && (
                    <a
                      href={l.google_maps_link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-sm font-medium text-sky-600 hover:text-sky-700 dark:text-sky-400 dark:hover:text-sky-300 transition-colors"
                    >
                      <MapPin size={14} /> Ver en Google Maps
                    </a>
                  )}
                  {l.address && (
                    <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2">{l.address}</p>
                  )}
                  <div className="flex gap-2 pt-3 border-t border-slate-100 dark:border-slate-700">
                    <button onClick={() => handleView(l)} className="flex-1 flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-medium text-green-700 bg-green-50 hover:bg-green-100 dark:bg-green-900/20 dark:text-green-400 dark:hover:bg-green-900/40 transition-colors">
                      <Eye size={14} /> Ver
                    </button>
                    <button onClick={() => handleEdit(l)} className="flex-1 flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-medium text-amber-700 bg-amber-50 hover:bg-amber-100 dark:bg-amber-900/20 dark:text-amber-400 dark:hover:bg-amber-900/40 transition-colors">
                      <PenLine size={14} /> Editar
                    </button>
                    <button onClick={() => handleDeleteClick(l)} className="flex-1 flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-medium text-red-700 bg-red-50 hover:bg-red-100 dark:bg-red-900/20 dark:text-red-400 dark:hover:bg-red-900/40 transition-colors">
                      <Trash2 size={14} /> Eliminar
                    </button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      <DataModal isOpen={modalMode !== null} onClose={handleClose}
        title={modalMode === "view" ? "Detalles de la Ubicación" : modalMode === "edit" ? "Editar Ubicación" : "Registrar Ubicación"}>
        {modalMode === "view" ? <LocationDetails data={selectedLocation} /> : <LocationForm initialData={selectedLocation} onSubmit={handleSaveLocation} />}
      </DataModal>

      {confirmDeleteOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-slate-900 w-full max-w-md rounded-xl shadow-2xl p-6 border border-slate-200 dark:border-slate-800">
            <h3 className="text-xl font-bold text-slate-800 dark:text-white mb-2">Confirmar eliminación</h3>
            <p className="text-sm text-slate-600 dark:text-slate-300 mb-4">¿Seguro que deseas eliminar la ubicación {locationToDelete?.location_name}?</p>
            <div className="flex justify-end gap-3">
              <Button onClick={() => setConfirmDeleteOpen(false)} className="bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-white dark:hover:bg-slate-700">Cancelar</Button>
              <Button onClick={handleConfirmDelete} className="bg-red-600 hover:bg-red-700">Eliminar</Button>
            </div>
          </div>
        </div>
      )}

      {successModal.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-slate-900 w-full max-w-sm rounded-xl shadow-2xl p-6 text-center border border-slate-200 dark:border-slate-800">
            <h3 className="text-xl font-bold text-slate-800 dark:text-white mb-2">Operación exitosa</h3>
            <p className="text-sm text-slate-600 dark:text-slate-300 mb-4">{successModal.message}</p>
            <Button onClick={() => setSuccessModal({ open: false, message: "" })}>Aceptar</Button>
          </div>
        </div>
      )}
    </>
  )
}
