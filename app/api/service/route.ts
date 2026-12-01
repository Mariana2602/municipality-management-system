import { prisma } from "@/app/lib/db"
import { ServiceSchema } from "@/app/lib/schemas/validations"
import { NextResponse } from "next/server"

export const runtime = "nodejs"

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const service_name = searchParams.get('service_name')

    const services = await prisma.service.findMany({
      where: {
        ...(service_name && {
          service_name: {
            contains: service_name,
            mode: 'insensitive'
          }
        })
      },
      include: { promoter: true }
    })
    const mapped = services.map(s => ({
      ...s,
      promoter: s.promoter?.name ?? null
    }))
    return NextResponse.json(mapped)
  } catch (error) {
    if (error instanceof Error) {
      console.log("Error message:", error.message)
    }
    return NextResponse.json({ error: "Error filtering services" }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const validatedService = ServiceSchema.parse(body)

    const service = await prisma.service.create({
      data: validatedService
    })

    return NextResponse.json(service, { status: 201 })
  } catch (error) {
    if (error instanceof Error) {
      console.log("Error message:", error.message)
    }
    return NextResponse.json({ error: "Error creating the service." }, { status: 500 })
  }
}
