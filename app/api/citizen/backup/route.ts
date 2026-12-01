import { prisma } from "@/app/lib/db"
import { requireActionToken } from "@/app/lib/sensitiveActionAuth"
import { NextResponse } from "next/server"
import { normalizeSector } from "@/app/lib/analytics/normalizeSector"
import * as XLSX from "xlsx"

export const runtime = "nodejs"

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}))
    const auth = await requireActionToken(request, "backup")
    if ("error" in auth) return NextResponse.json({ error: auth.error }, { status: auth.status })

    const { citizen_ids } = body

    const citizens = await prisma.citizen.findMany({
      where: citizen_ids && Array.isArray(citizen_ids) ? { citizen_id: { in: citizen_ids } } : undefined,
      include: {
        community: true,
        pets: true,
        citizen_service_participation: {
          include: {
            event: true,
            service: true
          }
        },
        citizen_tags: {
          include: {
            tag: true
          }
        }
      }
    })

    // 1. Sheet: Ciudadanos
    const citizensData = await Promise.all(citizens.map(async c => ({
      cedula: c.dni,
      first_name: c.first_name,
      last_name: c.last_name,
      sex: c.sex,
      birthdate: c.birthdate ? c.birthdate.toISOString().split("T")[0] : "",
      phone_number: c.phone_number || "",
      email: c.email || "",
      occupation: c.occupation || "",
      address: c.address || "",
      municipality: c.municipality,
      sector: ((await normalizeSector(c.sector)) ?? c.sector) || "",
      polling_station: c.polling_station || "",
      id_community: c.id_community || "",
      community_name: c.community?.full_name || "",
      community_number: c.community?.community_number || "",
      short_name: c.community?.short_name || "",
      promoter_name: c.promoter_name || "Sin promotor asignado",
      vip: c.vip ? "Si" : "No"
    })))

    // 2. Sheet: Servicios
    const servicesData: any[] = []
    // 3. Sheet: Mascotas
    const petsData: any[] = []
    // 4. Sheet: Etiquetas
    const tagsData: any[] = []

    citizens.forEach(c => {
      // Participations
      c.citizen_service_participation.forEach(p => {
        servicesData.push({
          cedula: c.dni,
          service_name: p.service.service_name,
          event_name: p.event.event_name,
          participation_date: p.participation_date ? p.participation_date.toISOString().split("T")[0] : "",
          notes: p.notes || ""
        })
      })

      // Pets
      c.pets.forEach(pet => {
        petsData.push({
          cedula: c.dni,
          pet_name: pet.name,
          species: pet.species,
          breed: pet.breed || "",
          birthdate: pet.birthdate ? pet.birthdate.toISOString().split("T")[0] : "",
          sex: pet.sex || "",
          vaccination_status: pet.vaccination_status || "",
          status: pet.status || "",
          description: pet.description || "",
          is_missing: pet.is_missing ? "Si" : "No"
        })
      })

      // Tags
      c.citizen_tags.forEach(ct => {
        tagsData.push({
          cedula: c.dni,
          tag_name: ct.tag.tag_name
        })
      })
    })

    const workbook = XLSX.utils.book_new()

    const wsCitizens = XLSX.utils.json_to_sheet(citizensData)
    XLSX.utils.book_append_sheet(workbook, wsCitizens, "Ciudadanos")

    const wsServices = XLSX.utils.json_to_sheet(servicesData)
    XLSX.utils.book_append_sheet(workbook, wsServices, "Servicios")

    const wsPets = XLSX.utils.json_to_sheet(petsData)
    XLSX.utils.book_append_sheet(workbook, wsPets, "Mascotas")

    const wsTags = XLSX.utils.json_to_sheet(tagsData)
    XLSX.utils.book_append_sheet(workbook, wsTags, "Etiquetas")

    const buffer = XLSX.write(workbook, { type: "buffer", bookType: "xlsx" })

    return new Response(buffer, {
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename=backup-ciudadanos-${new Date().toISOString().split("T")[0]}.xlsx`
      }
    })
  } catch (error) {
    console.error("Error creating backup:", error)
    return NextResponse.json({ error: "Error al generar copia de seguridad" }, { status: 500 })
  }
}
