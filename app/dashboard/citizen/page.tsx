'use client'

import { ChangeEvent, useCallback, useEffect, useMemo, useRef, useState } from "react"
import { useSession } from "next-auth/react"
import { useRouter } from "next/navigation"
import { Download, FileDown, Plus, Upload } from "lucide-react"
import * as XLSX from "xlsx"
import { generatePDF } from "@/app/lib/pdfGenerator"
import DataModal from "@/app/components/modals/DataModal"
import WarningModal from "@/app/components/modals/WarningModal"
import CitizenForm from "@/app/components/forms/CitizenForm"
import CitizenDetails from "@/app/components/details/CitizenDetails"
import { Citizen } from "@/app/types"
import { CitizenFilters, CitizenFiltersState } from "@/app/components/citizen/CitizenFilters"
import { CitizenTable } from "@/app/components/citizen/CitizenTable"
import { Badge, Button, Card, CardContent, CardHeader, CardTitle } from "@/app/components/ui"

type CommunityOption = { community_id: number; full_name: string }

const initialFilters: CitizenFiltersState = {
  search: "",
  sex: "",
  communityId: "",
  pollingStation: "",
  sector: "",
  birthMonth: "",
  vip: "",
  promoterName: "",
  ageRange: {},
  tagIds: []
}

const toDateOnlyString = (value?: string | Date | null) => {
  if (!value) return undefined
  if (value instanceof Date) {
    const y = value.getUTCFullYear()
    const m = String(value.getUTCMonth() + 1).padStart(2, "0")
    const d = String(value.getUTCDate()).padStart(2, "0")
    return `${y}-${m}-${d}`
  }
  const text = String(value)
  const match = text.match(/^(\d{4})-(\d{2})-(\d{2})/)
  if (match) return `${match[1]}-${match[2]}-${match[3]}`
  const date = new Date(text)
  if (Number.isNaN(date.getTime())) return undefined
  const y = date.getUTCFullYear()
  const m = String(date.getUTCMonth() + 1).padStart(2, "0")
  const d = String(date.getUTCDate()).padStart(2, "0")
  return `${y}-${m}-${d}`
}

const parseDateOnly = (value?: string) => {
  if (!value) return null
  const match = value.match(/^(\d{4})-(\d{2})-(\d{2})$/)
  if (match) {
    const year = Number(match[1])
    const month = Number(match[2])
    const day = Number(match[3])
    return new Date(Date.UTC(year, month - 1, day, 12))
  }
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return null
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate(), 12))
}

const formatDateOnly = (value?: string) => {
  const date = parseDateOnly(value)
  if (!date) return ""
  return new Intl.DateTimeFormat("es-ES", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "UTC" }).format(date)
}

const normalizeCitizen = (citizen: Record<string, unknown>): Citizen => {
  type RawCitizen = Omit<Citizen, 'community' | 'campaigns'> & {
    community?: string | { name: string }
    campaigns?: string[] | { title: string }[]
  }

  const current = citizen as RawCitizen
  const birthdateStr = toDateOnlyString(current.birthdate)

  return {
    ...current,
    birthdate: birthdateStr,
    community: typeof current.community === 'string' ? { name: current.community } : current.community,
    campaigns: Array.isArray(current.campaigns)
      ? current.campaigns.map((campaign) => (typeof campaign === 'string' ? { title: campaign } : campaign))
      : []
  }
}

const calculateAge = (birthdate?: string) => {
  const dob = parseDateOnly(birthdate)
  if (!dob) return null
  const today = new Date()
  const year = today.getUTCFullYear()
  const month = today.getUTCMonth()
  const day = today.getUTCDate()
  let age = year - dob.getUTCFullYear()
  const monthDiff = month - dob.getUTCMonth()
  if (monthDiff < 0 || (monthDiff === 0 && day < dob.getUTCDate())) {
    age -= 1
  }
  return age >= 0 ? age : null
}

type SensitiveAction = "backup" | "deleteAll" | "bulkUpload"

async function requestActionToken(action: SensitiveAction, password: string): Promise<string> {
  const res = await fetch("/api/auth/sensitive-action", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({ action, password }),
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    throw new Error(data.error || "No autorizado")
  }
  return data.token as string
}

export default function CitizenPage() {
  const router = useRouter()
  const { data: session } = useSession()
  const roleName = String(session?.user?.role_name || "").trim().toLowerCase()
  const roleId = Number(session?.user?.role_id)
  const isAdmin = roleId === 1 || roleName === "administrador" || roleName === "admin" || roleName.includes("admin")
  const [modalMode, setModalMode] = useState<'create' | 'edit' | 'view' | null>(null)
  const [selectedCitizen, setSelectedCitizen] = useState<Citizen | null>(null)
  const [citizens, setCitizens] = useState<Citizen[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [filters, setFilters] = useState<CitizenFiltersState>(initialFilters)
  const [currentPage, setCurrentPage] = useState(1)

  const [communities, setCommunities] = useState<CommunityOption[]>([])
  const [tags, setTags] = useState<Array<{ tag_id: number; tag_name: string }>>([])
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false)
  const [confirmDeleteAllOpen, setConfirmDeleteAllOpen] = useState(false)
  const [confirmBackupOpen, setConfirmBackupOpen] = useState(false)
  const [confirmBulkUploadOpen, setConfirmBulkUploadOpen] = useState(false)
  const [deleteAllConfirmText, setDeleteAllConfirmText] = useState("")
  const [backupPassword, setBackupPassword] = useState("")
  const [bulkUploadPassword, setBulkUploadPassword] = useState("")
  const actionTokenRef = useRef("")
  const [citizenToDelete, setCitizenToDelete] = useState<Citizen | null>(null)
  const [successModal, setSuccessModal] = useState<{ open: boolean; message: string }>({ open: false, message: "" })
  const [warningModal, setWarningModal] = useState<{ open: boolean; message: string }>({ open: false, message: "" })
  const [uploadProgress, setUploadProgress] = useState<number | null>(null)
  const [totalRows, setTotalRows] = useState(0)
  const [uploadLabel, setUploadLabel] = useState('')
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  const fetchCitizens = useCallback(async () => {
    try {
      setIsLoading(true)
      const response = await fetch('/api/citizen')
      const data: Array<Record<string, unknown>> = await response.json()
      setCitizens(data.map(normalizeCitizen))
    } catch (error) {
      console.error('Error cargando ciudadanos:', error)
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchCitizens()
  }, [fetchCitizens])

  useEffect(() => {
    const fetchCommunities = async () => {
      try {
        const res = await fetch('/api/community')
        const list: CommunityOption[] = await res.json()
        setCommunities(list)
      } catch (e) {
        console.error('Error cargando comunidades:', e)
      }
    }
    fetchCommunities()

    const fetchTags = async () => {
      try {
        const res = await fetch('/api/tag')
        const list = await res.json()
        setTags(list)
      } catch (e) {
        console.error('Error cargando etiquetas:', e)
      }
    }
    fetchTags()
  }, [])

  const pollingStations = useMemo(() => {
    const stations = Array.from(new Set(citizens.map((c) => c.polling_station).filter(Boolean))) as string[]
    return stations.sort()
  }, [citizens])

  const sectors = useMemo(() => {
    const uniqueSectors = Array.from(new Set(citizens.map((c) => c.sector).filter(Boolean))) as string[]
    return uniqueSectors.sort()
  }, [citizens])

  const filteredCitizens = useMemo(() => {
    const search = filters.search.toLowerCase().trim()

    const result = citizens.filter((citizen) => {
      const matchesSearch = !search || [citizen.first_name, citizen.last_name, citizen.dni]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(search))

      const matchesSex = !filters.sex || citizen.sex?.toLowerCase() === filters.sex.toLowerCase()
      const matchesCommunity = !filters.communityId || String(citizen.id_community ?? '') === filters.communityId
      const matchesPolling = !filters.pollingStation || citizen.polling_station === filters.pollingStation
      const matchesSector = !filters.sector || citizen.sector === filters.sector
      const matchesPromoter = !filters.promoterName || String(citizen.promoter_name || "").toLowerCase().includes(filters.promoterName.toLowerCase())
      const matchesVip = !filters.vip || String(Boolean(citizen.vip)) === filters.vip

      const dob = parseDateOnly(citizen.birthdate)
      const birthMonth = dob ? String(dob.getUTCMonth() + 1) : null
      const matchesMonth = !filters.birthMonth || birthMonth === filters.birthMonth

      const age = calculateAge(citizen.birthdate)
      const matchesMinAge = filters.ageRange.min === undefined || (age !== null && age >= filters.ageRange.min)
      const matchesMaxAge = filters.ageRange.max === undefined || (age !== null && age <= filters.ageRange.max)

      const matchesTags = !filters.tagIds || filters.tagIds.length === 0 || 
        filters.tagIds.every(tagId => citizen.tags?.some(t => t.tag_id === tagId))

      return matchesSearch && matchesSex && matchesCommunity && matchesPolling && matchesSector && matchesPromoter && matchesVip && matchesMonth && matchesMinAge && matchesMaxAge && matchesTags
    })

    return result.sort((a, b) => {
      if (filters.birthMonth) {
        const dayA = a.birthdate ? parseDateOnly(a.birthdate)?.getUTCDate() ?? Number.POSITIVE_INFINITY : Number.POSITIVE_INFINITY
        const dayB = b.birthdate ? parseDateOnly(b.birthdate)?.getUTCDate() ?? Number.POSITIVE_INFINITY : Number.POSITIVE_INFINITY
        if (dayA !== dayB) return dayA - dayB
      }

      const la = (a.last_name || '').localeCompare(b.last_name || '')
      if (la !== 0) return la
      return (a.first_name || '').localeCompare(b.first_name || '')
    })
  }, [citizens, filters])

  const pageSize = 50
  const shouldPaginate = filteredCitizens.length > pageSize && !filters.birthMonth
  const totalPages = shouldPaginate ? Math.ceil(filteredCitizens.length / pageSize) : 1

  useEffect(() => {
    setCurrentPage(1)
  }, [filters])

  useEffect(() => {
    if (!shouldPaginate && currentPage !== 1) {
      setCurrentPage(1)
    }
  }, [shouldPaginate, currentPage])

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages)
    }
  }, [currentPage, totalPages])

  const paginatedCitizens = useMemo(() => {
    if (!shouldPaginate) return filteredCitizens
    const start = (currentPage - 1) * pageSize
    return filteredCitizens.slice(start, start + pageSize)
  }, [filteredCitizens, shouldPaginate, currentPage])

  const handleSaveCitizen = async (formData: Citizen) => {
    try {
      const isEditing = modalMode === 'edit'
      const targetId = isEditing ? (selectedCitizen?.citizen_id ?? formData.citizen_id) : undefined
      if (isEditing && !targetId) {
        console.error('No se pudo determinar el ID del ciudadano a editar')
        return
      }

      const url = isEditing ? `/api/citizen/${targetId}` : '/api/citizen'
      const method = isEditing ? 'PATCH' : 'POST'

      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
        credentials: 'include'
      })

      if (response.ok) {
        await fetchCitizens()
        handleClose()
        setSuccessModal({ open: true, message: isEditing ? 'Ciudadano actualizado correctamente' : 'Ciudadano registrado correctamente' })
      } else {
        console.error('Error en la respuesta del servidor')
      }
    } catch (error) {
      console.error('Error de red:', error)
    }
  }

  const handleDeleteClick = (citizen: Citizen) => {
    setCitizenToDelete(citizen)
    setConfirmDeleteOpen(true)
  }

  const handleConfirmDelete = async () => {
    if (!citizenToDelete?.citizen_id) {
      console.error('No se pudo determinar el ID del ciudadano a eliminar')
      return
    }
    try {
      const response = await fetch(`/api/citizen/${citizenToDelete.citizen_id}`, { method: 'DELETE', credentials: 'include' })
      if (response.ok) {
        await fetchCitizens()
        setSuccessModal({ open: true, message: 'Ciudadano eliminado correctamente' })
      } else {
        setWarningModal({ open: true, message: 'No se puede eliminar porque el ciudadano está asociado a otros datos.' })
      }
    } catch (error) {
      setWarningModal({ open: true, message: 'No se puede eliminar porque el ciudadano está asociado a otros datos.' })
    } finally {
      setConfirmDeleteOpen(false)
      setCitizenToDelete(null)
    }
  }

  const handleDeleteAllClick = () => {
    if (!isAdmin) {
      setWarningModal({ open: true, message: 'No tienes permiso para eliminar masivamente.' })
      return
    }
    setConfirmDeleteAllOpen(true)
  }

  const handleConfirmDeleteAll = async () => {
    if (!isAdmin) {
      setWarningModal({ open: true, message: 'No tienes permiso para eliminar masivamente.' })
      setConfirmDeleteAllOpen(false)
      return
    }
    try {
      const token = await requestActionToken("deleteAll", deleteAllConfirmText)
      const response = await fetch('/api/citizen/bulk', {
        method: 'DELETE',
        credentials: 'include',
        headers: { Authorization: `Bearer ${token}` },
      })
      if (response.ok) {
        const data = await response.json().catch(() => ({ deleted: 0 }))
        await fetchCitizens()
        setSuccessModal({ open: true, message: `Se eliminaron ${data.deleted ?? 0} ciudadanos.` })
      } else {
        const data = await response.json().catch(() => ({ error: 'Error al eliminar ciudadanos' }))
        setWarningModal({ open: true, message: data?.error || 'Error al eliminar ciudadanos' })
      }
    } catch (error) {
      setWarningModal({ open: true, message: 'Error al eliminar ciudadanos' })
    } finally {
      setConfirmDeleteAllOpen(false)
      setDeleteAllConfirmText("")
    }
  }

  const handleCancelDeleteAll = () => {
    setConfirmDeleteAllOpen(false)
    setDeleteAllConfirmText("")
  }

  const handleCancelDelete = () => {
    setConfirmDeleteOpen(false)
    setCitizenToDelete(null)
  }

  const closeSuccessModal = () => setSuccessModal({ open: false, message: '' })
  const closeWarningModal = () => setWarningModal({ open: false, message: '' })

  const handleBulkUploadClick = () => {
    setBulkUploadPassword("")
    setConfirmBulkUploadOpen(true)
  }

  const handleConfirmBulkUpload = async () => {
    if (!bulkUploadPassword.trim()) return
    try {
      const token = await requestActionToken("bulkUpload", bulkUploadPassword)
      actionTokenRef.current = token
      setConfirmBulkUploadOpen(false)
      setBulkUploadPassword("")
      fileInputRef.current?.click()
    } catch (err) {
      setWarningModal({ open: true, message: (err as Error).message || "No autorizado" })
    }
  }

  const handleCancelBulkUpload = () => {
    setConfirmBulkUploadOpen(false)
    setBulkUploadPassword("")
    actionTokenRef.current = ""
  }

  const handleBulkUploadChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    const token = actionTokenRef.current
    if (!token) {
      setWarningModal({ open: true, message: 'Autorización requerida para la carga masiva.' })
      if (fileInputRef.current) fileInputRef.current.value = ''
      return
    }

    // Fase 0: Contar filas del Excel en el cliente
    let total = 0
    try {
      const buffer = await file.arrayBuffer()
      const workbook = XLSX.read(buffer, { type: 'array' })
      const sheet = workbook.Sheets['Ciudadanos'] || workbook.Sheets[workbook.SheetNames[0]]
      if (sheet) {
        total = XLSX.utils.sheet_to_json(sheet).length
      }
    } catch {
      // Si falla el conteo, se muestra etiqueta genérica
    }

    setTotalRows(total)
    setUploadProgress(0)
    setUploadLabel('Subiendo archivo...')

    const formData = new FormData()
    formData.append('file', file)

    const xhr = new XMLHttpRequest()
    xhr.open('POST', '/api/citizen/bulk')
    xhr.withCredentials = true
    xhr.setRequestHeader('Authorization', `Bearer ${token}`)

    // Fase 1: Progreso real de subida
    xhr.upload.addEventListener('progress', (e) => {
      if (e.lengthComputable) {
        setUploadProgress(Math.round((e.loaded / e.total) * 100))
      }
    })

    // Transición a Fase 2: archivo subido, empieza procesamiento
    let processTimer: ReturnType<typeof setInterval> | null = null
    xhr.upload.addEventListener('loadend', () => {
      setUploadProgress(0)
      setUploadLabel(total > 0 ? `Procesando ${total} registros...` : 'Procesando registros...')

      const estimatedMs = Math.max(3000, total * 20)
      const steps = 45
      const stepMs = Math.max(100, Math.floor(estimatedMs / steps))
      let processProgress = 0
      processTimer = setInterval(() => {
        processProgress += 2
        if (processProgress <= 90) {
          setUploadProgress(processProgress)
        }
      }, stepMs)
    })

    xhr.addEventListener('loadend', () => {
      if (processTimer) clearInterval(processTimer)
    })

    xhr.addEventListener('load', async () => {
      try {
        setUploadProgress(100)
        const data = JSON.parse(xhr.responseText)
        if (xhr.status >= 200 && xhr.status < 300 && data.summary) {
          await fetchCitizens()
          setSuccessModal({
            open: true,
            message: `Carga completada: ${data.summary.inserted} nuevo(s), ${data.summary.updated} actualizado(s), ${data.summary.skipped} omitido(s).`
          })
        } else {
          setWarningModal({ open: true, message: data?.error || 'Error al procesar la carga masiva' })
        }
      } catch {
        setWarningModal({ open: true, message: 'Error al procesar la respuesta' })
      } finally {
        setUploadProgress(null)
        setTotalRows(0)
        setUploadLabel('')
        actionTokenRef.current = ""
        if (fileInputRef.current) fileInputRef.current.value = ''
      }
    })

    xhr.addEventListener('error', () => {
      if (processTimer) clearInterval(processTimer)
      setWarningModal({ open: true, message: 'Error al subir el archivo' })
      setUploadProgress(null)
      setTotalRows(0)
      setUploadLabel('')
      actionTokenRef.current = ""
      if (fileInputRef.current) fileInputRef.current.value = ''
    })

    xhr.send(formData)
  }

  const handleCreate = () => {
    setSelectedCitizen(null)
    setModalMode('create')
  }

  const handleView = (citizen: Citizen) => {
    setSelectedCitizen(citizen)
    setModalMode('view')
  }

  const handleEdit = (citizen: Citizen) => {
    setSelectedCitizen(citizen)
    setModalMode('edit')
  }

  const handleOpenProfile = (citizen: Citizen) => {
    if (!citizen.citizen_id) return
    router.push(`/dashboard/citizen/${citizen.citizen_id}`)
  }

  const handleClose = () => {
    setModalMode(null)
    setSelectedCitizen(null)
  }

  const handleExportPDF = () => {
    const formattedData = filteredCitizens.map((c) => ({
      dni: String(c.dni),
      name: `${c.first_name} ${c.last_name}`,
      sex: c.sex || '',
      birthdate: formatDateOnly(c.birthdate),
      age: calculateAge(c.birthdate) ?? '',
      phone: c.phone_number || '',
      community: c.community?.name || '',
      polling_station: c.polling_station || ''
    }))

    generatePDF({
      title: 'Reporte de Ciudadanos',
      columns: [
        { header: 'Cédula', dataKey: 'dni' },
        { header: 'Nombre', dataKey: 'name' },
        { header: 'Sexo', dataKey: 'sex' },
        { header: 'Nacimiento', dataKey: 'birthdate' },
        { header: 'Edad', dataKey: 'age' },
        { header: 'Teléfono', dataKey: 'phone' },
        { header: 'Comunidad', dataKey: 'community' },
        { header: 'Centro Electoral', dataKey: 'polling_station' }
      ],
      data: formattedData,
      fileName: `ciudadanos-${new Date().toISOString().split('T')[0]}.pdf`,
      orientation: 'landscape'
    })
  }

  const handleBackup = async (password: string) => {
    const citizen_ids = filteredCitizens.map(c => c.citizen_id).filter(Boolean) as number[]
    try {
      const token = await requestActionToken("backup", password)
      const res = await fetch('/api/citizen/backup', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        credentials: 'include',
        body: JSON.stringify({ citizen_ids })
      })
      if (!res.ok) {
        const errData = await res.json().catch(() => ({ error: 'Error al generar respaldo' }))
        throw new Error(errData.error || 'Error al generar respaldo')
      }
      const buffer = await res.arrayBuffer()
      const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `respaldo-ciudadanos-${new Date().toISOString().split('T')[0]}.xlsx`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
      setConfirmBackupOpen(false)
      setBackupPassword("")
    } catch (err) {
      setWarningModal({ open: true, message: (err as Error).message || 'Error al generar la copia de seguridad' })
    }
  }

  const handleBackupClick = () => {
    setBackupPassword("")
    setConfirmBackupOpen(true)
  }

  const handleCancelBackup = () => {
    setConfirmBackupOpen(false)
    setBackupPassword("")
  }

  const handleResetFilters = () => setFilters(initialFilters)
  return (
    <div className="space-y-6">
      <Card className="border-0 bg-gradient-to-r from-blue-50 via-white to-blue-50 shadow-md dark:from-slate-900 dark:via-slate-900 dark:to-slate-900">
        <CardHeader className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <CardTitle className="text-2xl">Gestión de Ciudadanos</CardTitle>
            <p className="text-sm text-slate-600 dark:text-slate-300">Administra y filtra registros con controles avanzados.</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge className="bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-100">{`${filteredCitizens.length} visibles`}</Badge>
            <Badge className="bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200">{`${citizens.length} totales`}</Badge>
          </div>
        </CardHeader>
        <CardContent className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <Button onClick={handleExportPDF} className="bg-emerald-600 hover:bg-emerald-700">
              <FileDown size={18} /> Exportar PDF
            </Button>
<Button onClick={handleBackupClick} className="bg-emerald-600 hover:bg-emerald-700">
  <Download size={18} /> Respaldo
</Button>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button onClick={handleBulkUploadClick} className="bg-amber-500 hover:bg-amber-600">
              <Upload size={18} /> Carga masiva
            </Button>
            {uploadProgress !== null && (
              <div className="flex items-center gap-2">
                <div className="h-2 w-28 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                  <div
                    className="h-full rounded-full bg-amber-500 transition-all duration-300"
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
                <span className="whitespace-nowrap text-xs tabular-nums text-slate-500 dark:text-slate-400">
                  {uploadLabel || `${uploadProgress}%`}
                </span>
              </div>
            )}
            <Button onClick={handleCreate}>
              <Plus size={18} /> Nuevo registro
            </Button>
            {isAdmin && (
              <Button onClick={handleDeleteAllClick} className="bg-red-600 hover:bg-red-700">
                Borrar todos
              </Button>
            )}
            <input ref={fileInputRef} type="file" accept=".xlsx,.xls" className="hidden" onChange={handleBulkUploadChange} />
          </div>
        </CardContent>
      </Card>

      <CitizenFilters
        filters={filters}
        onChange={setFilters}
        onReset={handleResetFilters}
        communities={communities}
        pollingStations={pollingStations}
        sectors={sectors}
        tags={tags}
      />

      <CitizenTable
        data={paginatedCitizens}
        totalCount={filteredCitizens.length}
        isLoading={isLoading}
        onOpenProfile={handleOpenProfile}
        onView={handleView}
        onEdit={handleEdit}
        onDelete={handleDeleteClick}
      />

      {shouldPaginate && (
        <div className="flex flex-col gap-2 rounded-xl border border-slate-100 bg-white p-4 text-sm shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:flex-row sm:items-center sm:justify-between">
          <span className="text-slate-500 dark:text-slate-300">
            Mostrando {(currentPage - 1) * pageSize + 1} - {Math.min(currentPage * pageSize, filteredCitizens.length)} de {filteredCitizens.length}
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
              className="bg-slate-800 text-slate-800 hover:bg-slate-200 dark:bg-slate-100 dark:text-white dark:hover:bg-slate-700"
              disabled={currentPage === 1}
            >
              Anterior
            </Button>
            <Badge className="bg-blue-50 text-blue-700 dark:bg-blue-900/40 dark:text-blue-100">
              Página {currentPage} de {totalPages}
            </Badge>
            <Button
              type="button"
              onClick={() => setCurrentPage((prev) => Math.min(totalPages, prev + 1))}
              className="bg-slate-800 text-slate-800 hover:bg-slate-200 dark:bg-slate-100 dark:text-white dark:hover:bg-slate-700"
              disabled={currentPage === totalPages}
            >
              Siguiente
            </Button>
          </div>
        </div>
      )}

      <DataModal
        isOpen={modalMode !== null}
        onClose={handleClose}
        title={modalMode === 'view' ? 'Detalles del Ciudadano' : modalMode === 'edit' ? 'Editar Registro' : 'Registrar Nuevo Ciudadano'}
      >
        {modalMode === 'view' ? (
          <CitizenDetails data={selectedCitizen} />
        ) : (
          <CitizenForm initialData={selectedCitizen} onSubmit={handleSaveCitizen} />
        )}
      </DataModal>

      {confirmDeleteOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            <h3 className="mb-2 text-xl font-bold text-slate-800 dark:text-white">Confirmar eliminación</h3>
            <p className="mb-4 text-sm text-slate-600 dark:text-slate-300">
              ¿Seguro que deseas eliminar a {citizenToDelete?.first_name} {citizenToDelete?.last_name}? Esta acción no se puede deshacer.
            </p>
            <div className="flex justify-end gap-3">
              <Button onClick={handleCancelDelete} className="bg-slate-100 text-slate-800 hover:bg-slate-200 dark:bg-slate-800 dark:text-white dark:hover:bg-slate-700">
                Cancelar
              </Button>
              <Button onClick={handleConfirmDelete} className="bg-red-600 hover:bg-red-700">
                Eliminar
              </Button>
            </div>
          </div>
        </div>
      )}

      {confirmDeleteAllOpen && isAdmin && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            <h3 className="mb-2 text-xl font-bold text-slate-800 dark:text-white">Confirmar eliminación masiva</h3>
            <p className="mb-4 text-sm text-slate-600 dark:text-slate-300">
              Esta acción eliminará <strong>todos</strong> los ciudadanos registrados y no se puede deshacer.
            </p>
            <input
              type="password"
              autoComplete="off"
              value={deleteAllConfirmText}
              onChange={(e) => setDeleteAllConfirmText(e.target.value)}
              placeholder="Clave de borrado masivo"
              className="w-full mb-4 p-2 border border-slate-400 rounded-md text-sm dark:bg-slate-800 dark:border-slate-700 dark:text-white focus:outline-none focus:ring-2 focus:ring-red-400"
            />
            <div className="flex justify-end gap-3">
              <Button onClick={handleCancelDeleteAll} className="bg-slate-100 text-slate-800 hover:bg-slate-200 dark:bg-slate-800 dark:text-white dark:hover:bg-slate-700">
                Cancelar
              </Button>
              <Button
                onClick={handleConfirmDeleteAll}
                disabled={!deleteAllConfirmText.trim()}
                className="bg-red-600 hover:bg-red-700 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                Eliminar todos
              </Button>
            </div>
          </div>
        </div>
      )}

      {confirmBackupOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            <h3 className="mb-2 text-xl font-bold text-slate-800 dark:text-white">Confirmar respaldo</h3>
            <p className="mb-4 text-sm text-slate-600 dark:text-slate-300">
              Se generará un archivo Excel con los ciudadanos visibles según los filtros actuales.
            </p>
            <input
              type="password"
              autoComplete="off"
              value={backupPassword}
              onChange={(e) => setBackupPassword(e.target.value)}
              placeholder="Clave de respaldo"
              className="w-full mb-4 p-2 border border-slate-400 rounded-md text-sm dark:bg-slate-800 dark:border-slate-700 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-400"
            />
            <div className="flex justify-end gap-3">
              <Button onClick={handleCancelBackup} className="bg-slate-100 text-slate-800 hover:bg-slate-200 dark:bg-slate-800 dark:text-white dark:hover:bg-slate-700">
                Cancelar
              </Button>
              <Button
                onClick={() => handleBackup(backupPassword)}
                disabled={!backupPassword.trim()}
                className="bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                Generar respaldo
              </Button>
            </div>
          </div>
        </div>
      )}

      {confirmBulkUploadOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            <h3 className="mb-2 text-xl font-bold text-slate-800 dark:text-white">Confirmar carga masiva</h3>
            <p className="mb-4 text-sm text-slate-600 dark:text-slate-300">
              Ingresa la clave de autorización para importar ciudadanos desde un archivo Excel.
            </p>
            <input
              type="password"
              autoComplete="off"
              value={bulkUploadPassword}
              onChange={(e) => setBulkUploadPassword(e.target.value)}
              placeholder="Clave de carga masiva"
              className="w-full mb-4 p-2 border border-slate-400 rounded-md text-sm dark:bg-slate-800 dark:border-slate-700 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-400"
            />
            <div className="flex justify-end gap-3">
              <Button onClick={handleCancelBulkUpload} className="bg-slate-100 text-slate-800 hover:bg-slate-200 dark:bg-slate-800 dark:text-white dark:hover:bg-slate-700">
                Cancelar
              </Button>
              <Button
                onClick={handleConfirmBulkUpload}
                disabled={!bulkUploadPassword.trim()}
                className="bg-amber-500 hover:bg-amber-600 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                Seleccionar archivo
              </Button>
            </div>
          </div>
        </div>
      )}

      {successModal.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
          <div className="w-full max-w-sm rounded-xl border border-slate-200 bg-white p-6 text-center shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            <h3 className="mb-2 text-xl font-bold text-slate-800 dark:text-white">Operación exitosa</h3>
            <p className="mb-4 text-sm text-slate-600 dark:text-slate-300">{successModal.message}</p>
            <Button onClick={closeSuccessModal}>Aceptar</Button>
          </div>
        </div>
      )}

      <WarningModal isOpen={warningModal.open} message={warningModal.message} onClose={closeWarningModal} />
    </div>
  )
}
