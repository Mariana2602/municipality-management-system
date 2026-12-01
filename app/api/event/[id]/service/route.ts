import { prisma } from "@/app/lib/db"
import { EventServiceSchema } from "@/app/lib/schemas/validations"
import { NextResponse } from "next/server"

export const runtime = "nodejs"

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const eventId = parseInt(id)
    if (Number.isNaN(eventId)) {
      return NextResponse.json({ error: "ID inválido" }, { status: 400 })
    }

    const eventServices = await prisma.event_service.findMany({
      where: { event_id: eventId },
      include: {
        service: true
      }
    })

    const response = eventServices.map(es => ({
      event_id: es.event_id,
      service_id: es.service_id,
      service_name: es.service.service_name,
      notes: es.notes,
      created_at: es.created_at,
      updated_at: es.updated_at
    }))

    return NextResponse.json(response)
  } catch (error) {
    if (error instanceof Error) {
      console.log("Error message:", error.message)
    }
    return NextResponse.json({ error: "Error fetching event services" }, { status: 500 })
  }
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const eventId = parseInt(id)
    if (Number.isNaN(eventId)) {
      return NextResponse.json({ error: "ID inválido" }, { status: 400 })
    }

    const body = await request.json()
    const validated = EventServiceSchema.parse({ ...body, event_id: eventId })

    const eventService = await prisma.event_service.create({
      data: validated
    })

    return NextResponse.json(eventService, { status: 201 })
  } catch (error) {
    if (error instanceof Error) {
      console.log("Error message:", error.message)
    }
    return NextResponse.json({ error: "Error creating event service" }, { status: 500 })
  }
}
