import { NextResponse } from "next/server"
import { prisma } from "@/app/lib/db"
import { requireActionToken } from "@/app/lib/sensitiveActionAuth"
import * as XLSX from "xlsx"

export const runtime = "nodejs"

type Row = Record<string, unknown>

const normalizeKey = (key: string) =>
  key
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")

const getValue = (row: Row, keys: string[]) => {
  const normalized = Object.fromEntries(
    Object.entries(row).map(([k, v]) => [normalizeKey(k), v])
  )
  for (const key of keys) {
    const value = normalized[normalizeKey(key)]
    if (value !== undefined && value !== null && value !== "") return value
  }
  return undefined
}

const parseExcelDate = (value: unknown): Date | null => {
  if (!value) return null
  if (value instanceof Date) {
    return new Date(Date.UTC(value.getUTCFullYear(), value.getUTCMonth(), value.getUTCDate(), 12))
  }
  if (typeof value === "number") {
    try {
      const parsed = XLSX.SSF.parse_date_code(value)
      if (!parsed || !parsed.y || !parsed.m || !parsed.d) return null
      return new Date(Date.UTC(parsed.y, parsed.m - 1, parsed.d, 12))
    } catch {
      return null
    }
  }
  const text = String(value).trim()
  if (!text) return null
  const isoMatch = text.match(/^(\d{4})-(\d{2})-(\d{2})$/)
  if (isoMatch) {
    const year = Number(isoMatch[1])
    const month = Number(isoMatch[2])
    const day = Number(isoMatch[3])
    return new Date(Date.UTC(year, month - 1, day, 12))
  }

  const dmyMatch = text.match(/^(\d{2})\/(\d{2})\/(\d{4})$/)
  if (dmyMatch) {
    const day = Number(dmyMatch[1])
    const month = Number(dmyMatch[2])
    const year = Number(dmyMatch[3])
    return new Date(Date.UTC(year, month - 1, day, 12))
  }

  const date = new Date(text)
  if (Number.isNaN(date.getTime())) return null
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate(), 12))
}

const getOrCreateDefaultSector = async () => {
  let sector = await prisma.sector.findFirst()
  if (!sector) {
    sector = await prisma.sector.create({ data: { name: "Importado" } })
  }
  return sector.sector_id
}

const normalizeUrbanizacion = async (raw: string): Promise<{ sector: string; community_id?: number }> => {
  if (!raw) return { sector: raw }
  const trimmed = raw.trim()
  if (!trimmed) return { sector: raw }

  const variant = await prisma.urbanizacion_variant.findUnique({
    where: { variant_name: trimmed }
  })
  let normalized = trimmed
  if (variant) {
    const group = await prisma.urbanizacion_group.findUnique({
      where: { group_id: variant.group_id },
      select: { canonical_name: true }
    })
    if (group) normalized = group.canonical_name
  }

  // Buscar community con ese nombre normalizado
  const community = await prisma.community.findFirst({
    where: { full_name: normalized },
    select: { community_id: true }
  })

  return { sector: normalized, community_id: community?.community_id }
}

const findOrCreateCommunity = async (
  communityIdRaw: unknown,
  communityName: string,
  communityNumber: string,
  shortName: string
): Promise<number | undefined> => {
  const cleanName = communityName.trim()
  const id = typeof communityIdRaw === "number" && !Number.isNaN(communityIdRaw)
    ? communityIdRaw
    : parseInt(String(communityIdRaw || "").trim(), 10)

  if (!Number.isNaN(id)) {
    const byId = await prisma.community.findUnique({ where: { community_id: id } })
    if (byId) return byId.community_id
  }

  if (cleanName) {
    const byName = await prisma.community.findFirst({ where: { full_name: cleanName } })
    if (byName) return byName.community_id

    const created = await prisma.community.create({
      data: {
        community_number: communityNumber.trim() || `import-${Date.now()}`,
        short_name: shortName.trim() || cleanName.slice(0, 100),
        full_name: cleanName,
        sector_id: await getOrCreateDefaultSector()
      }
    })
    return created.community_id
  }

  return undefined
}

export async function POST(request: Request) {
  try {
    const form = await request.formData()
    const auth = await requireActionToken(request, "bulkUpload")
    if ("error" in auth) return NextResponse.json({ error: auth.error }, { status: auth.status })

    const file = form.get("file") as File | null
    if (!file) return NextResponse.json({ error: "No se recibió archivo" }, { status: 400 })

    const buffer = Buffer.from(await file.arrayBuffer())
    const workbook = XLSX.read(buffer, { type: "buffer", cellDates: true })

    // Determinar hojas
    let sheetCitizens = workbook.Sheets["Ciudadanos"]
    const sheetServices = workbook.Sheets["Servicios"]
    const sheetPets = workbook.Sheets["Mascotas"]
    const sheetTags = workbook.Sheets["Etiquetas"]

    // Si no hay hoja "Ciudadanos", tomar la primera del archivo para retrocompatibilidad
    if (!sheetCitizens) {
      sheetCitizens = workbook.Sheets[workbook.SheetNames[0]]
    }

    if (!sheetCitizens) {
      return NextResponse.json({ error: "El archivo no contiene hojas válidas" }, { status: 400 })
    }

    const citizenRows = XLSX.utils.sheet_to_json<Row>(sheetCitizens, { defval: "" })

    let inserted = 0
    let skipped = 0
    let updated = 0 // Personas que ya existían pero tuvieron cambios (servicios, mascotas, etiquetas nuevas)
    const errors: string[] = []

    // Mapeo local de cédula -> citizen_id
    const cedulaToId: Record<string, number> = {}
    // Mapeo para saber si el ciudadano ya existía
    const alreadyExisted: Record<string, boolean> = {}
    // Para marcar quiénes tuvieron cambios
    const hadChanges: Set<string> = new Set()

    // 1. PROCESAR CIUDADANOS
    for (const r of citizenRows) {
      const first_name = String(getValue(r, ["first_name", "nombre", "nombres"]) ?? "").trim()
      const last_name = String(getValue(r, ["last_name", "apellido", "apellidos"]) ?? "").trim()
      const dniRaw = getValue(r, ["dni", "cedula", "cedula de identidad", "cedula_identidad"]) ?? ""
      const dni = String(dniRaw ?? "").trim()
      const sex = String(getValue(r, ["sex", "sexo"]) ?? "").trim()
      const birthdateRaw = getValue(r, ["birthdate", "fecha_nacimiento", "fecha de nacimiento"]) ?? ""
      const municipality = String(getValue(r, ["municipality", "municipio"]) ?? "").trim()
      const idCommunityRaw = getValue(r, ["id_community", "comunidad_id", "comunidad"]) ?? ""
      const id_community = typeof idCommunityRaw === "number"
        ? idCommunityRaw
        : parseInt(String(idCommunityRaw).trim(), 10)

      if (!first_name || !last_name || !dni || !sex || !birthdateRaw || !municipality) {
        skipped++
        errors.push(`Fila omitida por datos obligatorios faltantes. DNI: ${dniRaw}`)
        continue
      }

      const phone_number = String(getValue(r, ["phone_number", "telefono", "telefono_celular"]) ?? "").trim() || undefined
      const emailRaw = String(getValue(r, ["email", "correo", "correo_electronico"]) ?? "").trim()
      const email = emailRaw && !/^(no\s+tiene\s+correo|sin\s+correo|no\s+tiene\s+email|sin\s+email)$/i.test(emailRaw)
        ? emailRaw
        : undefined
      const occupation = String(getValue(r, ["occupation", "ocupacion"]) ?? "").trim() || undefined
      const polling_station = String(getValue(r, ["polling_station", "centro_votacion", "centro votacion", "centro de votacion", "centro de votación"]) ?? "").trim() || undefined
      const address = String(getValue(r, ["address", "direccion", "direccion exacta", "direccion_exacta"]) ?? "").trim() || undefined
      const rawSector = String(getValue(r, ["sector"]) ?? "").trim()
      const normalized = rawSector ? await normalizeUrbanizacion(rawSector) : { sector: undefined }
      const sector = normalized.sector

      // Leer campos de promotor y vip
      const promoter_name = String(getValue(r, ["promoter_name", "promotor", "promotor_name"]) ?? "").trim() || "Sin promotor asignado"
      const vipRaw = getValue(r, ["vip", "vip_status"])
      const vip = vipRaw === "Si" || vipRaw === "si" || vipRaw === "SI" || vipRaw === "true" || vipRaw === true

      // Leer campos de comunidad
      const community_name = String(getValue(r, ["community_name", "nombre_comunidad"]) ?? "").trim()
      const community_number = String(getValue(r, ["community_number", "numero_comunidad"]) ?? "").trim()
      const short_name = String(getValue(r, ["short_name", "nombre_corto"]) ?? "").trim()

      // Validar duplicado por dni
      const existing = await prisma.citizen.findUnique({ where: { dni } })
      if (existing) {
        cedulaToId[dni] = existing.citizen_id
        alreadyExisted[dni] = true
        continue // Se ignora la edición de sus datos básicos, pero se guarda en el mapeo para procesar hojas hijas
      }

      const parsedDate = parseExcelDate(birthdateRaw)
      if (!parsedDate) {
        skipped++
        errors.push(`Fecha de nacimiento inválida para DNI "${dni}"`)
        continue
      }

      // Resolver comunidad: preferir la del sector normalizado, luego buscar/crear
      const resolvedCommunityId = normalized.community_id
        || (!Number.isNaN(id_community)
          ? await findOrCreateCommunity(idCommunityRaw, community_name, community_number, short_name)
          : undefined)

      try {
        const created = await prisma.citizen.create({
          data: {
            first_name, last_name, dni, sex, municipality,
            id_community: resolvedCommunityId,
            birthdate: parsedDate,
            phone_number, email, occupation, polling_station, address, sector,
            promoter_name,
            vip,
            created_by: undefined
          }
        })
        cedulaToId[dni] = created.citizen_id
        alreadyExisted[dni] = false
        inserted++
      } catch (e) {
        skipped++
        errors.push(`Error al crear ciudadano con DNI "${dni}": ${(e as Error).message}`)
      }
    }

    // 2. PROCESAR SERVICIOS
    if (sheetServices) {
      const serviceRows = XLSX.utils.sheet_to_json<Row>(sheetServices, { defval: "" })
      for (const r of serviceRows) {
        const cedula = String(getValue(r, ["cedula", "dni"]) ?? "").trim()
        const service_name = String(getValue(r, ["service_name", "servicio"]) ?? "").trim()
        const event_name = String(getValue(r, ["event_name", "evento"]) ?? "").trim()
        const dateRaw = getValue(r, ["participation_date", "fecha"]) ?? ""
        const notes = String(getValue(r, ["notes", "notas"]) ?? "").trim() || undefined

        if (!cedula || !service_name || !event_name) continue

        const citizen_id = cedulaToId[cedula]
        if (!citizen_id) continue

        // Buscar o crear servicio
        let service = await prisma.service.findFirst({ where: { service_name } })
        if (!service) {
          service = await prisma.service.create({
            data: { service_name, description: "Creado desde importación masiva" }
          })
        }

        // Buscar o crear evento
        let event = await prisma.event.findFirst({ where: { event_name } })
        if (!event) {
          // Obtener id_community del ciudadano para asociar el evento
          const cit = await prisma.citizen.findUnique({ where: { citizen_id } })
          event = await prisma.event.create({
            data: {
              event_name,
              event_date: parseExcelDate(dateRaw) || new Date(),
              description: "Creado desde importación masiva",
              community_id: cit?.id_community || undefined
            }
          })
        }

        // Asegurar que el servicio está asignado al evento
        const eventServiceExists = await prisma.event_service.findUnique({
          where: { event_id_service_id: { event_id: event.event_id, service_id: service.service_id } }
        })
        if (!eventServiceExists) {
          await prisma.event_service.create({
            data: { event_id: event.event_id, service_id: service.service_id }
          }).catch(() => {})
        }

        const parsedDate = parseExcelDate(dateRaw) || new Date()

        // Verificar si la participación ya existe
        const participationExists = await prisma.citizen_service_participation.findUnique({
          where: {
            citizen_id_event_id_service_id: {
              citizen_id,
              event_id: event.event_id,
              service_id: service.service_id
            }
          }
        })

        if (!participationExists) {
          await prisma.citizen_service_participation.create({
            data: {
              citizen_id,
              event_id: event.event_id,
              service_id: service.service_id,
              participation_date: parsedDate,
              notes
            }
          })
          if (alreadyExisted[cedula]) {
            hadChanges.add(cedula)
          }
        }
      }
    }

    // 3. PROCESAR MASCOTAS
    if (sheetPets) {
      const petRows = XLSX.utils.sheet_to_json<Row>(sheetPets, { defval: "" })
      for (const r of petRows) {
        const cedula = String(getValue(r, ["cedula", "dni"]) ?? "").trim()
        const name = String(getValue(r, ["pet_name", "nombre"]) ?? "").trim()
        const species = String(getValue(r, ["species", "especie"]) ?? "").trim()
        const breed = String(getValue(r, ["breed", "raza"]) ?? "").trim() || undefined
        const dateRaw = getValue(r, ["birthdate", "fecha_nacimiento"]) ?? ""
        const sex = String(getValue(r, ["sex", "sexo"]) ?? "").trim() || undefined
        const vaccination_status = String(getValue(r, ["vaccination_status", "vacunas"]) ?? "").trim() || undefined
        const status = String(getValue(r, ["status", "estado"]) ?? "").trim() || undefined
        const description = String(getValue(r, ["description", "descripcion"]) ?? "").trim() || undefined
        const isMissingRaw = getValue(r, ["is_missing", "extraviado"])
        const is_missing = isMissingRaw === "Si" || isMissingRaw === "si" || isMissingRaw === "true" || isMissingRaw === true

        if (!cedula || !name || !species) continue

        const citizen_id = cedulaToId[cedula]
        if (!citizen_id) continue

        // Evitar duplicados por nombre y especie para el mismo ciudadano
        const petExists = await prisma.pet.findFirst({
          where: { citizen_id, name, species }
        })

        if (!petExists) {
          await prisma.pet.create({
            data: {
              citizen_id, name, species, breed,
              birthdate: parseExcelDate(dateRaw),
              sex, vaccination_status, status, description, is_missing
            }
          })
          if (alreadyExisted[cedula]) {
            hadChanges.add(cedula)
          }
        }
      }
    }

    // 4. PROCESAR ETIQUETAS
    if (sheetTags) {
      const tagRows = XLSX.utils.sheet_to_json<Row>(sheetTags, { defval: "" })
      for (const r of tagRows) {
        const cedula = String(getValue(r, ["cedula", "dni"]) ?? "").trim()
        const tag_name = String(getValue(r, ["tag_name", "etiqueta"]) ?? "").trim()

        if (!cedula || !tag_name) continue

        const citizen_id = cedulaToId[cedula]
        if (!citizen_id) continue

        // Buscar o crear etiqueta
        let tag = await prisma.tag.findUnique({ where: { tag_name } })
        if (!tag) {
          tag = await prisma.tag.create({ data: { tag_name } })
        }

        // Verificar relación
        const citizenTagExists = await prisma.citizen_tag.findUnique({
          where: { citizen_id_tag_id: { citizen_id, tag_id: tag.tag_id } }
        })

        if (!citizenTagExists) {
          await prisma.citizen_tag.create({
            data: { citizen_id, tag_id: tag.tag_id }
          })
          if (alreadyExisted[cedula]) {
            hadChanges.add(cedula)
          }
        }
      }
    }

    updated = hadChanges.size

    return NextResponse.json({
      ok: true,
      summary: {
        inserted,
        updated,
        skipped,
        errorsCount: errors.length
      },
      errors
    })
  } catch (error) {
    console.error("Bulk upload error:", error)
    return NextResponse.json({ error: (error as Error).message }, { status: 500 })
  }
}

export async function DELETE(request: Request) {
  const auth = await requireActionToken(request, "deleteAll", { adminOnly: true })
  if ("error" in auth) return NextResponse.json({ error: auth.error }, { status: auth.status })

  try {
    // Limpieza completa incluyendo participaciones y etiquetas
    await prisma.$transaction([
      prisma.citizen_service_participation.deleteMany({}),
      prisma.citizen_tag.deleteMany({}),
      prisma.citizen_event.deleteMany({}),
      prisma.pet.deleteMany({}),
      prisma.citizen.deleteMany({}),
    ])

    return NextResponse.json({
      ok: true,
      message: "Limpieza completa realizada exitosamente."
    })
  } catch (error) {
    return NextResponse.json({ error: (error as Error).message }, { status: 500 })
  }
}
