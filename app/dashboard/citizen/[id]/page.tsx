"use client"

import Link from "next/link"
import { useParams } from "next/navigation"
import { ArrowLeft, MapPin, Plus, Star, X, Trash2, PenLine, BarChart3 } from "lucide-react"
import { useEffect, useMemo, useState } from "react"
import { Button, Card, CardContent, CardHeader, CardTitle, Skeleton } from "@/app/components/ui"
import CitizenParticipationForm from "@/app/components/forms/CitizenParticipationForm"
import ServiceFrequencyChart from "@/app/components/charts/ServiceFrequencyChart"
import TagManager from "@/app/components/citizen/TagManager"

type CitizenProfile = {
  citizen_id: number
  first_name: string
  last_name: string
  dni: string
  sex?: string | null
  birthdate?: string | null
  phone_number?: string | null
  email?: string | null
  address?: string | null
  municipality?: string | null
  sector?: string | null
  polling_station?: string | null
  promoter_name?: string | null
  vip?: boolean | null
  tags?: Array<{ tag_id?: number; tag_name: string }>
  community?: {
    name: string
    location?: {
      location_name: string
      latitude: number
      longitude: number
      address?: string | null
    } | null
  } | null
}

type CitizenServiceEntry = {
  participation_date: string | null
  event_name: string
  service_name: string
  notes?: string | null
  event_id: number
  service_id: number
}

type CitizenPet = {
  pet_id: number
  species: string
  name: string
}

type ParticipationCount = {
  service_name: string
  count: number
}

type CitizenProfileResponse = {
  citizen: CitizenProfile
  services: CitizenServiceEntry[]
  pets: CitizenPet[]
}

function LabeledValue({
  label,
  value,
  valueClassName,
}: {
  label: string
  value: string
  valueClassName?: string
}) {
  return (
    <div className="space-y-1">
      <p className="text-xs font-semibold uppercase tracking-[0.12em] text-slate-500 dark:text-slate-400">{label}</p>
      <p className={valueClassName || "text-base font-semibold text-slate-900 dark:text-slate-100"}>{value}</p>
    </div>
  )
}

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

const calculateAge = (birthdate?: string | null) => {
  if (!birthdate) return null
  const date = new Date(birthdate)
  if (Number.isNaN(date.getTime())) return null

  const today = new Date()
  let age = today.getUTCFullYear() - date.getUTCFullYear()
  const monthDiff = today.getUTCMonth() - date.getUTCMonth()
  if (monthDiff < 0 || (monthDiff === 0 && today.getUTCDate() < date.getUTCDate())) {
    age -= 1
  }

  return age >= 0 ? age : null
}

const asText = (value?: string | number | null) => {
  if (value === null || value === undefined) return "--"
  const text = String(value).trim()
  return text ? text : "--"
}

const normalizeNamePart = (value?: string | null) => {
  const text = String(value ?? "").trim()
  if (!text) return ""
  const withoutTrailingUnderscore = text.replace(/\s*_+\s*$/g, "").trim()
  if (!withoutTrailingUnderscore || /^_+$/.test(withoutTrailingUnderscore)) return ""
  return withoutTrailingUnderscore
}

export default function CitizenProfilePage() {
  const params = useParams<{ id: string }>()
  const [profile, setProfile] = useState<CitizenProfileResponse | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [petModalOpen, setPetModalOpen] = useState(false)
  const [petForm, setPetForm] = useState({
    name: "", species: "", breed: "", birthdate: "",
    sex: "", vaccination_status: "", status: "",
    description: "", is_missing: false,
  })
  const [petSaving, setPetSaving] = useState(false)
  const [petError, setPetError] = useState<string | null>(null)

  const [participationModalOpen, setParticipationModalOpen] = useState(false)
  const [participationFrequency, setParticipationFrequency] = useState<ParticipationCount[]>([])
  const [confirmDeleteParticipation, setConfirmDeleteParticipation] = useState<CitizenServiceEntry | null>(null)
  const [editParticipation, setEditParticipation] = useState<CitizenServiceEntry | null>(null)
  const [editDate, setEditDate] = useState("")
  const [savingEdit, setSavingEdit] = useState(false)
  const [deletingParticipation, setDeletingParticipation] = useState(false)

  const loadProfile = async () => {
    try {
      setIsLoading(true)
      setError(null)

      const res = await fetch(`/api/citizen/${params.id}`, { credentials: "include" })
      if (!res.ok) {
        const payload = await res.json().catch(() => ({ error: "No se pudo cargar la ficha" }))
        throw new Error(payload.error || "No se pudo cargar la ficha")
      }

      const payload: CitizenProfileResponse = await res.json()
      setProfile(payload)

      const freq: ParticipationCount[] = []
      payload.services.forEach((s) => {
        const existing = freq.find(f => f.service_name === s.service_name)
        if (existing) {
          existing.count++
        } else {
          freq.push({ service_name: s.service_name, count: 1 })
        }
      })
      setParticipationFrequency(freq)
    } catch (fetchError) {
      const message = fetchError instanceof Error ? fetchError.message : "No se pudo cargar la ficha"
      setError(message)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    if (params.id) {
      loadProfile()
    }
  }, [params.id])

  const handleOpenPetModal = () => {
    setPetForm({ name: "", species: "", breed: "", birthdate: "", sex: "", vaccination_status: "", status: "", description: "", is_missing: false })
    setPetError(null)
    setPetModalOpen(true)
  }

  const handleSavePet = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!petForm.name.trim() || !petForm.species.trim()) {
      setPetError("Nombre y especie son obligatorios.")
      return
    }
    try {
      setPetSaving(true)
      setPetError(null)
      const res = await fetch("/api/pet", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: petForm.name.trim(),
          species: petForm.species.trim(),
          breed: petForm.breed.trim() || undefined,
          birthdate: petForm.birthdate || undefined,
          sex: petForm.sex || undefined,
          vaccination_status: petForm.vaccination_status || undefined,
          status: petForm.status || undefined,
          description: petForm.description.trim() || undefined,
          is_missing: petForm.is_missing,
          citizen_id: Number(params.id),
        }),
      })
      if (!res.ok) {
        const body = await res.json().catch(() => ({}))
        throw new Error(body.error || "Error al guardar")
      }
      await loadProfile()
      setPetModalOpen(false)
    } catch (err) {
      setPetError(err instanceof Error ? err.message : "Error al guardar")
    } finally {
      setPetSaving(false)
    }
  }

  const handleEditParticipation = (entry: CitizenServiceEntry) => {
    setEditParticipation(entry)
    setEditDate(entry.participation_date ? entry.participation_date.split("T")[0] : "")
  }

  const handleSaveEditParticipation = async () => {
    if (!editParticipation) return
    try {
      setSavingEdit(true)
      const citizenId = Number(params.id)
      const { event_id, service_id } = editParticipation

      const res = await fetch(`/api/citizen/${citizenId}/participation`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          event_id,
          service_id,
          participation_date: editDate || undefined
        })
      })

      if (!res.ok) {
        const body = await res.json().catch(() => ({}))
        throw new Error(body.error || "Error al actualizar")
      }
      await loadProfile()
      setEditParticipation(null)
    } catch (err) {
      console.error(err)
    } finally {
      setSavingEdit(false)
    }
  }

  const handleDeleteParticipation = async () => {
    if (!confirmDeleteParticipation) return
    try {
      setDeletingParticipation(true)
      const citizenId = Number(params.id)
      const { event_id, service_id } = confirmDeleteParticipation

      const res = await fetch(`/api/citizen/${citizenId}/participation?citizen_id=${citizenId}&event_id=${event_id}&service_id=${service_id}`, {
        method: "DELETE"
      })

      if (!res.ok) {
        const body = await res.json().catch(() => ({}))
        throw new Error(body.error || "Error al eliminar")
      }
      await loadProfile()
      setConfirmDeleteParticipation(null)
    } catch (err) {
      console.error(err)
    } finally {
      setDeletingParticipation(false)
    }
  }

  const age = useMemo(() => calculateAge(profile?.citizen.birthdate), [profile?.citizen.birthdate])

  const mapUrl = useMemo(() => {
    const location = profile?.citizen.community?.location
    if (!location) return null
    const lat = location.latitude
    const lng = location.longitude

    if (typeof lat !== "number" || typeof lng !== "number") return null

    const delta = 0.01
    const bbox = `${lng - delta}%2C${lat - delta}%2C${lng + delta}%2C${lat + delta}`
    return `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${lat}%2C${lng}`
  }, [profile?.citizen.community?.location])

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-28" />
        <Skeleton className="h-80 w-full" />
        <Skeleton className="h-80 w-full" />
      </div>
    )
  }

  if (error || !profile) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Ficha personal</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-sm text-red-500">{error || "No se pudo cargar la ficha personal"}</p>
          <Link href="/dashboard/citizen">
            <Button>Volver al listado</Button>
          </Link>
        </CardContent>
      </Card>
    )
  }

  const { citizen, services, pets } = profile
  const fullName = [citizen.first_name, citizen.last_name]
    .map((value) => normalizeNamePart(value))
    .filter(Boolean)
    .join(" ") || "--"
  const ageText = age !== null ? `${age} años` : "--"

  return (
    <>
    <div className="mx-auto max-w-[88rem] space-y-6 px-2 sm:px-4 lg:px-6">
      <Link href="/dashboard/citizen" className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white">
        <ArrowLeft size={16} /> Volver
      </Link>

      <Card className="border-2 border-slate-200 shadow-md dark:border-slate-800">
        <CardHeader className="space-y-2">
          <CardTitle className="text-3xl font-extrabold text-slate-900 dark:text-white">Ficha personal</CardTitle>
          <p className="text-sm text-slate-600 dark:text-slate-300">Resumen detallado de información del ciudadano.</p>
        </CardHeader>
        <CardContent className="space-y-8 p-6 sm:p-8">
          <section className="space-y-6">
              <div className="flex flex-wrap items-end gap-6">
                <LabeledValue
                  label="Nombre"
                  value={fullName}
                  valueClassName="text-4xl font-extrabold leading-tight text-slate-900 dark:text-white sm:text-5xl"
                />
                <LabeledValue
                  label="Edad"
                  value={ageText}
                  valueClassName="text-4xl font-extrabold leading-tight text-slate-900 dark:text-white sm:text-5xl"
                />
                <div className="pb-1">
                  <span
                    className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-semibold ${
                      citizen.vip
                        ? "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-200"
                        : "border-slate-200 bg-slate-50 text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                    }`}
                  >
                    <Star size={12} className={citizen.vip ? "fill-current" : ""} />
                    {citizen.vip ? "VIP activo" : "VIP inactivo"}
                  </span>
                </div>
              </div>

              <LabeledValue
                label="Cédula"
                value={asText(citizen.dni)}
                valueClassName="text-2xl font-bold text-slate-800 dark:text-slate-100 sm:text-3xl"
              />

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <LabeledValue
                  label="Teléfono"
                  value={asText(citizen.phone_number)}
                  valueClassName="text-lg font-semibold text-slate-800 dark:text-slate-100"
                />
                <LabeledValue label="Correo electrónico" value={asText(citizen.email)} />
                <LabeledValue label="Sexo" value={asText(citizen.sex)} />
                <LabeledValue label="Fecha de nacimiento" value={formatDate(citizen.birthdate)} />
                <LabeledValue label="Municipio" value={asText(citizen.municipality)} />
                <LabeledValue label="Sector" value={asText(citizen.sector)} />
                <LabeledValue label="Centro electoral" value={asText(citizen.polling_station)} />
                <LabeledValue label="Comunidad" value={asText(citizen.community?.name)} />
                <LabeledValue label="Promotor" value={asText(citizen.promoter_name)} />
              </div>

              <LabeledValue label="Dirección" value={asText(citizen.address)} />

              <div className="space-y-2 border-t border-slate-200 pt-4 dark:border-slate-700">
                <div className="flex flex-wrap items-baseline gap-x-6 gap-y-1">
                  <h2 className="text-lg font-bold text-slate-900 dark:text-white">Geolocalización</h2>
                  <p className="text-sm text-slate-700 dark:text-slate-200">
                    <span className="text-xs font-semibold uppercase tracking-[0.12em] text-slate-500 dark:text-slate-400">
                      Punto de referencia:{" "}
                    </span>
                    {asText(citizen.community?.location?.location_name)}
                  </p>
                </div>
                <div className="max-w-md overflow-hidden rounded-xl border border-slate-300 dark:border-slate-700">
                  {mapUrl ? (
                    <iframe
                      title="Mapa de ubicación"
                      src={mapUrl}
                      className="h-[180px] w-full"
                      loading="lazy"
                      referrerPolicy="no-referrer-when-downgrade"
                    />
                  ) : (
                    <div className="flex h-[140px] flex-col items-center justify-center gap-1.5 bg-slate-100 px-4 text-slate-500 dark:bg-slate-800 dark:text-slate-300">
                      <MapPin size={18} />
                      <p className="text-sm">Mapa no disponible</p>
                      <p className="text-xs text-center">Registra una ubicación en el sector para visualizar el mapa.</p>
                    </div>
                  )}
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-[0.12em] text-slate-500 dark:text-slate-400">Etiquetas</p>
                <TagManager
                  citizenId={citizen.citizen_id}
                  tags={citizen.tags || []}
                  onTagsChange={(newTags) => {
                    setProfile(prev => prev ? {
                      ...prev,
                      citizen: { ...prev.citizen, tags: newTags }
                    } : null)
                  }}
                />
              </div>
          </section>

          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Servicios</h2>
                <button
                  onClick={() => setParticipationModalOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-blue-500 px-3 py-1.5 text-sm font-semibold text-white hover:bg-blue-600 transition-colors"
                >
                  <Plus size={15} /> Agregar servicio
                </button>
              </div>

              {participationFrequency.length > 0 && (
                <div className="rounded-xl border border-slate-200 dark:border-slate-700 p-4 bg-slate-50 dark:bg-slate-800/50">
                  <div className="flex items-center gap-2 mb-3">
                    <BarChart3 size={16} className="text-blue-500" />
                    <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300">Frecuencia de participación en servicios</h3>
                  </div>
                  <ServiceFrequencyChart data={participationFrequency} />
                </div>
              )}

              <div className="overflow-hidden rounded-xl border border-slate-300 dark:border-slate-700">
                <table className="w-full text-sm">
                  <thead className="bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                    <tr>
                      <th className="px-4 py-2 text-left font-semibold">Servicio</th>
                      <th className="px-4 py-2 text-left font-semibold">Evento</th>
                      <th className="px-4 py-2 text-right font-semibold">Fecha</th>
                      <th className="px-4 py-2 w-20"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {services.length === 0 && (
                      <tr>
                        <td className="px-4 py-4 text-slate-500 dark:text-slate-300" colSpan={4}>Sin servicios registrados</td>
                      </tr>
                    )}
                    {services.map((entry, index) => (
                      <tr key={`${entry.event_id}-${entry.service_id}-${index}`} className="border-b border-slate-300 last:border-0 dark:border-slate-700">
                        <td className="px-4 py-3 font-medium text-slate-800 dark:text-slate-100">{entry.service_name}</td>
                        <td className="px-4 py-3 text-slate-700 dark:text-slate-200">{entry.event_name}</td>
                        <td className="px-4 py-3 text-right text-slate-600 dark:text-slate-300">{formatDate(entry.participation_date)}</td>
                        <td className="px-4 py-3 flex gap-1 justify-end">
                          <button
                            onClick={() => handleEditParticipation(entry)}
                            className="text-amber-500 hover:text-amber-700 p-1"
                            title="Editar fecha"
                          >
                            <PenLine size={14} />
                          </button>
                          <button
                            onClick={() => setConfirmDeleteParticipation(entry)}
                            className="text-red-400 hover:text-red-600 p-1"
                            title="Eliminar"
                          >
                            <Trash2 size={14} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Mascotas</h2>
                <button
                  onClick={handleOpenPetModal}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3 py-1.5 text-sm font-semibold text-white hover:bg-amber-600 transition-colors"
                >
                  <Plus size={15} /> Agregar mascota
                </button>
              </div>
              <div className="overflow-hidden rounded-xl border border-slate-300 dark:border-slate-700">
                <table className="w-full text-sm">
                  <thead className="bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                    <tr>
                      <th className="px-4 py-2 text-left font-semibold">Nombre</th>
                      <th className="px-4 py-2 text-left font-semibold">Especie</th>
                      <th className="px-4 py-2 w-8" />
                    </tr>
                  </thead>
                  <tbody>
                    {pets.length === 0 && (
                      <tr>
                        <td className="px-4 py-4 text-slate-500 dark:text-slate-300" colSpan={3}>Sin mascotas registradas</td>
                      </tr>
                    )}
                    {pets.map((pet) => (
                      <tr
                        key={pet.pet_id}
                        className="border-b border-slate-300 last:border-0 dark:border-slate-700 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors"
                        onClick={() => window.location.href = `/dashboard/pet/${pet.pet_id}`}
                      >
                        <td className="px-4 py-3 font-medium text-slate-900 dark:text-slate-100">{pet.name}</td>
                        <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{pet.species}</td>
                        <td className="px-4 py-3 text-slate-400 dark:text-slate-500 text-right text-xs">→</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        </CardContent>
      </Card>
    </div>

    {participationModalOpen && (
      <CitizenParticipationForm
        citizenId={Number(params.id)}
        onClose={() => setParticipationModalOpen(false)}
        onSaved={() => { setParticipationModalOpen(false); loadProfile() }}
      />
    )}

    {editParticipation && (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
        <div className="bg-white dark:bg-slate-900 w-full max-w-sm rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
          <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800">
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">Editar participación</h3>
            <button onClick={() => setEditParticipation(null)} className="text-slate-400 hover:text-slate-700 dark:hover:text-white">
              <X size={20} />
            </button>
          </div>
          <div className="p-6 space-y-4">
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">Servicio</p>
              <p className="font-semibold text-slate-800 dark:text-white">{editParticipation.service_name}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">Evento</p>
              <p className="text-slate-700 dark:text-slate-200">{editParticipation.event_name}</p>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">Fecha de participación</label>
              <input
                type="date"
                value={editDate}
                onChange={(e) => setEditDate(e.target.value)}
                className="w-full p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm"
              />
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button onClick={() => setEditParticipation(null)} className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-white text-sm">Cancelar</button>
              <button onClick={handleSaveEditParticipation} disabled={savingEdit} className="px-4 py-2 rounded-lg bg-blue-500 text-white font-semibold text-sm hover:bg-blue-600 disabled:opacity-60">
                {savingEdit ? "Guardando..." : "Guardar"}
              </button>
            </div>
          </div>
        </div>
      </div>
    )}

    {confirmDeleteParticipation && (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
        <div className="bg-white dark:bg-slate-900 w-full max-w-md rounded-xl shadow-2xl p-6 border border-slate-200 dark:border-slate-800">
          <h3 className="text-xl font-bold text-slate-800 dark:text-white mb-2">Confirmar eliminación</h3>
          <p className="text-sm text-slate-600 dark:text-slate-300 mb-4">
            ¿Seguro que deseas eliminar la participación en <strong>{confirmDeleteParticipation.service_name}</strong> del evento {confirmDeleteParticipation.event_name}?
          </p>
          <div className="flex justify-end gap-3">
            <button onClick={() => setConfirmDeleteParticipation(null)} className="px-4 py-2 rounded-md border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-white">Cancelar</button>
            <button onClick={handleDeleteParticipation} disabled={deletingParticipation} className="px-4 py-2 rounded-md bg-red-500 text-white font-semibold hover:bg-red-600 disabled:opacity-60">
              {deletingParticipation ? "Eliminando..." : "Eliminar"}
            </button>
          </div>
        </div>
      </div>
    )}

    {petModalOpen && (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
        <div className="bg-white dark:bg-slate-900 w-full max-w-lg rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
          <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800">
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">Nueva mascota</h3>
            <button onClick={() => setPetModalOpen(false)} className="text-slate-400 hover:text-slate-700 dark:hover:text-white">
              <X size={20} />
            </button>
          </div>
          <form onSubmit={handleSavePet} className="p-6 space-y-4">
            {petError && <p className="text-sm text-red-500">{petError}</p>}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">Nombre *</label>
                <input required type="text" value={petForm.name} onChange={e => setPetForm(p => ({ ...p, name: e.target.value }))} className="w-full p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">Especie *</label>
                <input required type="text" value={petForm.species} onChange={e => setPetForm(p => ({ ...p, species: e.target.value }))} className="w-full p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">Raza</label>
                <input type="text" value={petForm.breed} onChange={e => setPetForm(p => ({ ...p, breed: e.target.value }))} className="w-full p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">F. Nacimiento</label>
                <input type="date" value={petForm.birthdate} onChange={e => setPetForm(p => ({ ...p, birthdate: e.target.value }))} className="w-full p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">Sexo</label>
                <select value={petForm.sex} onChange={e => setPetForm(p => ({ ...p, sex: e.target.value }))} className="w-full p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm">
                  <option value="">--</option>
                  <option value="Macho">Macho</option>
                  <option value="Hembra">Hembra</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">Vacunación</label>
                <select value={petForm.vaccination_status} onChange={e => setPetForm(p => ({ ...p, vaccination_status: e.target.value }))} className="w-full p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm">
                  <option value="">--</option>
                  <option value="Al día">Al día</option>
                  <option value="Parcialmente vacunado">Parcialmente vacunado</option>
                  <option value="No vacunado">No vacunado</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">Estado</label>
                <select value={petForm.status} onChange={e => setPetForm(p => ({ ...p, status: e.target.value }))} className="w-full p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm">
                  <option value="">--</option>
                  <option value="Activo">Activo</option>
                  <option value="Inactivo">Inactivo</option>
                  <option value="Adoptado">Adoptado</option>
                </select>
              </div>
              <div className="flex items-center gap-2 pt-5">
                <input id="is_missing_modal" type="checkbox" checked={petForm.is_missing} onChange={e => setPetForm(p => ({ ...p, is_missing: e.target.checked }))} />
                <label htmlFor="is_missing_modal" className="text-sm text-slate-700 dark:text-slate-300">¿Extraviado?</label>
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">Descripción</label>
              <textarea rows={2} value={petForm.description} onChange={e => setPetForm(p => ({ ...p, description: e.target.value }))} className="w-full p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm" />
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button type="button" onClick={() => setPetModalOpen(false)} className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-white text-sm">Cancelar</button>
              <button type="submit" disabled={petSaving} className="px-4 py-2 rounded-lg bg-amber-500 text-white font-semibold text-sm hover:bg-amber-600 disabled:opacity-60">
                {petSaving ? "Guardando..." : "Guardar mascota"}
              </button>
            </div>
          </form>
        </div>
      </div>
    )}
  </>
  )
}
