import { z } from "zod"

const UserSchema = z.object({
  email: z.email(),
  password: z.string().min(6),
  first_name: z.string().min(2),
  last_name: z.string().min(2),
  role_id: z.number().int().positive(),
  created_by: z.number().int().positive().optional(), 
  is_active: z.boolean().optional().default(true)
})

export const RoleSchema = z.object({
  role_name: z.string().min(3),
  description: z.string().min(6)
})

export const PetSchema = z.object({
  name: z.string().min(2),
  species: z.string().min(3),
  breed: z.string().min(3),
  birthdate: z.coerce.date()
    .min(new Date("1900-01-01"), { message: "La fecha no puede ser antes de 1900" })
    .max(new Date(), { message: "La fecha no puede ser futura" }),
  sex: z.enum(["Macho", "Hembra"]),
  vaccination_status: z.enum(["Al día", "No vacunado", "Parcialmente vacunado"]),
  qr_card: z.string().optional(),
  description: z.string().min(10).optional(),
  status: z.enum(["Activo", "Inactivo", "Adoptado"]),
  is_missing: z.boolean().optional().default(false),
  citizen_id: z.number().int().positive()
})

export const CitizenSchema = z.object({
  first_name: z.string().min(2),
  last_name: z.string().optional().default(""),
  dni: z.string().min(1),
  sex: z.enum(["Masculino", "Femenino", "Otro"]),
  birthdate: z.coerce.date()
    .min(new Date("1900-01-01"), { message: "La fecha no puede ser antes de 1900" })
    .max(new Date(), { message: "La fecha no puede ser futura" }),
  phone_number: z.string().min(7).max(15),
  email: z.string().email().optional().or(z.literal("")),
  occupation: z.string().min(2),
  polling_station: z.string().min(2),
  municipality: z.string().min(2),
  sector: z.string().min(2),
  address: z.string().min(5),
  id_community: z.number().int().positive(),
  promoter_name: z.string().min(2).optional(),
  vip: z.boolean().optional().default(false)
})

export const EventSchema = z.object({
  event_name: z.string().min(3),
  event_date: z.coerce.date()
    .min(new Date("1900-01-01"), { message: "La fecha no puede ser antes de 1900" }),
  event_type: z.enum(["micro", "macro"]).optional(),
  description: z.string().optional(),
  community_id: z.number().int().positive().optional(),
  promoter_id: z.number().int().positive().optional()
})

export const EventServiceSchema = z.object({
  event_id: z.number().int().positive(),
  service_id: z.number().int().positive(),
  notes: z.string().min(5).optional()
})

export const CitizenEventSchema = z.object({
  citizen_id: z.number().int().positive(),
  event_id: z.number().int().positive(),
  participation_date: z.coerce.date().min(new Date("1900-01-01"), { message: "La fecha no puede ser antes de 1900" }).optional(),
  notes: z.string().min(5).optional()
})

export const CitizenServiceParticipationSchema = z.object({
  citizen_id: z.number().int().positive(),
  event_id: z.number().int().positive(),
  service_id: z.number().int().positive(),
  participation_date: z.coerce.date().min(new Date("1900-01-01"), { message: "La fecha no puede ser antes de 1900" }).optional(),
  notes: z.string().min(5).optional()
})

export const ServiceSchema = z.object({
  service_name: z.string().min(3),
  description: z.string().optional(),
  promoter_id: z.number().int().positive().optional()
})

const OptionalLocationIdSchema = z.preprocess((value) => {
  if (value === "" || value === undefined) return undefined
  if (value === null) return null
  if (typeof value === "string") {
    const trimmed = value.trim()
    if (!trimmed) return undefined
    const parsed = Number(trimmed)
    return Number.isNaN(parsed) ? value : parsed
  }
  return value
}, z.number().int().positive().nullable().optional())

export const CommunitySchema = z.object({
  community_number: z.string().min(1),
  short_name: z.string().min(2),
  full_name: z.string().min(5),
  location_id: OptionalLocationIdSchema,
  sector_id: z.number().int().positive(),
  google_maps_link: z.string().url("Debe ser un enlace válido").optional().or(z.literal(""))
})

export const SectorSchema = z.object({
  name: z.string().min(2)
})

export const LocationSchema = z.object({
  location_name: z.string().min(3),
  google_maps_link: z.string().url("Debe ser un enlace de Google Maps válido"),
  address: z.string().optional(),
  classification_id: z.number().int().positive().optional(),
  community_id: z.number().int().positive().optional(),
  latitude: z.number().optional(),
  longitude: z.number().optional()
})

export const LocationClassificationSchema = z.object({
  name: z.string().min(2)
})

export const UserCreateManySchema = z.array(UserSchema)

export const UserPatchSchema = UserSchema.partial()
export const RolePatchSchema = RoleSchema.partial()
export const PetPatchSchema = PetSchema.partial()
export const CitizenPatchSchema = CitizenSchema.partial()
export const EventPatchSchema = EventSchema.partial()
export const EventServicePatchSchema = EventServiceSchema.partial()
export const CitizenEventPatchSchema = CitizenEventSchema.partial()
export const CitizenServiceParticipationPatchSchema = CitizenServiceParticipationSchema.partial()
export const ServicePatchSchema = ServiceSchema.partial()
export const CommunityPatchSchema = CommunitySchema.partial()
export const LocationPatchSchema = LocationSchema.partial()
export const LocationClassificationPatchSchema = LocationClassificationSchema.partial()
export const SectorPatchSchema = SectorSchema.partial()
