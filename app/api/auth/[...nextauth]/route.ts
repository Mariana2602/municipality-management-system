import NextAuth from "next-auth"
import type { NextAuthOptions } from "next-auth"
import CredentialsProvider from "next-auth/providers/credentials"
import bcrypt from "bcrypt"
import { prisma } from "@/app/lib/db"

export const authOptions: NextAuthOptions = {
  secret: process.env.NEXTAUTH_SECRET,
  providers: [
    CredentialsProvider({
      name: "Credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" }
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) throw new Error("Email and password are required")
        const userFound = await prisma.user.findFirst({
          where: {
            email: credentials.email,
          },
          include: { role: true }
        })
        if (!userFound) throw new Error("No user found with the email")

        if (userFound.is_active === false) {
          throw new Error("Usuario inactivo")
        }

        const matchPassword = await bcrypt.compare(credentials.password, userFound.password)
        if (!matchPassword) throw new Error("Incorrect password")
        return {
          id: userFound.user_id.toString(),
          email: userFound.email,
          name: `${userFound.first_name} ${userFound.last_name}`,
          role_id: userFound.role.role_id,
          role_name: userFound.role.role_name
        }
      }
    })
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id
        token.role_id = user.role_id
        token.role_name = user.role_name
      }
      return token
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = String(token.id)
        session.user.role_id = token.role_id as number
        session.user.role_name = token.role_name as string
      }
      return session
    }
  },
  pages: {
    signIn: '/login'
  }
} as const satisfies NextAuthOptions

const handler = NextAuth(authOptions)
export { handler as GET, handler as POST }
