"use client"

import { useCallback, useEffect, useState } from "react"
import { PetType } from "@/app/types"

interface PetFormProps {
  initialData?: PetType | null
  onSubmit: (data: PetType) => Promise<void>
}

type CitizenOption = { citizen_id: number; first_name: string; last_name: string }

export default function PetForm({ initialData, onSubmit }: PetFormProps) {
  const [formData, setFormData] = useState<PetType>({
    name: "",
    species: "",
    breed: "",
    birthdate: "",
    sex: "",
    vaccination_status: "",
    qr_card: "",
    description: "",
    status: "",
    is_missing: false,
    citizen_id: undefined,
  })
  const [citizens, setCitizens] = useState<CitizenOption[]>([])
  const [isSubmitting, setIsSubmitting] = useState(false)

  useEffect(() => {
    if (initialData) {
      setFormData({
        pet_id: initialData.pet_id,
        name: initialData.name,
        species: initialData.species,
        breed: initialData.breed ?? "",
        birthdate: initialData.birthdate ?? "",
        sex: initialData.sex ?? "",
        vaccination_status: initialData.vaccination_status ?? "",
        qr_card: initialData.qr_card ?? "",
        description: initialData.description ?? "",
        status: initialData.status ?? "",
        is_missing: !!initialData.is_missing,
        citizen_id: initialData.citizen_id,
      })
    }
  }, [initialData])

  const fetchCitizens = useCallback(async () => {
    try {
      const res = await fetch("/api/citizen")
      const list: Array<{ citizen_id: number; first_name: string; last_name: string }> = await res.json()
      setCitizens(list)
    } catch (error) {
      console.error("Error loading citizens", error)
    }
  }, [])

  useEffect(() => { fetchCitizens() }, [fetchCitizens])

  const handleChange = (field: keyof PetType, value: any) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!formData.name.trim() || !formData.species.trim()) return
    try {
      setIsSubmitting(true)
      await onSubmit({
        ...formData,
        name: formData.name.trim(),
        species: formData.species.trim(),
        breed: formData.breed?.trim() || undefined,
        description: formData.description?.trim() || undefined,
        status: formData.status?.trim() || undefined,
        vaccination_status: formData.vaccination_status?.trim() || undefined,
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <form className="space-y-4" onSubmit={handleSubmit}>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1" htmlFor="name">Nombre</label>
          <input id="name" type="text" value={formData.name} onChange={(e) => handleChange("name", e.target.value)} className="w-full p-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white" required />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1" htmlFor="species">Especie</label>
          <input id="species" type="text" value={formData.species} onChange={(e) => handleChange("species", e.target.value)} className="w-full p-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white" required />
        </div>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1" htmlFor="breed">Raza</label>
          <input id="breed" type="text" value={formData.breed ?? ""} onChange={(e) => handleChange("breed", e.target.value)} className="w-full p-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white" />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1" htmlFor="birthdate">Fecha de nacimiento</label>
          <input id="birthdate" type="date" value={formData.birthdate ?? ""} onChange={(e) => handleChange("birthdate", e.target.value)} className="w-full p-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white" />
        </div>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1" htmlFor="sex">Sexo</label>
          <select id="sex" value={formData.sex ?? ""} onChange={(e) => handleChange("sex", e.target.value)} className="w-full p-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white">
            <option value="">--</option>
            <option value="Macho">Macho</option>
            <option value="Hembra">Hembra</option>
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1" htmlFor="vaccination_status">Vacunación</label>
          <select id="vaccination_status" value={formData.vaccination_status ?? ""} onChange={(e) => handleChange("vaccination_status", e.target.value)} className="w-full p-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white">
            <option value="">--</option>
            <option value="Al día">Al día</option>
            <option value="Parcialmente vacunado">Parcialmente vacunado</option>
            <option value="No vacunado">No vacunado</option>
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1" htmlFor="status">Estado</label>
          <select id="status" value={formData.status ?? ""} onChange={(e) => handleChange("status", e.target.value)} className="w-full p-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white">
            <option value="">--</option>
            <option value="Activo">Activo</option>
            <option value="Inactivo">Inactivo</option>
            <option value="Adoptado">Adoptado</option>
          </select>
        </div>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1" htmlFor="qr_card">QR</label>
          <input id="qr_card" type="text" value={formData.qr_card ?? ""} onChange={(e) => handleChange("qr_card", e.target.value)} className="w-full p-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white" />
        </div>
        <div className="flex items-center gap-2">
          <input id="is_missing" type="checkbox" checked={!!formData.is_missing} onChange={(e) => handleChange("is_missing", e.target.checked)} />
          <label htmlFor="is_missing" className="text-sm text-slate-700 dark:text-slate-200">¿Extraviado?</label>
        </div>
      </div>
      <div>
        <label className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1" htmlFor="description">Descripción</label>
        <textarea id="description" value={formData.description ?? ""} onChange={(e) => handleChange("description", e.target.value)} className="w-full p-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white" rows={3} />
      </div>
      <div>
        <label className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1" htmlFor="citizen_id">Propietario</label>
        <select id="citizen_id" value={formData.citizen_id ?? ""} onChange={(e) => handleChange("citizen_id", e.target.value ? Number(e.target.value) : undefined)} className="w-full p-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white">
          <option value="">Sin propietario</option>
          {citizens.map((c) => (
            <option key={c.citizen_id} value={c.citizen_id}>{c.first_name} {c.last_name}</option>
          ))}
        </select>
      </div>
      <div className="flex justify-end gap-3">
        <button type="submit" disabled={isSubmitting} className="px-4 py-2 rounded-md bg-blue-500 text-white font-semibold hover:bg-blue-600 disabled:opacity-60">
          {isSubmitting ? "Guardando..." : "Guardar"}
        </button>
      </div>
    </form>
  )
}
