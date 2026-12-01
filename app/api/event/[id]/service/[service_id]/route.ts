import { prisma } from "@/app/lib/db"
import { NextResponse } from "next/server"

export const runtime = "nodejs"

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string; service_id: string }> }
) {
  try {
    const { id, service_id } = await params
    const eventId = parseInt(id)
    const serviceId = parseInt(service_id)

    if (Number.isNaN(eventId) || Number.isNaN(serviceId)) {
      return NextResponse.json({ error: "ID inválido" }, { status: 400 })
    }

    const deleted = await prisma.event_service.delete({
      where: {
        event_id_service_id: { event_id: eventId, service_id: serviceId }
      }
    })

    return NextResponse.json({ message: "Servicio removido del evento", deleted })
  } catch (error) {
    if (error instanceof Error) {
      console.log("Error message:", error.message)
    }
    return NextResponse.json({ error: "Error eliminando servicio del evento" }, { status: 500 })
  }
}
