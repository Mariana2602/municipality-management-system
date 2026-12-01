import { Prisma } from "@/app/generated/prisma/client"
import { prisma } from "@/app/lib/db"
import { EventPatchSchema } from "@/app/lib/schemas/validations"
import { NextResponse } from "next/server"

export const runtime = "nodejs"

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params

    const eliminatedEvent = await prisma.event.delete({
      where: { event_id: parseInt(id) }
    })

    return NextResponse.json({
      message: "Eliminado exitosamente",
      event: eliminatedEvent
    })

  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === "P2003") {
        return NextResponse.json({ error: "No se puede eliminar porque el evento está asociado a otros datos." }, { status: 400 })
      }
      if (error.code === "P2025") {
        return NextResponse.json({ error: "Evento no encontrado" }, { status: 404 })
      }
    }
    if (error instanceof Error) {
      console.log("Message error:", error.message)
    }
    return NextResponse.json({ error: "Error interno del servidor." }, { status: 500 })
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body = await request.json()
    const { service_ids, ...patchData } = body

    const validatedEvent = EventPatchSchema.parse(patchData)

    const updateData: Record<string, unknown> = { ...validatedEvent }

    if (validatedEvent.community_id !== undefined) {
      updateData.community = { connect: { community_id: validatedEvent.community_id } }
      delete updateData.community_id
    }

    if (validatedEvent.promoter_id !== undefined) {
      updateData.promoter = { connect: { promoter_id: validatedEvent.promoter_id } }
      delete updateData.promoter_id
    }

    const eventUpdate = await prisma.event.update({
      where: { event_id: parseInt(id) },
      data: {
        ...updateData,
        updated_at: new Date()
      } as any
    })

    return NextResponse.json({
      message: "Actualización exitosa",
      event: eventUpdate
    })

  } catch (error) {
    if (error instanceof Error) {
      console.log("Error message:", error.message)
    }
    return NextResponse.json({ error: 'Error interno del servidor' }, { status: 500 })
  }
}
