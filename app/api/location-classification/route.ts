import { prisma } from "@/app/lib/db"
import { LocationClassificationSchema } from "@/app/lib/schemas/validations"
import { NextResponse } from "next/server"

export const runtime = "nodejs"

export async function GET() {
  try {
    const classifications = await prisma.location_classification.findMany({
      orderBy: { name: "asc" },
      include: { _count: { select: { locations: true } } }
    })
    return NextResponse.json(classifications)
  } catch (error) {
    console.error("Error fetching classifications:", error)
    return NextResponse.json({ error: "Error al obtener clasificaciones" }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const validated = LocationClassificationSchema.parse(body)
    const classification = await prisma.location_classification.create({
      data: validated
    })
    return NextResponse.json(classification, { status: 201 })
  } catch (error: any) {
    if (error?.code === "P2002") {
      return NextResponse.json({ error: "Ya existe una clasificación con ese nombre" }, { status: 409 })
    }
    console.error("Error creating classification:", error)
    return NextResponse.json({ error: "Error al crear clasificación" }, { status: 500 })
  }
}
