import { prisma } from "@/app/lib/db"

export async function normalizeSector(sector: string | null | undefined): Promise<string | null | undefined> {
  if (!sector) return sector
  const trimmed = sector.trim()
  if (!trimmed) return sector

  const variant = await prisma.urbanizacion_variant.findUnique({
    where: { variant_name: trimmed }
  })
  if (!variant) return trimmed

  const group = await prisma.urbanizacion_group.findUnique({
    where: { group_id: variant.group_id },
    select: { canonical_name: true }
  })
  return group?.canonical_name || trimmed
}

export async function findCommunityByNormalizedName(name: string): Promise<number | undefined> {
  const normalized = await normalizeSector(name)
  if (!normalized) return undefined
  const community = await prisma.community.findFirst({
    where: { full_name: normalized },
    select: { community_id: true }
  })
  return community?.community_id
}
