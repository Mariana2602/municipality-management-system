'use client'

import { useCallback, useEffect, useRef, useState } from "react"
import { Eye, PenLine, Plus, Search, Trash2, X, FileDown, Users } from "lucide-react"
import { generatePDF } from "@/app/lib/pdfGenerator"
import DataModal from "@/app/components/modals/DataModal"
import WarningModal from "@/app/components/modals/WarningModal"
import ServiceCitizenManager from "@/app/components/modals/ServiceCitizenManager"
import ServiceForm from "@/app/components/forms/ServiceForm"
import ServiceDetails from "@/app/components/details/ServiceDetails"
import { ServiceType } from "@/app/types"
import { Badge, Button, Card, CardContent, CardHeader, CardTitle, Input, Label } from "@/app/components/ui"

export default function ServicePage() {
  const [services, setServices] = useState<ServiceType[]>([])
  const [searchTerm, setSearchTerm] = useState("")
  const [isLoading, setIsLoading] = useState(true)
  const [modalMode, setModalMode] = useState<"create" | "edit" | "view" | null>(null)
  const [selectedService, setSelectedService] = useState<ServiceType | null>(null)
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false)
  const [serviceToDelete, setServiceToDelete] = useState<ServiceType | null>(null)
  const [successModal, setSuccessModal] = useState<{ open: boolean; message: string }>({ open: false, message: "" })
  const [warningModal, setWarningModal] = useState<{ open: boolean; message: string }>({ open: false, message: "" })
  const [citizenModalService, setCitizenModalService] = useState<ServiceType | null>(null)
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  const fetchServices = useCallback(async () => {
    try {
      setIsLoading(true)
      const params = new URLSearchParams()
      if (searchTerm) params.set("service_name", searchTerm)

      const qs = params.toString()
      const res = await fetch(qs ? `/api/service?${qs}` : "/api/service")
      const data: ServiceType[] = await res.json()

      setServices(data)
    } catch (error) {
      console.error("Error loading services", error)
    } finally {
      setIsLoading(false)
    }
  }, [searchTerm])

  useEffect(() => { fetchServices() }, [fetchServices])

  const handleCreate = () => { setSelectedService(null); setModalMode("create") }
  const handleView = (s: ServiceType) => { setSelectedService(s); setModalMode("view") }
  const handleEdit = (s: ServiceType) => { setSelectedService(s); setModalMode("edit") }
  const handleClose = () => { setModalMode(null); setSelectedService(null) }

  const handleSaveService = async (formData: ServiceType) => {
    try {
      const isEditing = modalMode === "edit"
      const targetId = isEditing ? (selectedService?.service_id ?? formData.service_id) : undefined
      const url = isEditing ? `/api/service/${targetId}` : "/api/service"
      const method = isEditing ? "PATCH" : "POST"

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      })

      if (res.ok) {
        await fetchServices()
        handleClose()
        setSuccessModal({ open: true, message: isEditing ? "Servicio actualizado" : "Servicio creado" })
      } else {
        console.error("Error en la respuesta del servidor")
      }
    } catch (error) {
      console.error("Error al guardar servicio", error)
    }
  }

  const handleDeleteClick = (s: ServiceType) => { setServiceToDelete(s); setConfirmDeleteOpen(true) }
  const handleConfirmDelete = async () => {
    if (!serviceToDelete?.service_id) return
    try {
      const res = await fetch(`/api/service/${serviceToDelete.service_id}`, { method: "DELETE" })
      if (res.ok) {
        await fetchServices()
        setSuccessModal({ open: true, message: "Servicio eliminado" })
      } else {
        setWarningModal({ open: true, message: "No se puede eliminar porque el servicio está asociado a otros datos." })
      }
    } catch {
      setWarningModal({ open: true, message: "No se puede eliminar porque el servicio está asociado a otros datos." })
    } finally {
      setConfirmDeleteOpen(false)
      setServiceToDelete(null)
    }
  }
  const handleCancelDelete = () => { setConfirmDeleteOpen(false); setServiceToDelete(null) }
  const closeSuccessModal = () => setSuccessModal({ open: false, message: "" })
  const closeWarningModal = () => setWarningModal({ open: false, message: "" })

  const handleExportPDF = () => {
    generatePDF({
      title: 'Reporte de Servicios',
      columns: [
        { header: 'Nombre', dataKey: 'service_name' },
        { header: 'Descripción', dataKey: 'description' }
      ],
      data: services.map(s => ({ ...s })),
      fileName: `servicios-${new Date().toISOString().split('T')[0]}.pdf`,
      orientation: 'landscape'
    })
  }

  const handleBulkUploadClick = () => {
    fileInputRef.current?.click()
  }

  const handleBulkUploadChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    try {
      const formData = new FormData()
      formData.append('file', file)

      const res = await fetch('/api/service/bulk', {
        method: 'POST',
        body: formData,
      })

      if (res.ok) {
        await fetchServices()
        setSuccessModal({ open: true, message: 'Carga masiva realizada exitosamente' })
      } else {
        const data = await res.json().catch(() => ({ error: 'Error desconocido' }))
        setWarningModal({ open: true, message: data?.error || 'Error al procesar la carga masiva' })
      }
    } catch (err) {
      setWarningModal({ open: true, message: 'Error al subir el archivo' })
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }


  return (
    <>
      <div className="space-y-6">
        <Card className="border-0 from-blue-50 via-white to-blue-50 shadow-sm dark:from-slate-900 dark:via-slate-900 dark:to-slate-900">
          <CardHeader className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
            <div>
              <CardTitle className="text-2xl">Gestión de Servicios</CardTitle>
              <p className="text-sm text-slate-500 dark:text-slate-300">Administración de servicios disponibles</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button type="button" onClick={handleExportPDF} className="bg-emerald-600 hover:bg-emerald-700">
                <FileDown size={18} /> Exportar PDF
              </Button>
              <Button type="button" onClick={handleBulkUploadClick} className="bg-amber-500 hover:bg-amber-600">
                Carga masiva
              </Button>
              <Button type="button" onClick={handleCreate}>
                <Plus size={18} /> Nuevo servicio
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
                fetchServices()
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
            </form>

            {searchTerm ? (
              <div className="flex flex-wrap gap-2">
                <Badge>
                  Nombre: {searchTerm}
                  <X size={12} className="ml-1 cursor-pointer" onClick={() => setSearchTerm("")} />
                </Badge>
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
                    <th className="px-4 py-3 font-semibold">Descripción</th>
                    <th className="px-4 py-3 font-semibold">Promotor</th>
                    <th className="px-4 py-3 font-semibold text-right">Opciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {isLoading ? (
                    <tr>
                      <td colSpan={4} className="px-4 py-10 text-center text-slate-500 dark:text-slate-400">
                        Cargando servicios...
                      </td>
                    </tr>
                  ) : services.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="px-4 py-10 text-center text-slate-500 dark:text-slate-400">
                        No se encontraron registros.
                      </td>
                    </tr>
                  ) : (
                    services.map((s) => (
                      <tr
                        key={s.service_id ?? s.service_name}
                        className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                      >
                        <td className="px-4 py-3 font-semibold text-slate-900 dark:text-white whitespace-nowrap">
                          {s.service_name}
                        </td>
                        <td className="px-4 py-3 text-slate-700 dark:text-slate-200 max-w-xs truncate">
                          {s.description || "—"}
                        </td>
                        <td className="px-4 py-3 text-slate-700 dark:text-slate-200">
                          {s.promoter ?? "—"}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="flex justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => setCitizenModalService(s)}
                              title="Agregar ciudadanos"
                              className="rounded-lg p-2 text-violet-600 hover:bg-violet-50 dark:text-violet-400 dark:hover:bg-violet-900/30"
                            >
                              <Users size={18} />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleView(s)}
                              title="Ver detalles"
                              className="rounded-lg p-2 text-blue-600 hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-blue-900/30"
                            >
                              <Eye size={18} />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleEdit(s)}
                              title="Editar"
                              className="rounded-lg p-2 text-amber-600 hover:bg-amber-50 dark:text-amber-400 dark:hover:bg-amber-900/30"
                            >
                              <PenLine size={18} />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteClick(s)}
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
          modalMode === "view" ? "Detalles del Servicio" :
            modalMode === "edit" ? "Editar Servicio" :
              "Registrar Servicio"
        }
      >
        {modalMode === "view" ? (
          <ServiceDetails data={selectedService} />
        ) : (
          <ServiceForm initialData={selectedService} onSubmit={handleSaveService} />
        )}
      </DataModal>

      {citizenModalService && (
        <ServiceCitizenManager
          serviceId={citizenModalService.service_id!}
          serviceName={citizenModalService.service_name}
          onClose={() => setCitizenModalService(null)}
          onSaved={() => setSuccessModal({ open: true, message: "Ciudadanos agregados exitosamente" })}
        />
      )}

      {confirmDeleteOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-slate-900 w-full max-w-md rounded-xl shadow-2xl p-6 border border-slate-200 dark:border-slate-800">
            <h3 className="text-xl font-bold text-slate-800 dark:text-white mb-2">Confirmar eliminación</h3>
            <p className="text-sm text-slate-600 dark:text-slate-300 mb-4">¿Seguro que deseas eliminar el servicio {serviceToDelete?.service_name}? Esta acción no se puede deshacer.</p>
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
