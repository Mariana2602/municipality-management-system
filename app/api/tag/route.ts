import { prisma } from "@/app/lib/db"
import { NextResponse } from "next/server"

export const runtime = "nodejs"

export async function GET() {
  try {
    const tags = await prisma.tag.findMany({
      orderBy: { tag_name: "asc" }
    })

    return NextResponse.json(tags)
  } catch (error) {
    console.error("Error fetching tags:", error)
    return NextResponse.json({ error: "Error al obtener etiquetas" }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { tag_name } = body

    if (!tag_name || typeof tag_name !== "string" || tag_name.trim().length === 0) {
      return NextResponse.json({ error: "El nombre de la etiqueta es requerido" }, { status: 400 })
    }

    const tag = await prisma.tag.create({
      data: {
        tag_name: tag_name.trim()
      }
    })

    return NextResponse.json(tag, { status: 201 })
  } catch (error: any) {
    if (error.code === "P2002") {
      return NextResponse.json({ error: "La etiqueta ya existe" }, { status: 409 })
    }
    console.error("Error creating tag:", error)
    return NextResponse.json({ error: "Error al crear etiqueta" }, { status: 500 })
  }
}
