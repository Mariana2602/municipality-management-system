import { Prisma } from "@/app/generated/prisma/client"
import { prisma } from "@/app/lib/db"
import { NextResponse } from "next/server"
import { CitizenSchema } from "@/app/lib/schemas/validations"
import { normalizeSector } from "@/app/lib/analytics/normalizeSector"
import { z } from "zod"

export const runtime = "nodejs"

export async function GET( request: Request) {
  const { searchParams } = new URL(request.url)
  const citizenFilter: Prisma.citizenWhereInput = {}
  const params = Object.fromEntries(searchParams.entries());

  if (params.search) {
    const searchValue = params.search
    citizenFilter.OR = [
      { first_name: { contains: searchValue, mode: 'insensitive' } },
      { last_name: { contains: searchValue, mode: 'insensitive' } },
      { dni: { contains: searchValue, mode: 'insensitive' } }
    ]
    delete params.search
  }

  (Object.keys(params) as Array<keyof Prisma.citizenWhereInput>).forEach((key) => {
    const value = params[key as string];
    if (!value) return;

    if (key === 'birthdate') {
      citizenFilter.birthdate = new Date(value);
    } else if (key === 'id_community') {
      citizenFilter.id_community = parseInt(value);
    } else {
      const field = key as keyof Prisma.citizenWhereInput
      (citizenFilter as Record<string, unknown>)[field] = { 
        contains: value, 
        mode: 'insensitive' 
      }
    }
  })
  
  try {
    const [citizens, variants, groups] = await Promise.all([
      prisma.citizen.findMany({
        where: citizenFilter,
        include: { community: true, citizen_event: { include: { event: true } }, citizen_tags: { include: { tag: true } } }
      }),
      prisma.urbanizacion_variant.findMany({ select: { variant_name: true, group_id: true } }),
      prisma.urbanizacion_group.findMany({ select: { group_id: true, canonical_name: true } })
    ])

    const variantMap = new Map(variants.map(v => [v.variant_name, v.group_id]))
    const groupMap = new Map(groups.map(g => [g.group_id, g.canonical_name]))
    const normalize = (raw: string | null | undefined): string | null | undefined => {
      if (!raw) return raw
      const gid = variantMap.get(raw)
      return gid ? (groupMap.get(gid) || raw) : raw
    }

    const response = citizens.map(citizen => ({
      ...citizen,
      sector: normalize(citizen.sector) ?? citizen.sector,
      community: citizen.community?.full_name || "Sin comunidad asignada",
      campaigns: citizen.citizen_event.map(ce => ce.event.event_name),
      tags: citizen.citizen_tags.map(ct => ct.tag),
      citizen_event: undefined,
      citizen_tags: undefined
    }))
    return NextResponse.json(response)
  } catch (error) {
    if (error instanceof Error) {
      console.log("Error message:", error.message)
    }
    return NextResponse.json({ error: "Error fetching citizens" }, { status: 500 })
  }
}

export async function POST( request: Request ) {
  try {
    const body = await request.json()
    const validatedCitizen = CitizenSchema.parse(body)

    const normalizedEmail = String(validatedCitizen.email ?? "").trim() || undefined
    const normalizedLastName = String(validatedCitizen.last_name ?? "").trim()

    const promoterName = String(validatedCitizen.promoter_name || "").trim()
    const hasPromoter = promoterName.length > 0 && promoterName.toLowerCase() !== "sin promotor asignado"
    const normalizedPromoterName = hasPromoter ? promoterName : "Sin promotor asignado"
    const normalizedVip = hasPromoter

    const citizen = await prisma.citizen.create({
      data: {
        ...validatedCitizen,
        sector: ((await normalizeSector(validatedCitizen.sector)) ?? validatedCitizen.sector),
        email: normalizedEmail,
        last_name: normalizedLastName,
        promoter_name: normalizedPromoterName,
        vip: normalizedVip,
        created_by: 8,
        updated_by: 8
      }
    })

    return NextResponse.json(citizen, { status: 201 })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({
        error: "Validación fallida",
        issues: error.issues
      }, { status: 400 })
    }
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      console.error("Prisma error:", { code: error.code, meta: error.meta })
      if (error.code === "P2002") {
        return NextResponse.json({
          error: "Conflicto de datos únicos",
          code: error.code,
          meta: error.meta
        }, { status: 409 })
      }
      return NextResponse.json({
        error: "Error en base de datos",
        code: error.code,
        meta: error.meta
      }, { status: 500 })
    }
    if (error instanceof Error) {
      console.error("Error message:", error.message)
      return NextResponse.json({ error: "Error interno", detail: error.message }, { status: 500 })
    }
    return NextResponse.json({ error: "Error interno", detail: String(error) }, { status: 500 })
  }
}