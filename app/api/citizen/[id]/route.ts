import { prisma } from "@/app/lib/db"
import { Prisma } from "@/app/generated/prisma/client"
import { CitizenPatchSchema } from "@/app/lib/schemas/validations"
import { normalizeSector } from "@/app/lib/analytics/normalizeSector"
import { NextResponse } from "next/server"

export const runtime = "nodejs"

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const citizenId = Number(id)
    if (Number.isNaN(citizenId)) {
      return NextResponse.json({ error: "ID inválido" }, { status: 400 })
    }

    const citizen = await prisma.citizen.findUnique({
      where: { citizen_id: citizenId },
      include: {
        community: {
          include: {
            location: true,
          },
        },
        pets: true,
        citizen_service_participation: {
          include: {
            event: true,
            service: true,
          },
          orderBy: { participation_date: "desc" },
        },
        citizen_tags: {
          include: {
            tag: true,
          },
        },
      },
    })

    if (!citizen) {
      return NextResponse.json({ error: "Ciudadano no encontrado" }, { status: 404 })
    }

    const services = citizen.citizen_service_participation.map((entry) => ({
      participation_date: entry.participation_date?.toISOString() ?? null,
      event_name: entry.event.event_name,
      service_name: entry.service.service_name,
      notes: entry.notes,
      event_id: entry.event_id,
      service_id: entry.service_id,
    }))

    return NextResponse.json({
      citizen: {
        citizen_id: citizen.citizen_id,
        first_name: citizen.first_name,
        last_name: citizen.last_name,
        dni: citizen.dni,
        sex: citizen.sex,
        birthdate: citizen.birthdate,
        phone_number: citizen.phone_number,
        email: citizen.email,
        address: citizen.address,
        municipality: citizen.municipality,
        sector: await normalizeSector(citizen.sector) ?? citizen.sector,
        polling_station: citizen.polling_station,
        promoter_name: citizen.promoter_name,
        vip: citizen.vip,
        tags: citizen.citizen_tags.map((ct) => ({
          tag_id: ct.tag.tag_id,
          tag_name: ct.tag.tag_name,
        })),
        community: citizen.community
          ? {
              name: citizen.community.full_name || citizen.community.short_name,
              location: citizen.community.location
                ? {
                    location_name: citizen.community.location.location_name,
                    latitude: citizen.community.location.latitude,
                    longitude: citizen.community.location.longitude,
                    address: citizen.community.location.address,
                  }
                : null,
            }
          : null,
      },
      pets: citizen.pets.map((pet) => ({
        pet_id: pet.pet_id,
        species: pet.species,
        name: pet.name,
      })),
      services,
    })
  } catch (error) {
    if (error instanceof Error) {
      console.log("Message error:", error.message)
    }
    return NextResponse.json({ error: "Internal server error." }, { status: 500 })
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const citizenId = parseInt(id);

    const eliminatedCitizen = await prisma.citizen.delete({
      where: { citizen_id: citizenId }
    })

    return NextResponse.json({
      message: "Eliminated successful",
      citizen: eliminatedCitizen
    })

  } catch (error) {
    if (error instanceof Error) {
      console.log("Message error:", error.message)
    }
    return NextResponse.json({ error: "Internal server error."})
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body = await request.json()

    const validatedCitizen = CitizenPatchSchema.parse(body)

    const normalizeSexValue = (value?: string | null) => {
      const normalized = String(value ?? "").trim().toLowerCase()
      if (!normalized) return undefined
      if (normalized === "masculino" || normalized === "m" || normalized === "male") return "Masculino"
      if (normalized === "femenino" || normalized === "f" || normalized === "female") return "Femenino"
      if (normalized === "otro" || normalized === "other") return "Otro"
      return value ?? undefined
    }

    const emptyToUndefined = (value: unknown) => {
      if (typeof value === "string" && value.trim() === "") return undefined
      return value
    }

    const emptyToNull = (value: unknown) => {
      if (typeof value === "string" && value.trim() === "") return null
      return value
    }

    const updateData: Prisma.citizenUpdateInput = {
      ...validatedCitizen,
      first_name: emptyToUndefined(validatedCitizen.first_name),
      last_name: validatedCitizen.last_name,
      dni: emptyToUndefined(validatedCitizen.dni),
      sex: normalizeSexValue(validatedCitizen.sex),
      phone_number: emptyToUndefined(validatedCitizen.phone_number),
      email: emptyToNull(validatedCitizen.email),
      occupation: emptyToUndefined(validatedCitizen.occupation),
      polling_station: emptyToUndefined(validatedCitizen.polling_station),
      municipality: emptyToUndefined(validatedCitizen.municipality),
      sector: emptyToUndefined(await normalizeSector(validatedCitizen.sector)),
      address: emptyToUndefined(validatedCitizen.address),
      promoter_name: emptyToUndefined(validatedCitizen.promoter_name)
    }

    if (validatedCitizen.promoter_name !== undefined) {
      const promoterName = String(validatedCitizen.promoter_name || "").trim()
      const hasPromoter = promoterName.length > 0 && promoterName.toLowerCase() !== "sin promotor asignado"
      updateData.promoter_name = hasPromoter ? promoterName : "Sin promotor asignado"
    }

    if (validatedCitizen.vip !== undefined) {
      updateData.vip = validatedCitizen.vip
      if (!validatedCitizen.vip) {
        updateData.promoter_name = "Sin promotor asignado"
      }
    }

    if (validatedCitizen.id_community !== undefined) {
      updateData.community = { connect: { community_id: validatedCitizen.id_community } }
      delete (updateData as { id_community?: number | null }).id_community
    }

    const citizenUpdate = await prisma.citizen.update({
      where: { citizen_id: parseInt(id) },
      data: {
        ...updateData,
        updated_at: new Date(),
        updated_by: 8
      }
    })

    return NextResponse.json({
      message: "Update successful",
      user: {
        ...citizenUpdate,
        updated_by: 8,
        updated_at: new Date()
      }
    })

  } catch (error) {
    if (error instanceof Error) {
      console.log("Error message:", error.message)
    }
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
