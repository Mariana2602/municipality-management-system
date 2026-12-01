import "dotenv/config"
import { PrismaPg } from "@prisma/adapter-pg"
import { PrismaClient } from "../app/generated/prisma/client"
import { hashSync } from "bcrypt"

const connectionString = `${process.env.DATABASE_URL}`
const adapter = new PrismaPg({ connectionString })
const prisma = new PrismaClient({ adapter })

const ADMIN_ROLE_NAME = "Administrador"
const OPERATOR_ROLE_NAME = "Operador"

const ADMIN_USER = {
  first_name: process.env.SEED_ADMIN_FIRST_NAME ?? "Admin",
  last_name: process.env.SEED_ADMIN_LAST_NAME ?? "Principal",
  email: process.env.SEED_ADMIN_EMAIL ?? "admin@gmail.com",
  password: process.env.SEED_ADMIN_PASSWORD ?? "admin123",
}

const SENSITIVE_ACTION_CREDENTIALS = [
  { action: "backup", envKey: "SEED_SENSITIVE_BACKUP_PASSWORD" },
  { action: "bulkUpload", envKey: "SEED_SENSITIVE_BULK_UPLOAD_PASSWORD" },
  { action: "deleteAll", envKey: "SEED_SENSITIVE_DELETE_ALL_PASSWORD" },
] as const

async function upsertRole(role_name: string, description: string) {
  const existing = await prisma.role.findFirst({
    where: { role_name },
  })

  if (existing) {
    return prisma.role.update({
      where: { role_id: existing.role_id },
      data: { description },
    })
  }

  return prisma.role.create({
    data: { role_name, description },
  })
}

async function main() {
  const adminRole = await upsertRole(ADMIN_ROLE_NAME, "Administrador del sistema con acceso completo")

  await upsertRole(OPERATOR_ROLE_NAME, "Operador con permisos limitados para tareas específicas")

  await prisma.user.upsert({
    where: { email: ADMIN_USER.email },
    update: {
      first_name: ADMIN_USER.first_name,
      last_name: ADMIN_USER.last_name,
      password: hashSync(ADMIN_USER.password, 10),
      is_active: true,
      role_id: adminRole.role_id,
      updated_by: null,
      created_by: null,
    },
    create: {
      first_name: ADMIN_USER.first_name,
      last_name: ADMIN_USER.last_name,
      email: ADMIN_USER.email,
      password: hashSync(ADMIN_USER.password, 10),
      is_active: true,
      role_id: adminRole.role_id,
      updated_by: null,
      created_by: null,
    },
  })

  for (const { action, envKey } of SENSITIVE_ACTION_CREDENTIALS) {
    const password = process.env[envKey]?.trim()
    if (!password) {
      console.warn(`[seed] Omitiendo ${action}: ${envKey} no definida`)
      continue
    }

    await prisma.sensitive_action_credential.upsert({
      where: { action },
      create: {
        action,
        password_hash: hashSync(password, 10),
      },
      update: {
        password_hash: hashSync(password, 10),
      },
    })
  }
}

main()
  .then(async () => {
    await prisma.$disconnect()
  })
  .catch(async (error) => {
    console.error(error)
    await prisma.$disconnect()
    process.exit(1)
  })
