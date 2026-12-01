import { Prisma } from "@/app/generated/prisma/client"
import { prisma } from "@/app/lib/db"
import { LocationSchema } from "@/app/lib/schemas/validations"
import { NextResponse } from "next/server"

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const locationFilter: Prisma.locationWhereInput = {}
    const location_name = searchParams.get("location_name")
    const classification_id = searchParams.get("classification_id")

    if (location_name) {
      locationFilter.location_name = { contains: location_name, mode: "insensitive" }
    }
    if (classification_id) {
      locationFilter.classification_id = parseInt(classification_id)
    }

    const locations = await prisma.location.findMany({
      where: locationFilter,
      include: { classification: true, sector: true },
      orderBy: { location_name: "asc" }
    })

    const mapped = locations.map(l => ({
      ...l,
      classification: l.classification?.name ?? null,
      community_id: l.sector?.community_id ?? null,
      community_name: l.sector?.full_name ?? l.sector?.short_name ?? null,
      community_number: l.sector?.community_number ?? null,
      sector: undefined
    }))

    return NextResponse.json(mapped)
  } catch (error) {
    if (error instanceof Error) console.log("Error message:", error.message)
    return NextResponse.json({ error: "Error getting locations" }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const validatedLocation = LocationSchema.parse(body)

    const location = await prisma.location.create({
      data: validatedLocation,
      include: { classification: true, sector: true }
    })

    return NextResponse.json({
      ...location,
      classification: location.classification?.name ?? null,
      community_id: location.sector?.community_id ?? null,
      community_name: location.sector?.full_name ?? location.sector?.short_name ?? null,
      community_number: location.sector?.community_number ?? null,
      sector: undefined
    }, { status: 201 })
  } catch (error) {
    if (error instanceof Error) console.log("Error message:", error.message)
    return NextResponse.json({ error: "Error creating the location." }, { status: 500 })
  }
}