import { Prisma } from "@/app/generated/prisma/client"
import { prisma } from "@/app/lib/db"
import { ServicePatchSchema } from "@/app/lib/schemas/validations"
import { NextResponse } from "next/server"

export const runtime = "nodejs"

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params

    const eliminatedService = await prisma.service.delete({
      where: { service_id: parseInt(id) }
    })

    return NextResponse.json({
      message: "Eliminado exitosamente",
      service: eliminatedService
    })

  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === "P2003") {
        return NextResponse.json({ error: "No se puede eliminar porque el servicio está asociado a otros datos." }, { status: 400 })
      }
      if (error.code === "P2025") {
        return NextResponse.json({ error: "Servicio no encontrado" }, { status: 404 })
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

    const validatedService = ServicePatchSchema.parse(body)

    const data: Record<string, unknown> = { ...validatedService }

    if (validatedService.promoter_id !== undefined) {
      if (validatedService.promoter_id === null) {
        data.promoter = { disconnect: true }
      } else {
        data.promoter = { connect: { promoter_id: validatedService.promoter_id } }
      }
      delete data.promoter_id
    }

    const serviceUpdate = await prisma.service.update({
      where: { service_id: parseInt(id) },
      data: {
        ...data,
        updated_at: new Date()
      } as any
    })

    return NextResponse.json({
      message: "Actualización exitosa",
      service: serviceUpdate
    })

  } catch (error) {
    if (error instanceof Error) {
      console.log("Error message:", error.message)
    }
    return NextResponse.json({ error: 'Error interno del servidor' }, { status: 500 })
  }
}
