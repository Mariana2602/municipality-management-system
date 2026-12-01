import { prisma } from "@/app/lib/db"
import { Prisma } from "@/app/generated/prisma/client"

// ---------------------------------------------------------------------------
// Shared types
// ---------------------------------------------------------------------------

export type ChartDatum = { label: string; value: number }

export type UnifiedSectorEntry = {
  canonical: string
  variants: string[]
  count: number
}

// ---------------------------------------------------------------------------
// Exported result types
// ---------------------------------------------------------------------------

export type CitizenDashboardData = {
  totalCitizens: number
  pollingStations: ChartDatum[]
  sectors: ChartDatum[]
  unifiedSectors: UnifiedSectorEntry[]
  communities: ChartDatum[]
  ageRanges: ChartDatum[]
  sexDistribution: ChartDatum[]
}

export type PromoterDashboardData = {
  totalVipCitizens: number
  promoters: ChartDatum[]
  pollingStations: ChartDatum[]
  sectors: ChartDatum[]
  communities: ChartDatum[]
  ageRanges: ChartDatum[]
  sexDistribution: ChartDatum[]
}

// ---------------------------------------------------------------------------
// Private helpers — all receive an optional Prisma where-filter so the same
// helpers work for the general dashboard, the VIP dashboard and the promoter
// dashboard without any logic duplication.
// ---------------------------------------------------------------------------

/**
 * Returns the date that was exactly `years` years ago from today.
 * Used to translate an age into a birthdate boundary.
 */
function dateYearsAgo(years: number): Date {
  const d = new Date()
  d.setFullYear(d.getFullYear() - years)
  return d
}

/**
 * Age distribution split into three buckets: 18-30, 31-50, 51+.
 * A person belongs to bucket [min, max] if:
 *   their birthdate is between dateYearsAgo(max) and dateYearsAgo(min)
 * i.e. older ages map to earlier dates.
 */
async function getAgeDistribution(where: Prisma.citizenWhereInput = {}): Promise<ChartDatum[]> {
  const buckets = [
    { label: "18-30", minAge: 18, maxAge: 30 },
    { label: "31-50", minAge: 31, maxAge: 50 },
    { label: "51+",   minAge: 51, maxAge: null },
  ]

  const results = await Promise.all(
    buckets.map(async ({ label, minAge, maxAge }) => {
      const birthdateFilter: Prisma.DateTimeFilter = maxAge !== null
        // Born between dateYearsAgo(maxAge) and dateYearsAgo(minAge) (inclusive on both ends)
        ? { gte: dateYearsAgo(maxAge), lte: dateYearsAgo(minAge) }
        // Born on or before dateYearsAgo(minAge)  →  age >= minAge
        : { lte: dateYearsAgo(minAge) }

      const count = await prisma.citizen.count({
        where: { ...where, birthdate: birthdateFilter },
      })

      return { label, value: count }
    })
  )

  return results
}

/**
 * Sex distribution — returns real citizen counts (not percentages).
 * Rows with a null/empty sex value are grouped as "Sin dato".
 */
async function getSexDistribution(where: Prisma.citizenWhereInput = {}): Promise<ChartDatum[]> {
  const rows = await prisma.citizen.groupBy({
    by: ["sex"],
    _count: { _all: true },
    where,
  })

  return rows
    .map((row) => ({
      label: row.sex?.trim() || "Sin dato",
      value: row._count._all,
    }))
    .sort((a, b) => b.value - a.value)
}

/**
 * Distribution by polling station (centro electoral).
 * Only entries with a non-null / non-empty polling_station are included.
 */
async function getPollingStationDistribution(where: Prisma.citizenWhereInput = {}): Promise<ChartDatum[]> {
  const rows = await prisma.citizen.groupBy({
    by: ["polling_station"],
    _count: { _all: true },
    where,
  })

  return rows
    .filter((row) => Boolean(row.polling_station?.trim()))
    .map((row) => ({ label: row.polling_station as string, value: row._count._all }))
    .sort((a, b) => b.value - a.value)
}

/**
 * Distribution by sector (normalized with urbanizacion_variant/group).
 * Only entries with a non-null / non-empty sector are included.
 */
async function getSectorDistribution(where: Prisma.citizenWhereInput = {}): Promise<ChartDatum[]> {
  const [citizens, variants, groups] = await Promise.all([
    prisma.citizen.findMany({
      where: { ...where, sector: { not: null } },
      select: { sector: true }
    }),
    prisma.urbanizacion_variant.findMany({ select: { variant_name: true, group_id: true } }),
    prisma.urbanizacion_group.findMany({ select: { group_id: true, canonical_name: true } })
  ])

  const variantMap = new Map(variants.map(v => [v.variant_name, v.group_id]))
  const groupMap = new Map(groups.map(g => [g.group_id, g.canonical_name]))

  const countMap = new Map<string, number>()
  for (const c of citizens) {
    const raw = c.sector?.trim()
    if (!raw) continue
    const gid = variantMap.get(raw)
    const normalized = gid ? (groupMap.get(gid) || raw) : raw
    countMap.set(normalized, (countMap.get(normalized) ?? 0) + 1)
  }

  return Array.from(countMap.entries())
    .map(([label, value]) => ({ label, value }))
    .sort((a, b) => b.value - a.value)
}

/**
 * Urbanizaciones unificadas con conteo de ciudadanos por grupo canonico.
 */
async function getUnifiedSectorSummary(where: Prisma.citizenWhereInput = {}): Promise<UnifiedSectorEntry[]> {
  const [groups, citizens] = await Promise.all([
    prisma.urbanizacion_group.findMany({
      include: { variants: { select: { variant_name: true } } },
      orderBy: { canonical_name: "asc" },
    }),
    prisma.citizen.findMany({
      where: { ...where, sector: { not: null } },
      select: { sector: true },
    }),
  ])

  const sectorCounts = new Map<string, number>()
  for (const c of citizens) {
    const raw = c.sector?.trim()
    if (!raw) continue
    sectorCounts.set(raw, (sectorCounts.get(raw) ?? 0) + 1)
  }

  return groups
    .map((g) => {
      const names = new Set([g.canonical_name, ...g.variants.map((v) => v.variant_name)])
      let total = 0
      for (const name of names) {
        total += sectorCounts.get(name) ?? 0
      }
      return {
        canonical: g.canonical_name,
        variants: g.variants.map((v) => v.variant_name),
        count: total,
      }
    })
    .sort((a, b) => b.count - a.count)
}

/**
 * Distribution by community (using the community table for readable names).
 * Communities with zero citizens matching the filter are excluded from the result.
 */
async function getCommunityDistribution(where: Prisma.citizenWhereInput = {}): Promise<ChartDatum[]> {
  // Count citizens per community_id, applying the given filter
  const rows = await prisma.citizen.groupBy({
    by: ["id_community"],
    _count: { _all: true },
    where,
  })

  // Build a map: community_id → count  (skip null community)
  const countById = new Map<number, number>()
  for (const row of rows) {
    if (row.id_community !== null) {
      countById.set(row.id_community, row._count._all)
    }
  }

  if (countById.size === 0) return []

  // Fetch readable names only for communities that actually have matches
  const communities = await prisma.community.findMany({
    where: { community_id: { in: [...countById.keys()] } },
    select: { community_id: true, short_name: true, full_name: true },
  })

  return communities
    .map((c) => ({
      label: c.short_name?.trim() || c.full_name?.trim() || `Comunidad ${c.community_id}`,
      value: countById.get(c.community_id) ?? 0,
    }))
    .sort((a, b) => b.value - a.value)
}

/**
 * Distribution by promoter name.
 * Filters out empty promoter_name values and the sentinel "Sin promotor asignado".
 */
async function getPromoterDistribution(where: Prisma.citizenWhereInput = {}): Promise<ChartDatum[]> {
  const rows = await prisma.citizen.groupBy({
    by: ["promoter_name"],
    _count: { _all: true },
    where,
  })

  return rows
    .filter(
      (row) =>
        Boolean(row.promoter_name?.trim()) &&
        row.promoter_name !== "Sin promotor asignado"
    )
    .map((row) => ({ label: row.promoter_name as string, value: row._count._all }))
    .sort((a, b) => b.value - a.value)
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/** Dashboard general — todos los ciudadanos */
export async function getCitizenDashboardData(): Promise<CitizenDashboardData> {
  const [
    totalCitizens,
    pollingStations,
    sectors,
    unifiedSectors,
    communities,
    ageRanges,
    sexDistribution,
  ] = await Promise.all([
    prisma.citizen.count(),
    getPollingStationDistribution(),
    getSectorDistribution(),
    getUnifiedSectorSummary(),
    getCommunityDistribution(),
    getAgeDistribution(),
    getSexDistribution(),
  ])

  return { totalCitizens, pollingStations, sectors, unifiedSectors, communities, ageRanges, sexDistribution }
}

/** Dashboard VIP — solo ciudadanos con vip = true */
export async function getVipDashboardData(): Promise<CitizenDashboardData> {
  const vipFilter: Prisma.citizenWhereInput = { vip: true }

  const [
    totalCitizens,
    pollingStations,
    sectors,
    unifiedSectors,
    communities,
    ageRanges,
    sexDistribution,
  ] = await Promise.all([
    prisma.citizen.count({ where: vipFilter }),
    getPollingStationDistribution(vipFilter),
    getSectorDistribution(vipFilter),
    getUnifiedSectorSummary(vipFilter),
    getCommunityDistribution(vipFilter),
    getAgeDistribution(vipFilter),
    getSexDistribution(vipFilter),
  ])

  return { totalCitizens, pollingStations, sectors, unifiedSectors, communities, ageRanges, sexDistribution }
}

/** Dashboard Promotores — VIPs que tienen un promotor asignado */
export async function getPromoterDashboardData(): Promise<PromoterDashboardData> {
  const promoterFilter: Prisma.citizenWhereInput = {
    vip: true,
    NOT: [
      { promoter_name: null },
      { promoter_name: "" },
      { promoter_name: "Sin promotor asignado" },
    ],
  }

  const [
    totalVipCitizens,
    promoters,
    pollingStations,
    sectors,
    communities,
    ageRanges,
    sexDistribution,
  ] = await Promise.all([
    prisma.citizen.count({ where: promoterFilter }),
    getPromoterDistribution(promoterFilter),
    getPollingStationDistribution(promoterFilter),
    getSectorDistribution(promoterFilter),
    getCommunityDistribution(promoterFilter),
    getAgeDistribution(promoterFilter),
    getSexDistribution(promoterFilter),
  ])

  return {
    totalVipCitizens,
    promoters,
    pollingStations,
    sectors,
    communities,
    ageRanges,
    sexDistribution,
  }
}
