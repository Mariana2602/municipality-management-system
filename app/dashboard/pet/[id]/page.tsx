"use client"

import Link from "next/link"
import { useParams } from "next/navigation"
import { ArrowLeft, Download, Printer, PawPrint, Phone, Calendar, Tag, Info } from "lucide-react"
import { useEffect, useMemo, useRef, useState } from "react"
import { QRCodeCanvas } from "qrcode.react"
import { Button, Card, CardContent, CardHeader, CardTitle, Skeleton } from "@/app/components/ui"

type PetProfile = {
  pet_id: number
  name: string
  species: string
  breed?: string | null
  birthdate?: string | null
  sex?: string | null
  vaccination_status?: string | null
  qr_card?: string | null
  description?: string | null
  status?: string | null
  is_missing?: boolean | null
  created_at?: string | null
  owner: {
    citizen_id: number
    first_name: string
    last_name: string
    phone_number?: string | null
  }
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

const calculateAge = (birthdate?: string | null): string => {
  if (!birthdate) return "--"
  const date = new Date(birthdate)
  if (Number.isNaN(date.getTime())) return "--"
  const today = new Date()
  let years = today.getUTCFullYear() - date.getUTCFullYear()
  const months = today.getUTCMonth() - date.getUTCMonth()
  if (months < 0 || (months === 0 && today.getUTCDate() < date.getUTCDate())) years--
  if (years < 0) return "--"
  if (years === 0) {
    let m = today.getUTCMonth() - date.getUTCMonth()
    if (m < 0) m += 12
    return m <= 0 ? "< 1 mes" : `${m} ${m === 1 ? "mes" : "meses"}`
  }
  return `${years} ${years === 1 ? "año" : "años"}`
}

const asText = (value?: string | number | null) => {
  if (value === null || value === undefined) return "--"
  const text = String(value).trim()
  return text || "--"
}

export default function PetProfilePage() {
  const params = useParams<{ id: string }>()
  const [pet, setPet] = useState<PetProfile | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const printRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!params.id) return
    const load = async () => {
      try {
        setIsLoading(true)
        setError(null)
        const res = await fetch(`/api/pet/${params.id}`, { credentials: "include" })
        if (!res.ok) {
          const body = await res.json().catch(() => ({ error: "No se pudo cargar la ficha" }))
          throw new Error(body.error || "No se pudo cargar la ficha")
        }
        setPet(await res.json())
      } catch (e) {
        setError(e instanceof Error ? e.message : "Error desconocido")
      } finally {
        setIsLoading(false)
      }
    }
    load()
  }, [params.id])

  const qrContent = useMemo(() => {
    if (pet?.qr_card?.trim()) return pet.qr_card.trim()
    if (!pet) return `Mascota ID: ${params.id}`
    const ownerName = [pet.owner.first_name, pet.owner.last_name].join(" ").trim().replace(/_+$/, "")
    const phone = pet.owner.phone_number || ""
    const petName = pet.name.replace(/_+$/, "")
    return `BEGIN:VCARD
VERSION:3.0
FN:${petName} - ${ownerName}
TEL;TYPE=CELL:${phone}
NOTE:Mascota: ${petName}
END:VCARD`
  }, [pet, params.id])

  const qrCanvasRef = useRef<HTMLCanvasElement>(null)

  const handleDownloadQr = () => {
    const canvas = qrCanvasRef.current
    if (!canvas) return
    const url = canvas.toDataURL("image/png")
    const a = document.createElement("a")
    a.href = url
    a.download = `qr_mascota_${pet?.name ?? params.id}.png`
    a.click()
  }

  const handlePrint = () => window.print()

  if (isLoading) {
    return (
      <div className="mx-auto max-w-4xl space-y-4 px-4 py-6">
        <Skeleton className="h-8 w-28" />
        <Skeleton className="h-[500px] w-full" />
      </div>
    )
  }

  if (error || !pet) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-6">
        <Card>
          <CardHeader><CardTitle>Ficha de mascota</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <p className="text-sm text-red-500">{error || "No se pudo cargar la ficha"}</p>
            <Link href={`/dashboard/citizen/${pet?.owner?.citizen_id ?? ""}`}>
              <Button>Volver al dueño</Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    )
  }

  const ownerName = [pet.owner.first_name, pet.owner.last_name].join(" ").trim() || "--"
  const age = calculateAge(pet.birthdate)

  return (
    <>
      {/* Estilos exclusivos para impresión */}
      <style>{`
        @media print {
          body * { visibility: hidden !important; }
          #pet-print-area, #pet-print-area * { visibility: visible !important; }
          #pet-print-area { position: fixed; inset: 0; padding: 2rem; }
          .no-print { display: none !important; }
        }
      `}</style>

      <div className="mx-auto max-w-4xl space-y-6 px-2 sm:px-4 lg:px-6 py-6">
        <Link
          href={`/dashboard/citizen/${pet.owner.citizen_id}`}
          className="no-print inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white"
        >
          <ArrowLeft size={16} /> Volver al dueño
        </Link>

        <div ref={printRef} id="pet-print-area">
          <Card className="border-2 border-slate-200 shadow-md dark:border-slate-800">
            <CardHeader className="flex flex-row items-start justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <PawPrint size={20} className="text-amber-500" />
                  <CardTitle className="text-3xl font-extrabold text-slate-900 dark:text-white">
                    Ficha de Mascota
                  </CardTitle>
                </div>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  Información registrada de la mascota y su propietario.
                </p>
              </div>
              {/* Acciones */}
              <div className="no-print flex gap-2 shrink-0">
                <Button
                  onClick={handleDownloadQr}
                  className="flex items-center gap-1 border border-slate-300 bg-transparent px-3 py-1.5 text-sm text-slate-700 hover:bg-slate-100 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <Download size={14} /> QR
                </Button>
                <Button
                  onClick={handlePrint}
                  className="flex items-center gap-1 border border-slate-300 bg-transparent px-3 py-1.5 text-sm text-slate-700 hover:bg-slate-100 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <Printer size={14} /> Imprimir
                </Button>
              </div>
            </CardHeader>

            <CardContent className="space-y-8 p-6 sm:p-8">
              {/* Layout principal: datos + QR */}
              <div className="grid gap-8 md:grid-cols-[1fr_auto]">
                {/* Columna izquierda: datos */}
                <section className="space-y-6">
                  {/* Nombre y edad grandes */}
                  <div className="flex flex-wrap items-end gap-6">
                    <LabeledValue
                      label="Nombre"
                      value={asText(pet.name)}
                      valueClassName="text-4xl font-extrabold leading-tight text-slate-900 dark:text-white sm:text-5xl"
                    />
                    <LabeledValue
                      label="Edad"
                      value={age}
                      valueClassName="text-4xl font-extrabold leading-tight text-slate-900 dark:text-white sm:text-5xl"
                    />
                    {/* Badge de estado */}
                    {pet.is_missing && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-red-300 bg-red-50 px-3 py-1 text-xs font-bold text-red-700 dark:border-red-700 dark:bg-red-900/30 dark:text-red-300">
                        ⚠ Mascota perdida
                      </span>
                    )}
                  </div>

                  {/* Grid de campos */}
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    <div className="flex items-start gap-2">
                      <Tag size={14} className="mt-1 text-slate-400 shrink-0" />
                      <LabeledValue label="Especie" value={asText(pet.species)} />
                    </div>
                    <div className="flex items-start gap-2">
                      <Tag size={14} className="mt-1 text-slate-400 shrink-0" />
                      <LabeledValue label="Raza" value={asText(pet.breed)} />
                    </div>
                    <div className="flex items-start gap-2">
                      <Info size={14} className="mt-1 text-slate-400 shrink-0" />
                      <LabeledValue label="Sexo" value={asText(pet.sex)} />
                    </div>
                    <div className="flex items-start gap-2">
                      <Calendar size={14} className="mt-1 text-slate-400 shrink-0" />
                      <LabeledValue label="Fecha de nacimiento" value={formatDate(pet.birthdate)} />
                    </div>
                    <div className="flex items-start gap-2">
                      <Calendar size={14} className="mt-1 text-slate-400 shrink-0" />
                      <LabeledValue label="F. Elaboración" value={formatDate(pet.created_at)} />
                    </div>
                    <LabeledValue label="Vacunación" value={asText(pet.vaccination_status)} />
                    <LabeledValue label="Estado" value={asText(pet.status)} />
                  </div>

                  {pet.description && (
                    <div className="space-y-1">
                      <p className="text-xs font-semibold uppercase tracking-[0.12em] text-slate-500 dark:text-slate-400">Descripción</p>
                      <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">{pet.description}</p>
                    </div>
                  )}
                </section>

                {/* Columna derecha: QR */}
                <section className="flex flex-col items-center gap-3">
                  <p className="text-xs font-semibold uppercase tracking-widest text-slate-500 dark:text-slate-400">
                    Código QR
                  </p>
                  <div className="rounded-2xl border-2 border-slate-200 bg-white p-3 shadow-sm dark:border-slate-700 dark:bg-white">
                    <QRCodeCanvas
                      ref={qrCanvasRef}
                      value={qrContent}
                      size={220}
                      marginSize={1}
                      level="M"
                    />
                  </div>
                  <p className="max-w-[220px] text-center text-[10px] text-slate-400 dark:text-slate-500 break-all leading-tight">
                    {qrContent}
                  </p>
                </section>
              </div>

              {/* Separador + datos del dueño */}
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-5 dark:border-slate-700 dark:bg-slate-800/40">
                <p className="mb-3 text-xs font-bold uppercase tracking-widest text-slate-500 dark:text-slate-400">
                  Propietario
                </p>
                <div className="flex flex-wrap items-center gap-6">
                  <LabeledValue
                    label="Nombre"
                    value={ownerName}
                    valueClassName="text-lg font-bold text-slate-900 dark:text-white"
                  />
                  <div className="flex items-center gap-2">
                    <Phone size={14} className="text-slate-400" />
                    <LabeledValue
                      label="Teléfono"
                      value={asText(pet.owner.phone_number)}
                      valueClassName="text-lg font-bold text-slate-900 dark:text-white"
                    />
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  )
}
