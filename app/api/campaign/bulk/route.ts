import { NextResponse } from "next/server"
import { prisma } from "@/app/lib/db"
import * as XLSX from "xlsx"

export const runtime = "nodejs"

type Row = {
  event_name?: string
  event_date?: string | number
  description?: string
  community_id?: number | string
  Nombre?: string
  Fecha?: string | number
  Descripción?: string
  Comunidad_ID?: number | string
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
      const event_name = (r.event_name ?? r.Nombre ?? "").toString().trim()
      const eventDateRaw = r.event_date ?? r.Fecha ?? ""
      const event_date = new Date(eventDateRaw)
      const description = (r.description ?? r.Descripción ?? "").toString().trim() || undefined
      const communityIdRaw = r.community_id ?? r.Comunidad_ID ?? ""
      const community_id = typeof communityIdRaw === "number" ? communityIdRaw : parseInt(communityIdRaw.toString().trim(), 10)

      if (!event_name || !community_id || Number.isNaN(community_id) || Number.isNaN(event_date.getTime())) {
        skipped++
        errors.push(`Fila omitida: faltan datos requeridos. nombre="${event_name}" community_id="${communityIdRaw}" fecha="${eventDateRaw}"`)
        continue
      }

      const existing = await prisma.event.findFirst({ where: { event_name, community_id } })
      if (existing) {
        skipped++
        errors.push(`Evento ya existe: "${event_name}" en comunidad ${community_id}`)
        continue
      }

      try {
        await prisma.event.create({ data: { event_name, event_date, description, community_id } })
        inserted++
      } catch (e) {
        skipped++
        errors.push(`Error creando evento "${event_name}": ${(e as Error).message}`)
      }
    }

    return NextResponse.json({ ok: true, summary: { inserted, skipped, errorsCount: errors.length }, errors })
  } catch (error) {
    return NextResponse.json({ error: (error as Error).message }, { status: 500 })
  }
}
