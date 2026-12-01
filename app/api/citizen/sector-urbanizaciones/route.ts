import { prisma } from "@/app/lib/db"
import { NextResponse } from "next/server"

export const runtime = "nodejs"

type UrbInfo = {
  count: number
  community_id: number | null
  google_maps_link: string | null
}

export async function GET() {
  try {
    // Cargar todo en memoria primero
    const [citizens, variants, groups] = await Promise.all([
      prisma.citizen.findMany({
        where: { sector: { not: null }, id_community: { not: null } },
        select: { sector: true, community: { select: { community_id: true, full_name: true, google_maps_link: true, sector: { select: { sector_id: true, name: true } } } } }
      }),
      prisma.urbanizacion_variant.findMany({ select: { variant_name: true, group_id: true } }),
      prisma.urbanizacion_group.findMany({ select: { group_id: true, canonical_name: true } })
    ])

    // Mapas en memoria para lookup rapido
    const variantToGroup = new Map(variants.map(v => [v.variant_name, v.group_id]))
    const groupName = new Map(groups.map(g => [g.group_id, g.canonical_name]))

    const normalize = (raw: string): string => {
      const gid = variantToGroup.get(raw)
      return gid ? (groupName.get(gid) || raw) : raw
    }

    // Agrupar por sector
    const sectorMap = new Map<number, { sector_name: string; urbanizaciones: Map<string, UrbInfo> }>()

    for (const c of citizens) {
      if (!c.community?.sector) continue
      const { sector_id, name: sectorName } = c.community.sector
      const rawName = c.sector?.trim()
      if (!rawName) continue
      const urbName = normalize(rawName)

      if (!sectorMap.has(sector_id)) {
        sectorMap.set(sector_id, { sector_name: sectorName, urbanizaciones: new Map() })
      }
      const entry = sectorMap.get(sector_id)!
      const existing = entry.urbanizaciones.get(urbName)
      entry.urbanizaciones.set(urbName, {
        count: (existing?.count ?? 0) + 1,
        community_id: existing?.community_id ?? c.community?.community_id ?? null,
        google_maps_link: existing?.google_maps_link ?? c.community?.google_maps_link ?? null
      })
    }

    const result = Array.from(sectorMap.entries())
      .sort(([, a], [, b]) => a.sector_name.localeCompare(b.sector_name))
      .map(([sector_id, data]) => ({
        sector_id,
        sector_name: data.sector_name,
        urbanizaciones: Array.from(data.urbanizaciones.entries())
          .map(([name, info]) => ({ name, ...info }))
          .sort((a, b) => b.count - a.count)
      }))

    return NextResponse.json(result)
  } catch (error) {
    console.error("Error fetching sector urbanizaciones:", error)
    return NextResponse.json({ error: "Error al obtener datos" }, { status: 500 })
  }
}
