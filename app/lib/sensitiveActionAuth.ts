import { encode, decode } from "next-auth/jwt"
import bcrypt from "bcrypt"
import { getServerSession, type Session } from "next-auth"
import { authOptions } from "@/app/api/auth/[...nextauth]/route"
import { prisma } from "@/app/lib/db"

type AuthFailure = { ok: false; status: number; error: string }
type AuthSuccess = { ok: true; session: Session }

export type SensitiveActionKind = "backup" | "deleteAll" | "bulkUpload"

const ACTION_LABELS: Record<SensitiveActionKind, string> = {
  backup: "respaldo",
  deleteAll: "borrado masivo",
  bulkUpload: "carga masiva",
}

const ACTION_TOKEN_MAX_AGE = 5 * 60

type ActionTokenPayload = {
  sub: string
  action: SensitiveActionKind
  kind: "sensitive_action"
}

function getJwtSecret() {
  const secret = process.env.NEXTAUTH_SECRET
  if (!secret?.trim()) {
    throw new Error("NEXTAUTH_SECRET no configurado")
  }
  return secret
}

export function isAdminUser(session: Session) {
  const roleName = String(session.user?.role_name || "").trim().toLowerCase()
  const roleId = Number(session.user?.role_id)
  return roleId === 1 || roleName === "administrador" || roleName === "admin" || roleName.includes("admin")
}

export function isSensitiveActionKind(value: unknown): value is SensitiveActionKind {
  return value === "backup" || value === "deleteAll" || value === "bulkUpload"
}

export async function requireAuthenticatedSession(): Promise<AuthSuccess | AuthFailure> {
  const session = await getServerSession(authOptions)
  if (!session) return { ok: false, status: 401, error: "No autorizado" }
  return { ok: true, session }
}

export async function requireAdminSession(): Promise<AuthSuccess | AuthFailure> {
  const auth = await requireAuthenticatedSession()
  if (!auth.ok) return auth
  if (!isAdminUser(auth.session)) return { ok: false, status: 403, error: "Prohibido" }
  return auth
}

export async function verifyActionCredentialPassword(
  action: SensitiveActionKind,
  password: unknown
): Promise<{ ok: true } | { ok: false; error: string }> {
  if (typeof password !== "string" || !password) {
    return { ok: false, error: "Contraseña de autorización requerida" }
  }

  const credential = await prisma.sensitive_action_credential.findUnique({
    where: { action },
    select: { password_hash: true },
  })

  if (!credential?.password_hash) {
    return {
      ok: false,
      error: `La clave de ${ACTION_LABELS[action]} no está configurada. Contacta al administrador.`,
    }
  }

  const matches = await bcrypt.compare(password, credential.password_hash)
  if (!matches) {
    return { ok: false, error: "Contraseña de autorización incorrecta" }
  }

  return { ok: true }
}

export async function createActionToken(userId: string, action: SensitiveActionKind) {
  return encode({
    token: {
      sub: userId,
      action,
      kind: "sensitive_action",
    } as unknown as import("next-auth/jwt").JWT,
    secret: getJwtSecret(),
    maxAge: ACTION_TOKEN_MAX_AGE,
  })
}

function getBearerToken(request: Request): string | null {
  const header = request.headers.get("authorization")
  if (!header?.startsWith("Bearer ")) return null
  const token = header.slice(7).trim()
  return token || null
}

export async function verifyActionToken(
  token: string,
  expectedAction: SensitiveActionKind,
  expectedUserId: string
): Promise<{ ok: true } | { ok: false; error: string }> {
  const payload = await decode({
    token,
    secret: getJwtSecret(),
  })

  if (!payload || payload.kind !== "sensitive_action") {
    return { ok: false, error: "Token inválido o expirado" }
  }

  if (payload.action !== expectedAction) {
    return { ok: false, error: `Token no válido para ${ACTION_LABELS[expectedAction]}` }
  }

  if (String(payload.sub) !== String(expectedUserId)) {
    return { ok: false, error: "Token no válido para este usuario" }
  }

  return { ok: true }
}

export async function requireActionToken(
  request: Request,
  action: SensitiveActionKind,
  options?: { adminOnly?: boolean }
): Promise<AuthSuccess | AuthFailure> {
  const auth = options?.adminOnly
    ? await requireAdminSession()
    : await requireAuthenticatedSession()
  if (!auth.ok) return auth

  const token = getBearerToken(request)
  if (!token) {
    return { ok: false, status: 403, error: "Token de autorización requerido" }
  }

  const tokenCheck = await verifyActionToken(token, action, auth.session.user.id)
  if ("error" in tokenCheck) {
    return { ok: false, status: 403, error: tokenCheck.error }
  }

  return auth
}

export async function authorizeSensitiveAction(
  action: SensitiveActionKind,
  password: unknown,
  options?: { adminOnly?: boolean }
): Promise<{ ok: true; token: string; expiresIn: number } | AuthFailure> {
  const auth = options?.adminOnly
    ? await requireAdminSession()
    : await requireAuthenticatedSession()
  if ("error" in auth) return auth

  const passwordCheck = await verifyActionCredentialPassword(action, password)
  if ("error" in passwordCheck) {
    return { ok: false, status: 403, error: passwordCheck.error }
  }

  const token = await createActionToken(auth.session.user.id, action)
  return { ok: true, token, expiresIn: ACTION_TOKEN_MAX_AGE }
}
