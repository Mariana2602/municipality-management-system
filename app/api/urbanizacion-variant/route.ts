import { prisma } from "@/app/lib/db"
import { NextResponse } from "next/server"

export const runtime = "nodejs"

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    if (searchParams.get("available") !== "true") {
      return NextResponse.json({ error: "Bad request" }, { status: 400 })
    }

    const groups = await prisma.urbanizacion_group.findMany({ select: { canonical_name: true } })
    const variants = await prisma.urbanizacion_variant.findMany({ select: { variant_name: true } })
    const excluded = [...groups.map(g => g.canonical_name), ...variants.map(v => v.variant_name)]

    const communities = await prisma.community.findMany({
      where: excluded.length > 0 ? { full_name: { notIn: excluded } } : {},
      select: { full_name: true },
      distinct: ["full_name"],
      orderBy: { full_name: "asc" }
    })

    return NextResponse.json(communities.map(c => c.full_name))
  } catch (error) {
    console.error("Error fetching available urbanizaciones:", error)
    return NextResponse.json({ error: "Error al obtener urbanizaciones" }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { variant_name, group_id } = body
    if (!variant_name || typeof variant_name !== "string" || !variant_name.trim()) {
      return NextResponse.json({ error: "El nombre de la variante es obligatorio" }, { status: 400 })
    }
    if (!group_id || typeof group_id !== "number") {
      return NextResponse.json({ error: "El grupo es obligatorio" }, { status: 400 })
    }
    const variant = await prisma.urbanizacion_variant.create({
      data: { variant_name: variant_name.trim(), group_id }
    })
    return NextResponse.json(variant, { status: 201 })
  } catch (error: any) {
    if (error?.code === "P2002") {
      return NextResponse.json({ error: "Ya existe una variante con ese nombre" }, { status: 409 })
    }
    console.error("Error creating variant:", error)
    return NextResponse.json({ error: "Error al crear variante" }, { status: 500 })
  }
}
