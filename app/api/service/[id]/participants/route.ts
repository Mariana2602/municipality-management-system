import { prisma } from "@/app/lib/db"
import { NextResponse } from "next/server"

export const runtime = "nodejs"

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const serviceId = parseInt(id)
    if (Number.isNaN(serviceId)) {
      return NextResponse.json({ error: "ID inválido" }, { status: 400 })
    }

    const { searchParams } = new URL(request.url)
    const search = searchParams.get("search") ?? ""

    const participations = await prisma.citizen_service_participation.findMany({
      where: { service_id: serviceId },
      include: {
        citizen: true,
        event: true
      },
      orderBy: { participation_date: "desc" }
    })

    let response = participations.map(p => ({
      citizen_id: p.citizen_id,
      event_id: p.event_id,
      service_id: p.service_id,
      first_name: p.citizen.first_name,
      last_name: p.citizen.last_name,
      dni: p.citizen.dni,
      event_name: p.event.event_name,
      participation_date: p.participation_date?.toISOString() ?? null,
      notes: p.notes
    }))

    if (search) {
      const term = search.toLowerCase()
      response = response.filter(p =>
        p.first_name.toLowerCase().includes(term) ||
        p.last_name.toLowerCase().includes(term) ||
        p.dni.toLowerCase().includes(term) ||
        `${p.first_name} ${p.last_name}`.toLowerCase().includes(term)
      )
    }

    return NextResponse.json(response)
  } catch (error) {
    if (error instanceof Error) {
      console.log("Error message:", error.message)
    }
    return NextResponse.json({ error: "Error fetching participants" }, { status: 500 })
  }
}

export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const citizen_id = searchParams.get("citizen_id")
    const event_id = searchParams.get("event_id")
    const service_id = searchParams.get("service_id")

    if (!citizen_id || !event_id || !service_id) {
      return NextResponse.json({ error: "Faltan IDs" }, { status: 400 })
    }

    await prisma.citizen_service_participation.delete({
      where: {
        citizen_id_event_id_service_id: {
          citizen_id: parseInt(citizen_id),
          event_id: parseInt(event_id),
          service_id: parseInt(service_id)
        }
      }
    })

    return NextResponse.json({ message: "Participación eliminada" })
  } catch (error) {
    if (error instanceof Error) {
      console.log("Error message:", error.message)
    }
    return NextResponse.json({ error: "No se pudo eliminar la participación" }, { status: 500 })
  }
}
