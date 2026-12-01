import { prisma } from "@/app/lib/db"
import { CitizenEventSchema } from "@/app/lib/schemas/validations"
import { NextResponse } from "next/server"

export const runtime = "nodejs"

export async function GET() {
  try {
    const citizenEvents = await prisma.citizen_event.findMany({
      include: {
        event: true
      }
    })

    const response = citizenEvents.map((citizenEvent) => ({
      citizen_id: citizenEvent.citizen_id,
      event_id: citizenEvent.event_id,
      participation_date: citizenEvent.participation_date,
      event_name: citizenEvent.event.event_name,
      notes: citizenEvent.notes,
      created_at: citizenEvent.created_at
    }))

    return NextResponse.json(response)
  } catch (error) {
    if (error instanceof Error) {
      console.log("Error message:", error.message)
    }
    return NextResponse.json({ error: "Error fetching citizen events" }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const validated = CitizenEventSchema.parse(body)

    const citizenEvent = await prisma.citizen_event.create({
      data: validated
    })

    return NextResponse.json(citizenEvent, { status: 201 })

  } catch (error) {
    if (error instanceof Error) {
      console.log("Error message:", error.message)
    }
    return NextResponse.json({ error: "Error creating the citizen event." }, { status: 500 })
  }
}

export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const citizen_id = searchParams.get('citizen_id');
    const event_id = searchParams.get('event_id');

    if (!citizen_id || !event_id) {
      return NextResponse.json({ error: "Faltan IDs" }, { status: 400 });
    }

    await prisma.citizen_event.delete({
      where: {
        citizen_id_event_id: {
          citizen_id: parseInt(citizen_id),
          event_id: parseInt(event_id),
        },
      },
    });

    return NextResponse.json({ message: "Participación eliminada" });
  } catch (error) {
    if (error instanceof Error) {
      console.log("Error message:", error.message);
    }
    return NextResponse.json({ error: "No se pudo eliminar la participación" }, { status: 500 });
  }
}
