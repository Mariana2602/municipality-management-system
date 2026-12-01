import { prisma } from "@/app/lib/db"
import { NextResponse } from "next/server"

export const runtime = "nodejs"

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const citizen_id = parseInt(id)

    if (isNaN(citizen_id)) {
      return NextResponse.json({ error: "ID inválido" }, { status: 400 })
    }

    const citizenTags = await prisma.citizen_tag.findMany({
      where: { citizen_id },
      include: {
        tag: true
      }
    })

    const tags = citizenTags.map(ct => ct.tag)

    return NextResponse.json(tags)
  } catch (error) {
    console.error("Error fetching citizen tags:", error)
    return NextResponse.json({ error: "Error al obtener etiquetas" }, { status: 500 })
  }
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const citizen_id = parseInt(id)

    if (isNaN(citizen_id)) {
      return NextResponse.json({ error: "ID inválido" }, { status: 400 })
    }

    const body = await request.json()
    const { tag_id } = body

    if (!tag_id || typeof tag_id !== "number") {
      return NextResponse.json({ error: "tag_id es requerido" }, { status: 400 })
    }

    const citizenTag = await prisma.citizen_tag.create({
      data: {
        citizen_id,
        tag_id
      },
      include: {
        tag: true
      }
    })

    return NextResponse.json(citizenTag.tag, { status: 201 })
  } catch (error: any) {
    if (error.code === "P2002") {
      return NextResponse.json({ error: "El ciudadano ya tiene esta etiqueta" }, { status: 409 })
    }
    console.error("Error adding tag to citizen:", error)
    return NextResponse.json({ error: "Error al agregar etiqueta" }, { status: 500 })
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const citizen_id = parseInt(id)

    if (isNaN(citizen_id)) {
      return NextResponse.json({ error: "ID inválido" }, { status: 400 })
    }

    const { searchParams } = new URL(request.url)
    const tag_id_str = searchParams.get("tag_id")

    if (!tag_id_str) {
      return NextResponse.json({ error: "tag_id es requerido" }, { status: 400 })
    }

    const tag_id = parseInt(tag_id_str)

    if (isNaN(tag_id)) {
      return NextResponse.json({ error: "tag_id inválido" }, { status: 400 })
    }

    await prisma.citizen_tag.delete({
      where: {
        citizen_id_tag_id: {
          citizen_id,
          tag_id
        }
      }
    })

    return NextResponse.json({ message: "Etiqueta removida" })
  } catch (error: any) {
    if (error.code === "P2025") {
      return NextResponse.json({ error: "Etiqueta no encontrada" }, { status: 404 })
    }
    console.error("Error removing tag from citizen:", error)
    return NextResponse.json({ error: "Error al remover etiqueta" }, { status: 500 })
  }
}
