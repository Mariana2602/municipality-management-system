import { prisma } from "@/app/lib/db"
import { CommunityPatchSchema } from "@/app/lib/schemas/validations"
import { NextResponse } from "next/server"

export const runtime = "nodejs"

export async function DELETE( request: Request, 
  { params }: { params: Promise<{ id: string }>} ) {
  try {
    const { id } = await params

    const eliminatedCommunity = await prisma.community.delete({
      where: { community_id: parseInt(id) }
    })

    return NextResponse.json({
      message: "Eliminated successful",
      community: eliminatedCommunity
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

    const validatedCommunity = CommunityPatchSchema.parse(body)
    const data: Record<string, unknown> = { ...validatedCommunity }

    if (validatedCommunity.sector_id !== undefined) {
      data.sector = { connect: { sector_id: validatedCommunity.sector_id } }
      delete data.sector_id
    }

    const communityUpdate = await prisma.community.update({
      where: { community_id: parseInt(id) },
      data: { ...data, updated_at: new Date() } as any
    })

    return NextResponse.json({
      message: "Update successful",
      user: communityUpdate
    })

  } catch (error) {
    if (error instanceof Error) {
      console.log("Error message:", error.message)
    }
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}