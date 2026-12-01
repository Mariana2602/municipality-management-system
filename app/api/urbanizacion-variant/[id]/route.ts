import { prisma } from "@/app/lib/db"
import { NextResponse } from "next/server"

export const runtime = "nodejs"

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    await prisma.urbanizacion_variant.delete({ where: { variant_id: Number(id) } })
    return new NextResponse(null, { status: 204 })
  } catch (error: any) {
    if (error?.code === "P2025") return NextResponse.json({ error: "Variante no encontrada" }, { status: 404 })
    console.error("Error deleting variant:", error)
    return NextResponse.json({ error: "Error al eliminar variante" }, { status: 500 })
  }
}
