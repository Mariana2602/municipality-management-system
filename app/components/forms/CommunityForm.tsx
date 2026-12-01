"use client"

import { useEffect, useState } from "react"
import { CommunityType } from "@/app/types"

interface CommunityFormProps {
  initialData?: CommunityType | null
  onSubmit: (data: CommunityType) => Promise<void>
}

export default function CommunityForm({ initialData, onSubmit }: CommunityFormProps) {
  const [formData, setFormData] = useState<CommunityType>({
    community_number: "",
    short_name: "",
    full_name: "",
  })
  const [isSubmitting, setIsSubmitting] = useState(false)

  useEffect(() => {
    if (initialData) {
      setFormData({
        community_id: initialData.community_id,
        community_number: initialData.community_number,
        short_name: initialData.short_name,
        full_name: initialData.full_name,
      })
    }
  }, [initialData])

  const handleChange = (field: keyof CommunityType, value: string | number) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!formData.full_name.trim() || !formData.community_number.trim() || !formData.short_name.trim()) return
    try {
      setIsSubmitting(true)
      await onSubmit({
        ...formData,
        community_number: formData.community_number.trim(),
        short_name: formData.short_name.trim(),
        full_name: formData.full_name.trim(),
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <form className="space-y-4" onSubmit={handleSubmit}>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1" htmlFor="community_number">Número</label>
          <input
            id="community_number"
            type="text"
            value={formData.community_number}
            onChange={(e) => handleChange("community_number", e.target.value)}
            className="w-full p-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
            placeholder="Ej. 01"
            required
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1" htmlFor="short_name">Nombre corto</label>
          <input
            id="short_name"
            type="text"
            value={formData.short_name}
            onChange={(e) => handleChange("short_name", e.target.value)}
            className="w-full p-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
            placeholder="Ej. Los Pinos"
            required
          />
        </div>
      </div>
      <div>
        <label className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1" htmlFor="full_name">Nombre completo</label>
        <input
          id="full_name"
          type="text"
          value={formData.full_name}
          onChange={(e) => handleChange("full_name", e.target.value)}
          className="w-full p-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
          placeholder="Ej. Comunidad Los Pinos, Sector A"
          required
        />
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
