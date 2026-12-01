import { NextResponse } from "next/server"
import { prisma } from "@/app/lib/db"
import * as XLSX from "xlsx"

export const runtime = "nodejs"

type Row = Record<string, unknown>

const normalizeKey = (key: string) =>
  key
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")

const getValue = (row: Row, keys: string[]) => {
  const normalized = Object.fromEntries(
    Object.entries(row).map(([k, v]) => [normalizeKey(k), v])
  )
  for (const key of keys) {
    const value = normalized[normalizeKey(key)]
    if (value !== undefined && value !== null && value !== "") return value
  }
  return undefined
}

async function getOrCreateDefaultSector() {
  let sector = await prisma.sector.findFirst()
  if (!sector) {
    sector = await prisma.sector.create({ data: { name: "Importado" } })
  }
  return sector.sector_id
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
      const community_number = String(getValue(r, ["community_number", "numero"]) ?? "").trim()
      const short_name = String(getValue(r, ["short_name", "nombre_corto", "nombre corto", "nombre corto de la comunidad"]) ?? "").trim()
      const full_name = String(getValue(r, ["full_name", "nombre_completo", "nombre completo", "nombre largo de la comunidad"]) ?? "").trim() || undefined
      const locationIdRaw = getValue(r, ["location_id", "ubicacion_id", "ubicacion id", "ubicacion", "ubicación_id", "ubicación id", "ubicacion_id"]) ?? ""
      const location_id = typeof locationIdRaw === "number" ? locationIdRaw : parseInt(String(locationIdRaw).trim(), 10)
      const safeLocationId = Number.isNaN(location_id) ? null : location_id

      if (!community_number || !short_name) {
        skipped++
        errors.push(`Fila omitida: faltan datos requeridos (community_number, short_name).`)
        continue
      }

      try {
        await prisma.community.create({ data: { community_number, short_name, full_name, location_id: safeLocationId, sector_id: await getOrCreateDefaultSector() } })
        inserted++
      } catch (e) {
        skipped++
        errors.push(`Error creando comunidad "${short_name}": ${(e as Error).message}`)
      }
    }

    return NextResponse.json({ ok: true, summary: { inserted, skipped, errorsCount: errors.length }, errors })
  } catch (error) {
    return NextResponse.json({ error: (error as Error).message }, { status: 500 })
  }
}
