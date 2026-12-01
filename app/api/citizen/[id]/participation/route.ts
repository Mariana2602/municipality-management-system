import { prisma } from "@/app/lib/db"
import { CitizenServiceParticipationSchema } from "@/app/lib/schemas/validations"
import { NextResponse } from "next/server"

export const runtime = "nodejs"

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const citizenId = parseInt(id)
    if (Number.isNaN(citizenId)) {
      return NextResponse.json({ error: "ID inválido" }, { status: 400 })
    }

    const participations = await prisma.citizen_service_participation.findMany({
      where: { citizen_id: citizenId },
      include: {
        event: true,
        service: true
      },
      orderBy: { participation_date: "desc" }
    })

    const response = participations.map(p => ({
      citizen_id: p.citizen_id,
      event_id: p.event_id,
      service_id: p.service_id,
      event_name: p.event.event_name,
      service_name: p.service.service_name,
      participation_date: p.participation_date?.toISOString() ?? null,
      notes: p.notes,
      created_at: p.created_at
    }))

    return NextResponse.json(response)
  } catch (error) {
    if (error instanceof Error) {
      console.log("Error message:", error.message)
    }
    return NextResponse.json({ error: "Error fetching participations" }, { status: 500 })
  }
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const citizenId = parseInt(id)
    if (Number.isNaN(citizenId)) {
      return NextResponse.json({ error: "ID inválido" }, { status: 400 })
    }

    const body = await request.json()
    const validated = CitizenServiceParticipationSchema.parse({ ...body, citizen_id: citizenId })

    const participation = await prisma.citizen_service_participation.create({
      data: validated
    })

    return NextResponse.json(participation, { status: 201 })
  } catch (error) {
    if (error instanceof Error) {
      console.log("Error message:", error.message)
    }
    return NextResponse.json({ error: "Error creating participation" }, { status: 500 })
  }
}

export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const citizen_id = searchParams.get('citizen_id')
    const event_id = searchParams.get('event_id')
    const service_id = searchParams.get('service_id')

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
