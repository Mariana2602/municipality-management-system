"use client"

import { useEffect, useRef, useState } from "react"
import { Search, Plus, Trash2, X, ChevronDown, Loader2 } from "lucide-react"
import InlineServiceCreator from "./InlineServiceCreator"
import { ServiceType } from "@/app/types"

interface ServiceSelectorProps {
  selectedId: number | null
  onChange: (id: number | null) => void
  excludeIds?: number[]
  onDeleteService?: (id: number) => void
}

export default function ServiceSelector({ selectedId, onChange, excludeIds = [], onDeleteService }: ServiceSelectorProps) {
  const [services, setServices] = useState<ServiceType[]>([])
  const [search, setSearch] = useState("")
  const [isOpen, setIsOpen] = useState(false)
  const [loading, setLoading] = useState(true)
  const [showCreator, setShowCreator] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState<ServiceType | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)
  const containerRef = useRef<HTMLDivElement>(null)

  const fetchServices = async () => {
    try {
      setLoading(true)
      const res = await fetch("/api/service")
      const data: ServiceType[] = await res.json()
      setServices(data)
    } catch {
      setServices([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchServices() }, [])

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false)
      }
    }
    document.addEventListener("mousedown", handleClickOutside)
    return () => document.removeEventListener("mousedown", handleClickOutside)
  }, [])

  const selectedService = services.find(s => s.service_id === selectedId)

  const availableServices = services.filter(s => !excludeIds.includes(s.service_id ?? 0))

  const filtered = availableServices.filter(s => {
    if (!search) return true
    const term = search.toLowerCase()
    return s.service_name.toLowerCase().includes(term)
  })

  const handleSelect = (id: number | null) => {
    onChange(id)
    setIsOpen(false)
    setSearch("")
  }

  const handleCreated = (svc: { service_id: number; service_name: string }) => {
    setShowCreator(false)
    setServices(prev => [...prev, { service_id: svc.service_id, service_name: svc.service_name, description: null }])
    onChange(svc.service_id)
    setIsOpen(false)
    setSearch("")
  }

  const handleDeleteConfirm = async () => {
    if (!confirmDelete?.service_id) return
    try {
      setDeleting(true)
      setDeleteError(null)
      const res = await fetch(`/api/service/${confirmDelete.service_id}`, { method: "DELETE" })
      if (res.ok) {
        setServices(prev => prev.filter(s => s.service_id !== confirmDelete.service_id))
        if (selectedId === confirmDelete.service_id) onChange(null)
        if (onDeleteService) onDeleteService(confirmDelete.service_id)
        setConfirmDelete(null)
      } else {
        const body = await res.json().catch(() => ({}))
        setDeleteError(body.error || "Error al eliminar el servicio")
      }
    } catch {
      setDeleteError("Error al eliminar el servicio")
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className="relative" ref={containerRef}>
      <div className="flex gap-1.5 items-center">
        {selectedId && (
          <button
            type="button"
            onClick={() => selectedService && setConfirmDelete(selectedService)}
            className="p-2 rounded-lg text-red-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/30 shrink-0"
            title="Eliminar servicio"
          >
            <Trash2 size={16} />
          </button>
        )}

        <button
          type="button"
          onClick={() => { setIsOpen(!isOpen); if (!isOpen) fetchServices() }}
          className="flex-1 flex items-center justify-between p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-left min-w-0"
        >
          {selectedService ? (
            <span className="text-slate-900 dark:text-white truncate">
              {selectedService.service_name}
            </span>
          ) : (
            <span className="text-slate-400">Seleccionar servicio...</span>
          )}
          <ChevronDown size={16} className={`shrink-0 text-slate-400 transition-transform ${isOpen ? "rotate-180" : ""}`} />
        </button>

        <button
          type="button"
          onClick={() => setShowCreator(true)}
          className="p-2.5 rounded-lg bg-blue-500 text-white hover:bg-blue-600 shrink-0"
          title="Crear nuevo servicio"
        >
          <Plus size={16} />
        </button>
      </div>

      {isOpen && (
        <div className="absolute z-50 mt-1 w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-lg overflow-hidden">
          <div className="p-2 border-b border-slate-100 dark:border-slate-700 sticky top-0 bg-white dark:bg-slate-800">
            <div className="relative">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar servicio..."
                className="w-full pl-8 pr-8 py-1.5 rounded-lg border border-slate-200 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white text-xs focus:border-blue-400 focus:ring-2 focus:ring-blue-200 dark:focus:ring-blue-800"
                autoFocus
              />
              {search && (
                <button onClick={() => setSearch("")} className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                  <X size={14} />
                </button>
              )}
            </div>
          </div>
          <div className="max-h-48 overflow-y-auto">
            {loading ? (
              <div className="flex items-center gap-2 p-4 text-xs text-slate-500">
                <Loader2 size={14} className="animate-spin" /> Cargando...
              </div>
            ) : filtered.length === 0 ? (
              <p className="p-4 text-xs text-slate-400 text-center">No se encontraron servicios</p>
            ) : (
              filtered.map(s => (
                <button
                  key={s.service_id}
                  type="button"
                  onClick={() => handleSelect(s.service_id ?? null)}
                  className={`w-full text-left px-3 py-2 text-sm hover:bg-slate-50 dark:hover:bg-slate-700/50 ${s.service_id === selectedId ? "bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300" : "text-slate-700 dark:text-slate-200"}`}
                >
                  <span className="font-medium">{s.service_name}</span>
                </button>
              ))
            )}
          </div>
        </div>
      )}

      {showCreator && (
        <InlineServiceCreator
          onClose={() => setShowCreator(false)}
          onCreated={handleCreated}
        />
      )}

      {confirmDelete && (
        <div className="fixed inset-0 z-[61] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-slate-900 w-full max-w-sm rounded-xl shadow-2xl p-5 border border-slate-200 dark:border-slate-800">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-1">Eliminar servicio</h3>
            <p className="text-xs text-slate-600 dark:text-slate-300 mb-4">
              ¿Eliminar &quot;{confirmDelete.service_name}&quot; permanentemente? Esto afectará todos los eventos donde esté asignado.
            </p>
            {deleteError && (
              <p className="text-xs text-red-500 bg-red-50 dark:bg-red-900/30 p-2 rounded mb-3">{deleteError}</p>
            )}
            <div className="flex justify-end gap-2">
              <button onClick={() => { setConfirmDelete(null); setDeleteError(null) }} disabled={deleting} className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-white text-xs">Cancelar</button>
              <button onClick={handleDeleteConfirm} disabled={deleting} className="px-3 py-1.5 rounded-lg bg-red-500 text-white font-semibold text-xs hover:bg-red-600 disabled:opacity-60 inline-flex items-center gap-1.5">
                {deleting ? <><Loader2 size={12} className="animate-spin" /> Eliminando...</> : "Eliminar"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
