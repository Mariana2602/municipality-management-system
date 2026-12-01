import { prisma } from "@/app/lib/db"
import { NextResponse } from "next/server"

export const runtime = "nodejs"

export async function GET() {
  try {
    const citizens = await prisma.citizen.findMany({
      select: {
        citizen_id: true,
        first_name: true,
        last_name: true,
        dni: true,
        sector: true,
        municipality: true,
        id_community: true
      }
    })
    return NextResponse.json(citizens)
  } catch (error) {
    return NextResponse.json({ error: "Error fetching raw citizens" }, { status: 500 })
  }
}
