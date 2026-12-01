import { prisma } from "@/app/lib/db"
import { NextResponse } from "next/server"

export const runtime = "nodejs"

export async function GET() {
  try {
    const groups = await prisma.urbanizacion_group.findMany({
      orderBy: { canonical_name: "asc" },
      include: { variants: { orderBy: { variant_name: "asc" } } }
    })
    return NextResponse.json(groups)
  } catch (error) {
    console.error("Error fetching groups:", error)
    return NextResponse.json({ error: "Error al obtener grupos" }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { canonical_name } = body
    if (!canonical_name || typeof canonical_name !== "string" || !canonical_name.trim()) {
      return NextResponse.json({ error: "El nombre canónico es obligatorio" }, { status: 400 })
    }
    const group = await prisma.urbanizacion_group.create({
      data: { canonical_name: canonical_name.trim() },
      include: { variants: true }
    })
    return NextResponse.json(group, { status: 201 })
  } catch (error: any) {
    if (error?.code === "P2002") {
      return NextResponse.json({ error: "Ya existe un grupo con ese nombre" }, { status: 409 })
    }
    console.error("Error creating group:", error)
    return NextResponse.json({ error: "Error al crear grupo" }, { status: 500 })
  }
}
