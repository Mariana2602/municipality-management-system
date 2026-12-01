import { prisma } from "@/app/lib/db"
import { EventServiceSchema } from "@/app/lib/schemas/validations"
import { NextResponse } from "next/server"

export const runtime = "nodejs"

export async function GET() {
  try {
    const eventServices = await prisma.event_service.findMany({
      include: {
        event: true,
        service: true
      }
    })

    const response = eventServices.map((eventService) => ({
      event_id: eventService.event_id,
      service_id: eventService.service_id,
      event: eventService.event.event_name,
      service: eventService.service.service_name,
      notes: eventService.notes,
      created_at: eventService.created_at
    }))

    return NextResponse.json(response)
  } catch (error) {
    if (error instanceof Error) {
      console.log("Error message:", error.message)
    }
    return NextResponse.json({ error: "Error fetching event services" }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const validated = EventServiceSchema.parse(body)

    const eventService = await prisma.event_service.create({
      data: validated
    })

    return NextResponse.json(eventService, { status: 201 })

  } catch (error) {
    if (error instanceof Error) {
      console.log("Error message:", error.message)
    }
    return NextResponse.json({ error: "Error creating the event service." }, { status: 500 })
  }
}

export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const event_id = searchParams.get('event_id');
    const service_id = searchParams.get('service_id');

    if (!event_id || !service_id) {
      return NextResponse.json({ error: "Faltan IDs" }, { status: 400 });
    }

    const deleted = await prisma.event_service.delete({
      where: {
        event_id_service_id: {
          event_id: parseInt(event_id),
          service_id: parseInt(service_id)
        }
      }
    })
    return NextResponse.json(deleted)
  } catch (error) {
    if (error instanceof Error) {
      console.log("Error message:", error.message);
    }
    return NextResponse.json({ error: "Error deleting the event service." }, { status: 500 })
  }
}
