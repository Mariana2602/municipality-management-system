import { NextResponse } from "next/server"
import { prisma } from "@/app/lib/db"
import * as XLSX from "xlsx"

export const runtime = "nodejs"

type Row = {
  location_name?: string
  google_maps_link?: string
  address?: string
  Nombre?: string
  Direccion?: string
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
      const location_name = (r.location_name ?? r.Nombre ?? "").toString().trim()
      const google_maps_link = (r.google_maps_link ?? r["Link Google Maps"] ?? "").toString().trim()
      const address = (r.address ?? r.Direccion ?? "").toString().trim() || undefined

      if (!location_name || !google_maps_link) {
        skipped++
        errors.push(`Fila omitida: datos requeridos faltantes (location_name, google_maps_link).`)
        continue
      }

      try {
        await prisma.location.create({
          data: { location_name, google_maps_link, address }
        })
        inserted++
      } catch (e) {
        skipped++
        errors.push(`Error creando ubicación "${location_name}": ${(e as Error).message}`)
      }
    }

    return NextResponse.json({ ok: true, summary: { inserted, skipped, errorsCount: errors.length }, errors })
  } catch (error) {
    return NextResponse.json({ error: (error as Error).message }, { status: 500 })
  }
}
