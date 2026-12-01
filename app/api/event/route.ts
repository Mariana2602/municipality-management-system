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
      include: {
        community: true,
        promoter: true
      }
    })

    const response = events.map(event => ({
      ...event,
      community: event.community?.full_name,
      promoter: event.promoter?.name ?? null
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
    const { service_ids, ...eventData } = body

    if (eventData.event_type === "micro" && service_ids && service_ids.length > 1) {
      return NextResponse.json({ error: "Un evento micro solo puede tener un servicio" }, { status: 400 })
    }

    const validatedEvent = EventSchema.parse(eventData)

    const event = await prisma.$transaction(async (tx) => {
      const created = await tx.event.create({
        data: validatedEvent
      })

      if (service_ids && service_ids.length > 0) {
        const uniqueIds = [...new Set(service_ids.filter(Boolean))]
        await tx.event_service.createMany({
          data: uniqueIds.map((service_id: number) => ({
            event_id: created.event_id,
            service_id
          }))
        })
      }

      return created
    })

    return NextResponse.json(event, { status: 201 })

  } catch (error) {
    console.log('Error creating event:', error)
    return NextResponse.json({ error: "Error creating the event." }, { status: 500 })
  }
}
