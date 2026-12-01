import { NextResponse } from "next/server"
import { prisma } from "@/app/lib/db"
import * as XLSX from "xlsx"

export const runtime = "nodejs"

type Row = {
  name?: string
  species?: string
  citizen_id?: number | string
  breed?: string
  birthdate?: string | Date
  sex?: string
  vaccination_status?: string
  qr_card?: string
  description?: string
  status?: string
  is_missing?: boolean | string | number
  // Spanish variants
  nombre?: string
  especie?: string
  propietario_id?: number | string
  raza?: string
  fecha_nacimiento?: string
  sexo?: string
  vacunacion?: string
  qr?: string
  estado?: string
  perdido?: boolean | string | number
}

function parseBool(v: unknown): boolean | undefined {
  if (typeof v === "boolean") return v
  if (typeof v === "number") return v !== 0
  if (typeof v === "string") {
    const t = v.trim().toLowerCase()
    if (["true", "si", "sí", "1", "x"].includes(t)) return true
    if (["false", "no", "0"].includes(t)) return false
  }
  return undefined
}

export async function POST(request: Request) {
  try {
    const form = await request.formData()
    const file = form.get("file") as File | null
    if (!file) return NextResponse.json({ error: "No se recibió archivo" }, { status: 400 })

    const buffer = Buffer.from(await file.arrayBuffer())
    const wb = XLSX.read(buffer, { type: "buffer" })
    const sheet = wb.Sheets[wb.SheetNames[0]]
    if (!sheet) return NextResponse.json({ error: "El archivo no contiene hojas" }, { status: 400 })

    const rows = XLSX.utils.sheet_to_json<Row>(sheet, { defval: "" })

    let inserted = 0
    let skipped = 0
    const errors: string[] = []

    for (const r of rows) {
      const name = (r.name ?? r.nombre ?? "").toString().trim()
      const species = (r.species ?? r.especie ?? "").toString().trim()
      const ownerRaw = r.citizen_id ?? r.propietario_id ?? ""
      const citizen_id = typeof ownerRaw === "number" ? ownerRaw : parseInt(ownerRaw.toString().trim(), 10)
      const breed = (r.breed ?? r.raza ?? "").toString().trim() || undefined
      const birthdateStr = (r.birthdate ?? r.fecha_nacimiento ?? "").toString().trim()
      const sex = (r.sex ?? r.sexo ?? "").toString().trim() || undefined
      const vaccination_status = (r.vaccination_status ?? r.vacunacion ?? "").toString().trim() || undefined
      const qr_card = (r.qr_card ?? r.qr ?? "").toString().trim() || undefined
      const description = (r.description ?? "").toString().trim() || undefined
      const status = (r.status ?? r.estado ?? "").toString().trim() || undefined
      const is_missing = parseBool(r.is_missing ?? r.perdido)

      if (!name || !species || !citizen_id || Number.isNaN(citizen_id)) {
        skipped++
        errors.push(`Fila omitida: faltan datos requeridos (name, species, citizen_id).`)
        continue
      }

      // Parse birthdate optional
      const birthdate = birthdateStr ? new Date(birthdateStr) : undefined
      if (birthdateStr && Number.isNaN(birthdate!.getTime())) {
        skipped++
        errors.push(`Fecha inválida para mascota "${name}": "${birthdateStr}"`)
        continue
      }

      try {
        await prisma.pet.create({
          data: {
            name,
            species,
            citizen_id,
            breed,
            birthdate,
            sex,
            vaccination_status,
            qr_card,
            description,
            status,
            is_missing,
          }
        })
        inserted++
      } catch (e) {
        skipped++
        errors.push(`Error creando mascota "${name}": ${(e as Error).message}`)
      }
    }

    return NextResponse.json({ ok: true, summary: { inserted, skipped, errorsCount: errors.length }, errors })
  } catch (error) {
    return NextResponse.json({ error: (error as Error).message }, { status: 500 })
  }
}
