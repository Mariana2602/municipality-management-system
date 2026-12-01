import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"
import { getToken } from "next-auth/jwt"

const restrictedPaths = [
	"/dashboard/users",
	"/dashboard/role",
	"/api/users",
	"/api/role",
	"/api/citizen/bulk",
]

export async function middleware(req: NextRequest) {
	const path = req.nextUrl.pathname
	const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET })

	const requiresAuth = path.startsWith("/dashboard") || path === "/" || restrictedPaths.some((p) => path.startsWith(p))
	if (!requiresAuth) return NextResponse.next()

	if (!token) {
		if (path.startsWith("/api/")) return NextResponse.json({ error: "No autorizado" }, { status: 401 })
		const loginUrl = req.nextUrl.clone()
		loginUrl.pathname = "/login"
		loginUrl.searchParams.set("callbackUrl", req.nextUrl.pathname)
		return NextResponse.redirect(loginUrl)
	}

	const roleName = String(token.role_name || "").trim().toLowerCase()
	const roleId = Number(token.role_id)
	const isAdmin = roleId === 1 || roleName === "administrador" || roleName === "admin" || roleName.includes("admin")

	if (restrictedPaths.some((p) => path.startsWith(p)) && !isAdmin) {
		if (path.startsWith("/api/")) return NextResponse.json({ error: "Prohibido" }, { status: 403 })
		const dashboardUrl = req.nextUrl.clone()
		dashboardUrl.pathname = "/dashboard"
		return NextResponse.redirect(dashboardUrl)
	}

	return NextResponse.next()
}

export const config = { matcher: ["/dashboard(.*)", "/", "/api/users(.*)", "/api/role(.*)", "/api/citizen/bulk(.*)"] }
    