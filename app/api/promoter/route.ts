import { prisma } from "@/app/lib/db"
import { NextResponse } from "next/server"

export const runtime = "nodejs"

export async function GET() {
  try {
    const promoters = await prisma.promoter.findMany({
      orderBy: { name: "asc" },
      include: {
        _count: { select: { events: true, services: true } },
        citizen: true
      }
    })
    return NextResponse.json(promoters)
  } catch (error) {
    console.error("Error fetching promoters:", error)
    return NextResponse.json({ error: "Error al obtener promotores" }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { citizen_id } = body
    if (!citizen_id || typeof citizen_id !== "number") {
      return NextResponse.json({ error: "Debe seleccionar un ciudadano" }, { status: 400 })
    }

    const citizen = await prisma.citizen.findUnique({ where: { citizen_id } })
    if (!citizen) return NextResponse.json({ error: "Ciudadano no encontrado" }, { status: 404 })

    // Verificar si ya es promotor
    const existing = await prisma.citizen.findUnique({
      where: { citizen_id },
      select: { promoter: { select: { promoter_id: true, name: true } } }
    })
    if (existing?.promoter) {
      return NextResponse.json(existing.promoter, { status: 200 })
    }

    const name = `${citizen.first_name} ${citizen.last_name}`.trim()
    const promoter = await prisma.promoter.create({
      data: {
        name,
        citizen_id
      }
    })
    return NextResponse.json(promoter, { status: 201 })
  } catch (error: any) {
    if (error?.code === "P2002") {
      return NextResponse.json({ error: "Ya existe un promotor con ese nombre" }, { status: 409 })
    }
    console.error("Error creating promoter:", error)
    return NextResponse.json({ error: "Error al crear promotor" }, { status: 500 })
  }
}
