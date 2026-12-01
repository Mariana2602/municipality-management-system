import { NextResponse } from "next/server"
import {
  authorizeSensitiveAction,
  isSensitiveActionKind,
} from "@/app/lib/sensitiveActionAuth"

export const runtime = "nodejs"

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}))
    const { action, password } = body

    if (!isSensitiveActionKind(action)) {
      return NextResponse.json({ error: "Acción no válida" }, { status: 400 })
    }

    const auth = await authorizeSensitiveAction(action, password, {
      adminOnly: action === "deleteAll",
    })

    if ("error" in auth) {
      return NextResponse.json({ error: auth.error }, { status: auth.status })
    }

    return NextResponse.json({
      token: auth.token,
      expiresIn: auth.expiresIn,
    })
  } catch (error) {
    console.error("Error authorizing sensitive action:", error)
    return NextResponse.json({ error: "No se pudo autorizar la operación" }, { status: 500 })
  }
}
