import { prisma } from "@/app/lib/db"
import { RolePatchSchema } from "@/app/lib/schemas/validations"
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

export async function DELETE( request: Request, 
  { params }: { params: Promise<{ id: string }>} ) {
  const { session, isAdmin } = await isAdminSession()
  if (!session) return NextResponse.json({ error: "No autorizado" }, { status: 401 })
  if (!isAdmin) return NextResponse.json({ error: "Prohibido" }, { status: 403 })

  try {
    const { id } = await params
    const idInt = parseInt(id);

    const eliminatedRole = await prisma.role.delete({
      where: { role_id: idInt }
    })

    return NextResponse.json({
      message: "Eliminated successful",
      role: eliminatedRole
    })

  } catch (error) {
    if (error instanceof Error) {
      console.log("Message error:", error.message)
    }
    return NextResponse.json({ error: "Internal server error."}, { status: 500 })
  }
}

export async function PATCH( request: Request,
  { params }: { params: Promise<{ id: string }>}
 ) {
  const { session, isAdmin } = await isAdminSession()
  if (!session) return NextResponse.json({ error: "No autorizado" }, { status: 401 })
  if (!isAdmin) return NextResponse.json({ error: "Prohibido" }, { status: 403 })

  try {
    const { id } = await params
    const idInt = parseInt(id);
    const body = await request.json()

    const validatedRole = RolePatchSchema.parse(body)

    const roleUpdate = await prisma.role.update({
      where: { role_id: idInt },
      data: validatedRole
    })

    return NextResponse.json({
      message: "Update successful",
      user: roleUpdate
    })

  } catch (error) {
    if (error instanceof Error) {
      console.log("Error message:", error.message)
    }
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}