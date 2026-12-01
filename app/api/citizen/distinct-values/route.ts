import { prisma } from "@/app/lib/db"
import { NextResponse } from "next/server"

export const runtime = "nodejs"

export async function GET() {
  try {
    const [all, variants, groups] = await Promise.all([
      prisma.citizen.findMany({
        select: { polling_station: true, sector: true, municipality: true, promoter_name: true }
      }),
      prisma.urbanizacion_variant.findMany({ select: { variant_name: true, group_id: true } }),
      prisma.urbanizacion_group.findMany({ select: { group_id: true, canonical_name: true } })
    ])

    const variantMap = new Map(variants.map(v => [v.variant_name, v.group_id]))
    const groupMap = new Map(groups.map(g => [g.group_id, g.canonical_name]))
    const normalize = (raw: string): string => {
      const gid = variantMap.get(raw); return gid ? (groupMap.get(gid) || raw) : raw
    }

    const pollingStations = [...new Set(all.map(c => c.polling_station).filter(Boolean))].sort() as string[]
    const sectors = [...new Set(all.map(c => c.sector).filter(Boolean).map(normalize))].sort() as string[]
    const municipalities = [...new Set(all.map(c => c.municipality).filter(Boolean))].sort() as string[]
    const promoterNames = [...new Set(all.map(c => c.promoter_name).filter(Boolean))].sort() as string[]

    return NextResponse.json({ pollingStations, sectors, municipalities, promoterNames })
  } catch (error) {
    console.error("Error fetching distinct values:", error)
    return NextResponse.json({ error: "Error al obtener valores" }, { status: 500 })
  }
}
