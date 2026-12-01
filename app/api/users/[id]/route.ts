'use server'

import { Prisma } from "@/app/generated/prisma/client"
import { prisma } from "@/app/lib/db"
import { UserPatchSchema } from "@/app/lib/schemas/validations"
import { NextResponse } from "next/server"
import { hashSync } from "bcrypt"
import { getServerSession } from "next-auth"
import { authOptions } from "@/app/api/auth/[...nextauth]/route"

const isAdminSession = async () => {
  const session = await getServerSession(authOptions)
  const roleName = String(session?.user?.role_name || "").trim().toLowerCase()
  const roleId = Number(session?.user?.role_id)
  const isAdmin = roleId === 1 || roleName === "administrador" || roleName === "admin" || roleName.includes("admin")
  return { session, isAdmin }
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { session, isAdmin } = await isAdminSession()
  if (!session) return NextResponse.json({ error: "No autorizado" }, { status: 401 })
  if (!isAdmin) return NextResponse.json({ error: "Prohibido" }, { status: 403 })

  try {
    const { id } = await params
    const userId = Number(id)
    if (Number.isNaN(userId)) {
      return NextResponse.json({ error: "Invalid ID provided" }, { status: 400 })
    }

    const user = await prisma.user.findUnique({
      where: { user_id: userId },
      include: { role: true, creator: true, updater: true }
    })

    if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 })

    return NextResponse.json({
      ...user,
      role: user.role?.role_name ?? null,
      created_by: user.creator ? `${user.creator.first_name} ${user.creator.last_name}` : null,
      updated_by: user.updater ? `${user.updater.first_name} ${user.updater.last_name}` : null,
      creator: undefined,
      updater: undefined,
    })
  } catch (error) {
    if (error instanceof Error) console.error("Message error:", error.message)
    return NextResponse.json({ error: "Internal server error." }, { status: 500 })
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { session, isAdmin } = await isAdminSession()
  if (!session) return NextResponse.json({ error: "No autorizado" }, { status: 401 })
  if (!isAdmin) return NextResponse.json({ error: "Prohibido" }, { status: 403 })

  try {
    const { id } = await params
    const userId = Number(id)
    if (Number.isNaN(userId)) {
      return NextResponse.json({ error: "Invalid ID provided" }, { status: 400 })
    }

    const body = await request.json()
    const validatedData = UserPatchSchema.parse(body)
    const { role_id, password, ...rest } = validatedData

    const data: Prisma.UserUpdateInput = {
      ...rest,
    }

    if (password) {
      data.password = hashSync(password, 10)
    }

    if (role_id !== undefined) {
      data.role = { connect: { role_id } }
    }

    const userUpdate = await prisma.user.update({
      where: { user_id: userId },
      data,
      include: { role: true }
    })

    return NextResponse.json({
      message: "Update successful",
      user: {
        ...userUpdate,
        role: userUpdate.role?.role_name ?? null,
      }
    })

  } catch (error) {
    if (error instanceof Error) {
      console.log("Message error:", error.message)
    }
    return NextResponse.json({ error: "Internal server error."}, { status: 500 })
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { session, isAdmin } = await isAdminSession()
  if (!session) return NextResponse.json({ error: "No autorizado" }, { status: 401 })
  if (!isAdmin) return NextResponse.json({ error: "Prohibido" }, { status: 403 })

  try {
    const { id } = await params
    const userId = Number(id)
    if (Number.isNaN(userId)) {
      return NextResponse.json({ error: "Invalid ID provided" }, { status: 400 })
    }

    await prisma.user.delete({ where: { user_id: userId } })

    return NextResponse.json({ message: "User deleted successfully" })
  } catch (error) {
    if (error instanceof Error) {
      console.log("Message error:", error.message)
    }
    return NextResponse.json({ error: "Internal server error."}, { status: 500 })
  }
}