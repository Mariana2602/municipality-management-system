import { prisma } from "@/app/lib/db"
import { NextResponse } from "next/server"

export const runtime = "nodejs"

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const tag_id = parseInt(id)

    if (isNaN(tag_id)) {
      return NextResponse.json({ error: "ID inválido" }, { status: 400 })
    }

    await prisma.citizen_tag.deleteMany({
      where: { tag_id }
    })

    await prisma.tag.delete({
      where: { tag_id }
    })

    return NextResponse.json({ message: "Etiqueta eliminada" })
  } catch (error: any) {
    if (error.code === "P2025") {
      return NextResponse.json({ error: "Etiqueta no encontrada" }, { status: 404 })
    }
    console.error("Error deleting tag:", error)
    return NextResponse.json({ error: "Error al eliminar etiqueta" }, { status: 500 })
  }
}
