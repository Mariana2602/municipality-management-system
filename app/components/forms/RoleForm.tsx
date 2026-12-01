"use client"

import { useEffect, useState } from "react"
import { RoleType } from "@/app/types"

interface RoleFormProps {
  initialData?: RoleType | null
  onSubmit: (data: RoleType) => Promise<void>
}

export default function RoleForm({ initialData, onSubmit }: RoleFormProps) {
  const [formData, setFormData] = useState<RoleType>({
    role_name: "",
    description: ""
  })
  const [isSubmitting, setIsSubmitting] = useState(false)

  useEffect(() => {
    if (initialData) {
      setFormData({
        role_id: initialData.role_id,
        role_name: initialData.role_name,
        description: initialData.description ?? ""
      })
    }
  }, [initialData])

  const handleChange = (field: keyof RoleType, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!formData.role_name.trim()) return
    try {
      setIsSubmitting(true)
      await onSubmit({
        ...formData,
        role_name: formData.role_name.trim(),
        description: formData.description?.trim() ?? ""
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <form className="space-y-4" onSubmit={handleSubmit}>
      <div>
        <label className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1" htmlFor="role_name">Nombre del rol</label>
        <input
          id="role_name"
          type="text"
          value={formData.role_name}
          onChange={(e) => handleChange("role_name", e.target.value)}
          className="w-full p-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
          placeholder="Ej. Administrador"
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
          placeholder="Breve descripción del rol"
          rows={3}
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
