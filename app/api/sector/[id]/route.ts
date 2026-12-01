import { prisma } from "@/app/lib/db"
import { SectorPatchSchema } from "@/app/lib/schemas/validations"
import { NextResponse } from "next/server"

export const runtime = "nodejs"

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body = await request.json()
    const validated = SectorPatchSchema.parse(body)
    const updated = await prisma.sector.update({
      where: { sector_id: Number(id) },
      data: validated
    })
    return NextResponse.json(updated)
  } catch (error: any) {
    if (error?.code === "P2002") return NextResponse.json({ error: "Ya existe un sector con ese nombre" }, { status: 409 })
    console.error("Error updating sector:", error)
    return NextResponse.json({ error: "Error al actualizar sector" }, { status: 500 })
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    await prisma.sector.delete({
      where: { sector_id: Number(id) }
    })
    return new NextResponse(null, { status: 204 })
  } catch (error: any) {
    if (error?.code === "P2025") return NextResponse.json({ error: "Sector no encontrado" }, { status: 404 })
    if (error?.code === "P2003") return NextResponse.json({ error: "No se puede eliminar: hay urbanizaciones en este sector" }, { status: 400 })
    console.error("Error deleting sector:", error)
    return NextResponse.json({ error: "Error al eliminar sector" }, { status: 500 })
  }
}
