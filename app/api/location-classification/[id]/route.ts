import { prisma } from "@/app/lib/db"
import { LocationClassificationPatchSchema } from "@/app/lib/schemas/validations"
import { NextResponse } from "next/server"

export const runtime = "nodejs"

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body = await request.json()
    const validated = LocationClassificationPatchSchema.parse(body)
    const updated = await prisma.location_classification.update({
      where: { classification_id: Number(id) },
      data: validated
    })
    return NextResponse.json(updated)
  } catch (error: any) {
    if (error?.code === "P2002") return NextResponse.json({ error: "Ya existe una clasificación con ese nombre" }, { status: 409 })
    console.error("Error updating classification:", error)
    return NextResponse.json({ error: "Error al actualizar clasificación" }, { status: 500 })
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    await prisma.location_classification.delete({
      where: { classification_id: Number(id) }
    })
    return new NextResponse(null, { status: 204 })
  } catch (error: any) {
    if (error?.code === "P2025") return NextResponse.json({ error: "Clasificación no encontrada" }, { status: 404 })
    if (error?.code === "P2003") return NextResponse.json({ error: "No se puede eliminar: hay ubicaciones con esta clasificación" }, { status: 400 })
    console.error("Error deleting classification:", error)
    return NextResponse.json({ error: "Error al eliminar clasificación" }, { status: 500 })
  }
}
