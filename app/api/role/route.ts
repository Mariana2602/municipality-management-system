import { Prisma } from "@/app/generated/prisma/client"
import { prisma } from "@/app/lib/db"
import { RoleSchema } from "@/app/lib/schemas/validations"
import { NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/app/api/auth/[...nextauth]/route"

const isAdminSession = async () => {
  const session = await getServerSession(authOptions)
  const roleName = String(session?.user?.role_name || "").trim().toLowerCase()
  const roleId = Number(session?.user?.role_id)
  const isAdmin = roleId === 1 || roleName === "administrador" || roleName === "admin" || roleName.includes("admin")
  return { session, isAdmin }
}

export async function GET( request: Request) {
  const { session, isAdmin } = await isAdminSession()
  if (!session) return NextResponse.json({ error: "No autorizado" }, { status: 401 })
  if (!isAdmin) return NextResponse.json({ error: "Prohibido" }, { status: 403 })

  const { searchParams } = new URL(request.url)

  const role_name = searchParams.get('role_name')
  const roleNameFilter: Prisma.roleWhereInput = {}

  if (role_name) {
    roleNameFilter.role_name = {
      contains: role_name,
      mode: 'insensitive'
    }
  }

  try {
    const role = await prisma.role.findMany({
      where: roleNameFilter
    })
    return NextResponse.json(role)

  } catch (error) {
    if (error instanceof Error) {
      console.log("Error message:", error.message)
    }
    return NextResponse.json({ error: "Error filtering roles" }, { status: 500 })
  }
}

export async function POST( request: Request ) {
  const { session, isAdmin } = await isAdminSession()
  if (!session) return NextResponse.json({ error: "No autorizado" }, { status: 401 })
  if (!isAdmin) return NextResponse.json({ error: "Prohibido" }, { status: 403 })

  try {
    const body = await request.json()
    const validatedRole = RoleSchema.parse(body)

    const roles = await prisma.role.create({
      data: validatedRole
    })

    return NextResponse.json(roles)
  } catch (error) {
    if (error instanceof Error) {
      console.log("Error message:", error.message)
    }
    return NextResponse.json({ error: "Error creating the role." }, { status:500 })
  }
}