import { prisma } from "@/app/lib/db"
import { NextResponse } from "next/server"

export const runtime = "nodejs"

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const tagId = parseInt(id)
    if (Number.isNaN(tagId)) {
      return NextResponse.json({ error: "ID inválido" }, { status: 400 })
    }

    const { searchParams } = new URL(request.url)
    const search = searchParams.get("search") ?? ""

    const citizenTags = await prisma.citizen_tag.findMany({
      where: { tag_id: tagId },
      include: {
        citizen: true
      },
      orderBy: { created_at: "desc" }
    })

    let response = citizenTags.map(ct => ({
      citizen_id: ct.citizen_id,
      tag_id: ct.tag_id,
      first_name: ct.citizen.first_name,
      last_name: ct.citizen.last_name,
      dni: ct.citizen.dni,
      created_at: ct.created_at?.toISOString() ?? null
    }))

    if (search) {
      const term = search.toLowerCase()
      response = response.filter(c =>
        c.first_name.toLowerCase().includes(term) ||
        c.last_name.toLowerCase().includes(term) ||
        c.dni.toLowerCase().includes(term) ||
        `${c.first_name} ${c.last_name}`.toLowerCase().includes(term)
      )
    }

    return NextResponse.json(response)
  } catch (error) {
    if (error instanceof Error) {
      console.log("Error message:", error.message)
    }
    return NextResponse.json({ error: "Error fetching tagged citizens" }, { status: 500 })
  }
}
