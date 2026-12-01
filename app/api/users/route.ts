'use server'

import { Prisma } from "@/app/generated/prisma/client"
import { prisma } from "@/app/lib/db"
import { UserCreateManySchema } from "@/app/lib/schemas/validations"
import { hashSync } from "bcrypt"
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

export async function GET(request: Request) {
  const { session, isAdmin } = await isAdminSession()
  if (!session) return NextResponse.json({ error: "No autorizado" }, { status: 401 })
  if (!isAdmin) return NextResponse.json({ error: "Prohibido" }, { status: 403 })

  const { searchParams } = new URL(request.url)
  const params = Object.fromEntries(searchParams.entries());
  const usersFilter: Prisma.UserWhereInput = {};

  Object.entries(params).forEach(([key, value]) => {
    if (!value) return

    if (key === 'role_id') {
      usersFilter.role_id = parseInt(value);
    } else if (key === 'is_active') {
      usersFilter.is_active = value === 'true';
    } else if (['first_name', 'last_name', 'email'].includes(key)) {
      const field = key as keyof Pick<Prisma.UserWhereInput, 'first_name' | 'last_name' | 'email'>
      usersFilter[field] = {
        contains: value,
        mode: 'insensitive'
      }
    }
  })

  try {
    const usuarios = await prisma.user.findMany({
      where: usersFilter,
      include: {
        role: true,
        creator: true,
        updater: true
      }
    })

    const response = usuarios.map(user => ({
      ...user,
      role: user.role.role_name,
      created_by: user.creator ? `${user.creator.first_name} ${user.creator.last_name}` : null,
      updated_by: user.updater ? `${user.updater.first_name} ${user.updater.last_name}` : null,
      creator: undefined,
      updater: undefined,
    }))

    return NextResponse.json(response)
  } catch (error) {
    if (error instanceof Error) {
      console.error("Error message:", error.message);
    }
    return NextResponse.json({ error: "Error filtering users" }, { status: 500 })
  }
}

export async function POST( request: Request ) {
  const { session, isAdmin } = await isAdminSession()
  if (!session) return NextResponse.json({ error: "No autorizado" }, { status: 401 })
  if (!isAdmin) return NextResponse.json({ error: "Prohibido" }, { status: 403 })

  try {
    const body = await request.json()
    const validatedData = UserCreateManySchema.parse(body)

    const usersEmails = validatedData.map(user => user.email)
    const existingUsers = await prisma.user.findMany({
      where: { email: { in: usersEmails } },
      select: { email: true }
    })
    const existingEmails = existingUsers.map(emails => emails.email)

    const usersToCreate = validatedData.filter(emails => !existingEmails.includes(emails.email))

    if (usersToCreate.length === 0) {
      return NextResponse.json({ error: "All emails are already registered" }, { status: 400 })
    }

    const result = await prisma.user.createMany({
      data: usersToCreate.map(users => ({
        ...users,
        password: hashSync(users.password, 10),
        updated_by: null,
        created_by: null
      }))
    })

    return NextResponse.json({ 
      message: "Process completed", 
      created: result.count,
      skipped: existingEmails.length 
    })

  } catch (error) {
    if (error instanceof Error) {
      console.error("Error message:", error.message);
    }
    return NextResponse.json({ error: "Error fetching users" }, { status: 500 })
  }
}

export async function DELETE(request: Request) {
  const { session, isAdmin } = await isAdminSession()
  if (!session) return NextResponse.json({ error: "No autorizado" }, { status: 401 })
  if (!isAdmin) return NextResponse.json({ error: "Prohibido" }, { status: 403 })

  try {
    const body = await request.json()
    const { list_id } = body

    if (!Array.isArray(list_id) || list_id.length === 0) {
      return NextResponse.json({ error: "No valid IDs provided" }, { status: 400 })
    }

    const resultado = await prisma.user.deleteMany({
      where: {
        user_id: {
          in: list_id.map(id => parseInt(id.toString()))
        }
      }
    })

    return NextResponse.json({
      message: `Users deleted successfully`,
      count: resultado.count
    })

  } catch (error) {
    console.error("Delete Error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
