import { prisma } from "@/app/lib/db"
import { CommunitySchema } from "@/app/lib/schemas/validations"
import { NextResponse } from "next/server"
import { Prisma } from "@/app/generated/prisma/client"

export const runtime = "nodejs"

export async function GET( request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const params = Object.fromEntries(searchParams.entries());
    const communityFilter: Prisma.communityWhereInput = {};

    Object.entries(params).forEach(([key, value]) => {
      if (!value) return;

      if (key === 'location_id' || key === 'created_by' || key === 'updated_by' || key === 'sector_id') {
        Object.assign(communityFilter, { [key]: parseInt(value) })
      } 
      else {
        Object.assign(communityFilter, {
          [key]: {
            contains: value,
            mode: 'insensitive'
          }
        })
      }
    });

    const communities = await prisma.community.findMany({
      where: communityFilter,
      include: { location: true, sector: true }
    })

    const response = communities.map(community => ({
      ...community,
      location: community.location?.location_name,
      sector: community.sector?.name ?? null
    }))

    return NextResponse.json(response)
  } catch (error) {
    if (error instanceof Error) {
      console.log("Error message:", error.message)
    }
    return NextResponse.json({ error: "Error fetching communities" }, { status: 500 })
  }
}

export async function POST( request: Request ) {
  try {
    const body = await request.json()
    const validatedCommunity = CommunitySchema.parse(body)

    const community = await prisma.community.create({
      data: {
        ...validatedCommunity
      }
    })

    return NextResponse.json({
      message: "Community created successfully",
      community
    })
    
  } catch (error) {
    if (error instanceof Error) {
      console.log("Error message:", error.message)
    }
    return NextResponse.json({ error: "Error creating the community." }, { status:500 })
  }
}