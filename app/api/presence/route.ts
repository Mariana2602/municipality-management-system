import { NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/app/api/auth/[...nextauth]/route"
import { getOnlineUsers, touchPresence } from "@/app/lib/presence"

export const runtime = "nodejs"

export async function GET() {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 })
  }

  const online = getOnlineUsers().map(({ userId, name, email, roleName, lastSeen }) => ({
    userId,
    name,
    email,
    roleName,
    lastSeen,
  }))

  return NextResponse.json(online)
}

export async function POST() {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 })
  }

  touchPresence({
    userId: String(session.user.id),
    name: String(session.user.name || session.user.email || "Usuario"),
    email: String(session.user.email || ""),
    roleName: String(session.user.role_name || "Usuario"),
  })

  return NextResponse.json({ ok: true })
}
