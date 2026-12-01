"use client"

import { useState } from "react"
import { X, Loader2 } from "lucide-react"

interface InlineServiceCreatorProps {
  onClose: () => void
  onCreated: (service: { service_id: number; service_name: string }) => void
}

export default function InlineServiceCreator({ onClose, onCreated }: InlineServiceCreatorProps) {
  const [serviceName, setServiceName] = useState("")
  const [description, setDescription] = useState("")
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSave = async () => {
    const name = serviceName.trim()
    if (!name) {
      setError("El nombre es obligatorio")
      return
    }
    try {
      setSaving(true)
      setError(null)
      const res = await fetch("/api/service", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          service_name: name,
          description: description.trim() || undefined
        })
      })
      if (res.ok) {
        const data = await res.json()
        onCreated({ service_id: data.service_id, service_name: data.service_name })
      } else {
        const body = await res.json().catch(() => ({}))
        setError(body.error || "Error al crear servicio")
      }
    } catch {
      setError("Error al guardar")
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/30 backdrop-blur-sm p-4">
      <div className="bg-white dark:bg-slate-900 w-full max-w-sm rounded-xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3 border-b border-slate-200 dark:border-slate-800">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">Nuevo servicio</h3>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-700 dark:hover:text-white">
            <X size={16} />
          </button>
        </div>
        <div className="p-5 space-y-3">
          {error && <p className="text-xs text-red-500 bg-red-50 dark:bg-red-900/30 p-2 rounded">{error}</p>}
          <div>
            <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">Nombre *</label>
            <input
              type="text"
              value={serviceName}
              onChange={(e) => setServiceName(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSave()}
              className="w-full p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:border-blue-400 focus:ring-2 focus:ring-blue-200 dark:focus:ring-blue-800"
              placeholder="Nombre del servicio"
              autoFocus
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">Descripción</label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm resize-none"
              placeholder="Descripción del servicio"
            />
          </div>
          <div className="flex justify-end gap-2 pt-1">
            <button type="button" onClick={onClose} className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-white text-xs">Cancelar</button>
            <button type="button" onClick={handleSave} disabled={saving || !serviceName.trim()} className="px-3 py-1.5 rounded-lg bg-blue-500 text-white font-semibold text-xs hover:bg-blue-600 disabled:opacity-60 inline-flex items-center gap-1.5">
              {saving ? <><Loader2 size={14} className="animate-spin" /> Guardando...</> : "Crear"}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
