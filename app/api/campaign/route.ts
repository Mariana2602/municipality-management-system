import { Prisma } from "@/app/generated/prisma/client"
import { prisma } from "@/app/lib/db"
import { EventSchema } from "@/app/lib/schemas/validations"
import { NextResponse } from "next/server"

export const runtime = "nodejs"

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const params = Object.fromEntries(searchParams.entries())
    const eventFilter: Prisma.eventWhereInput = {}

    Object.entries(params).forEach(([key, value]) => {
      if (!value) return
      if (key === 'community_id') {
        eventFilter.community_id = parseInt(value)
      } else if (key === 'event_name' || key === 'description') {
        (eventFilter as Record<string, unknown>)[key] = {
          contains: value,
          mode: 'insensitive'
        }
      }
    })

    const events = await prisma.event.findMany({
      where: eventFilter,
      include: { community: true }
    })

    const response = events.map(event => ({
      ...event,
      community: event.community?.full_name
    }))

    return NextResponse.json(response)
  } catch (error) {
    if (error instanceof Error) {
      console.log("Error message:", error.message)
    }
    return NextResponse.json({ error: "Error filtering events" }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const validatedEvent = EventSchema.parse(body)

    const event = await prisma.event.create({
      data: validatedEvent
    })

    return NextResponse.json(event)
  } catch (error) {
    console.log('Error creating event:', error)
    return NextResponse.json({ error: "Error creating the event." }, { status: 500 })
  }
}
