"use client"

import { useEffect, useState } from "react"
import { ServiceType } from "@/app/types"
import PromoterSelector from "@/app/components/modals/PromoterSelector"

interface ServiceFormProps {
  initialData?: ServiceType | null
  onSubmit: (data: ServiceType) => Promise<void>
}

export default function ServiceForm({ initialData, onSubmit }: ServiceFormProps) {
  const [formData, setFormData] = useState<ServiceType>({
    service_name: "",
    description: ""
  })
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [promoter, setPromoter] = useState<{ promoter_id: number; name: string } | null>(null)

  useEffect(() => {
    if (initialData) {
      setFormData({
        service_id: initialData.service_id,
        service_name: initialData.service_name,
        description: initialData.description ?? ""
      })
    }
  }, [initialData])

  const handleChange = (field: keyof ServiceType, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!formData.service_name.trim()) return
    try {
      setIsSubmitting(true)
      await onSubmit({
        ...formData,
        service_name: formData.service_name.trim(),
        description: formData.description?.trim() ?? "",
        promoter_id: promoter?.promoter_id ?? undefined,
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <form className="space-y-4" onSubmit={handleSubmit}>
      <div>
        <label className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1" htmlFor="service_name">Nombre del servicio</label>
        <input
          id="service_name"
          type="text"
          value={formData.service_name}
          onChange={(e) => handleChange("service_name", e.target.value)}
          className="w-full p-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
          placeholder="Ej. Atención Médica"
          required
        />
      </div>
      <div>
        <label className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1" htmlFor="description">Descripción</label>
        <textarea
          id="description"
          value={formData.description ?? ""}
          onChange={(e) => handleChange("description", e.target.value)}
          className="w-full p-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
          placeholder="Breve descripción del servicio"
          rows={3}
        />
      </div>
      <div>
        <label className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1">Promotor</label>
        <PromoterSelector value={promoter} onChange={setPromoter} />
      </div>
      <div className="flex justify-end gap-3">
        <button
          type="submit"
          disabled={isSubmitting}
          className="px-4 py-2 rounded-md bg-blue-500 text-white font-semibold hover:bg-blue-600 disabled:opacity-60"
        >
          {isSubmitting ? "Guardando..." : "Guardar"}
        </button>
      </div>
    </form>
  )
}
