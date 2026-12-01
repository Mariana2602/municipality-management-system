import { prisma } from "@/app/lib/db"
import { NextResponse } from "next/server"

export const runtime = "nodejs"

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const promoterId = Number(id)
    if (Number.isNaN(promoterId)) {
      return NextResponse.json({ error: "ID inválido" }, { status: 400 })
    }
    const promoter = await prisma.promoter.findUnique({
      where: { promoter_id: promoterId },
      include: {
        citizen: true,
        events: { orderBy: { event_date: "desc" } },
        services: true,
        _count: { select: { events: true, services: true } }
      }
    })
    if (!promoter) {
      return NextResponse.json({ error: "Promotor no encontrado" }, { status: 404 })
    }
    return NextResponse.json(promoter)
  } catch (error) {
    console.error("Error fetching promoter:", error)
    return NextResponse.json({ error: "Error al obtener promotor" }, { status: 500 })
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const promoterId = Number(id)
    if (Number.isNaN(promoterId)) {
      return NextResponse.json({ error: "ID inválido" }, { status: 400 })
    }
    const body = await request.json()
    const { name } = body
    if (!name || typeof name !== "string" || !name.trim()) {
      return NextResponse.json({ error: "El nombre es obligatorio" }, { status: 400 })
    }
    const promoter = await prisma.promoter.update({
      where: { promoter_id: promoterId },
      data: { name: name.trim() }
    })
    return NextResponse.json(promoter)
  } catch (error: any) {
    if (error?.code === "P2002") {
      return NextResponse.json({ error: "Ya existe un promotor con ese nombre" }, { status: 409 })
    }
    console.error("Error updating promoter:", error)
    return NextResponse.json({ error: "Error al actualizar promotor" }, { status: 500 })
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const promoterId = Number(id)
    if (Number.isNaN(promoterId)) {
      return NextResponse.json({ error: "ID inválido" }, { status: 400 })
    }
    await prisma.promoter.delete({
      where: { promoter_id: promoterId }
    })
    return new NextResponse(null, { status: 204 })
  } catch (error: any) {
    if (error?.code === "P2025") {
      return NextResponse.json({ error: "Promotor no encontrado" }, { status: 404 })
    }
    console.error("Error deleting promoter:", error)
    return NextResponse.json({ error: "Error al eliminar promotor" }, { status: 500 })
  }
}
