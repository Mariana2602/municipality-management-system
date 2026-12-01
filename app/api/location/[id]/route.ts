import { prisma } from "@/app/lib/db"
import { LocationPatchSchema } from "@/app/lib/schemas/validations"
import { NextResponse } from "next/server"

export async function DELETE( request: Request, 
  { params }: { params: Promise<{ id: string }>} ) {
  try {
    const { id } = await params

    const eliminatedLocation = await prisma.location.delete({
      where: { location_id: parseInt(id) }
    })

    return NextResponse.json({
      message: "Eliminated successful",
      location: eliminatedLocation
    })

  } catch (error) {
    if (error instanceof Error) {
      console.log("Message error:", error.message)
    }
    return NextResponse.json({ error: "Internal server error."})
  }
}

export async function PATCH( request: Request,
  { params }: { params: Promise<{ id: string }>}
 ) {
  try {
    const { id } = await params
    const body = await request.json()

    const validatedLocation = LocationPatchSchema.parse(body)
    const data: Record<string, unknown> = { ...validatedLocation }

    if (validatedLocation.classification_id !== undefined) {
      if (validatedLocation.classification_id === null) {
        data.classification = { disconnect: true }
      } else {
        data.classification = { connect: { classification_id: validatedLocation.classification_id } }
      }
      delete data.classification_id
    }

    if (validatedLocation.community_id !== undefined) {
      if (validatedLocation.community_id === null) {
        data.sector = { disconnect: true }
      } else {
        data.sector = { connect: { community_id: validatedLocation.community_id } }
      }
      delete data.community_id
    }

    const locationUpdate = await prisma.location.update({
      where: { location_id: parseInt(id) },
      data: { ...data, updated_at: new Date() } as any,
      include: { classification: true, sector: true }
    })

    return NextResponse.json({
      ...locationUpdate,
      classification: locationUpdate.classification?.name ?? null,
      community_id: locationUpdate.sector?.community_id ?? null,
      community_name: locationUpdate.sector?.full_name ?? locationUpdate.sector?.short_name ?? null,
      community_number: locationUpdate.sector?.community_number ?? null,
      sector: undefined
    })

  } catch (error) {
    if (error instanceof Error) {
      console.log("Error message:", error.message)
    }
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}