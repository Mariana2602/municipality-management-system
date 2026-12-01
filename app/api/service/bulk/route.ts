import { NextResponse } from "next/server"
import { prisma } from "@/app/lib/db"
import * as XLSX from "xlsx"

export const runtime = "nodejs"

type Row = {
  service_name?: string
  description?: string
  campaign_id?: number | string
  Nombre?: string
  Descripción?: string
  ID_Campaña?: number | string
  id_campana?: number | string
  campaña_id?: number | string
}

export async function POST(request: Request) {
  try {
    const form = await request.formData()
    const file = form.get("file") as File | null

    if (!file) {
      return NextResponse.json({ error: "No se recibió archivo" }, { status: 400 })
    }

    const buffer = Buffer.from(await file.arrayBuffer())
    const workbook = XLSX.read(buffer, { type: "buffer" })

    // Tomar la primera hoja
    const firstSheetName = workbook.SheetNames[0]
    const firstSheet = workbook.Sheets[firstSheetName]
    if (!firstSheet) {
      return NextResponse.json({ error: "El archivo no contiene hojas" }, { status: 400 })
    }

    // Convertir a CSV (requisito) y también a JSON para procesarlo con mayor facilidad
    const csv = XLSX.utils.sheet_to_csv(firstSheet)
    const rows = XLSX.utils.sheet_to_json<Row>(firstSheet, { defval: "" })

    let inserted = 0
    let skipped = 0
    const errors: string[] = []

    for (const row of rows) {
      const name = (row.service_name ?? row.Nombre ?? "").toString().trim()
      const description = (row.description ?? row.Descripción ?? "").toString().trim()
      const campaignIdRaw = (row.campaign_id ?? row.ID_Campaña ?? row.id_campana ?? row.campaña_id ?? "")
      const campaignId = typeof campaignIdRaw === "number" ? campaignIdRaw : parseInt(campaignIdRaw.toString().trim(), 10)

      if (!name || !description || !campaignId || Number.isNaN(campaignId)) {
        skipped++
        errors.push(`Fila omitida: faltan datos requeridos (service_name/description/campaign_id). name="${name}" campaign_id="${campaignIdRaw}"`)
        continue
      }

      // Intentar reutilizar servicio si ya existe por nombre (insensible)
      let service = await prisma.service.findFirst({
        where: { service_name: { equals: name, mode: "insensitive" } },
        select: { service_id: true }
      })

      if (!service) {
        try {
          const created = await prisma.service.create({
            data: { service_name: name, description }
          })
          service = { service_id: created.service_id }
          inserted++
        } catch (e) {
          skipped++
          errors.push(`Error creando servicio "${name}": ${(e as Error).message}`)
          continue
        }
      }
    }

    return NextResponse.json({
      ok: true,
      csvLength: csv.length,
      summary: { inserted, skipped, errorsCount: errors.length },
      errors,
    })
  } catch (error) {
    return NextResponse.json({ error: (error as Error).message }, { status: 500 })
  }
}
