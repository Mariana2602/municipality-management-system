import { prisma } from "@/app/lib/db"
import { SectorSchema } from "@/app/lib/schemas/validations"
import { NextResponse } from "next/server"

export const runtime = "nodejs"

export async function GET() {
  try {
    const sectors = await prisma.sector.findMany({
      orderBy: { name: "asc" },
      include: { _count: { select: { communities: true } } }
    })
    return NextResponse.json(sectors)
  } catch (error) {
    console.error("Error fetching sectors:", error)
    return NextResponse.json({ error: "Error al obtener sectores" }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const validated = SectorSchema.parse(body)
    const sector = await prisma.sector.create({ data: validated })
    return NextResponse.json(sector, { status: 201 })
  } catch (error: any) {
    if (error?.code === "P2002") {
      return NextResponse.json({ error: "Ya existe un sector con ese nombre" }, { status: 409 })
    }
    console.error("Error creating sector:", error)
    return NextResponse.json({ error: "Error al crear sector" }, { status: 500 })
  }
}
