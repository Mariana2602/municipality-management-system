import { prisma } from "@/app/lib/db"
import { NextResponse } from "next/server"

export const runtime = "nodejs"

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body = await request.json()
    const { canonical_name } = body
    if (!canonical_name || typeof canonical_name !== "string" || !canonical_name.trim()) {
      return NextResponse.json({ error: "El nombre canónico es obligatorio" }, { status: 400 })
    }
    const updated = await prisma.urbanizacion_group.update({
      where: { group_id: Number(id) },
      data: { canonical_name: canonical_name.trim() }
    })
    return NextResponse.json(updated)
  } catch (error: any) {
    if (error?.code === "P2002") return NextResponse.json({ error: "Ya existe un grupo con ese nombre" }, { status: 409 })
    console.error("Error updating group:", error)
    return NextResponse.json({ error: "Error al actualizar grupo" }, { status: 500 })
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    await prisma.urbanizacion_group.delete({ where: { group_id: Number(id) } })
    return new NextResponse(null, { status: 204 })
  } catch (error: any) {
    if (error?.code === "P2025") return NextResponse.json({ error: "Grupo no encontrado" }, { status: 404 })
    console.error("Error deleting group:", error)
    return NextResponse.json({ error: "Error al eliminar grupo" }, { status: 500 })
  }
}
