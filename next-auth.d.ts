import { DefaultSession } from "next-auth"

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      role_id: number;
      role_name: string;
    } & DefaultSession["user"]
  }
  interface User {
    id: string;
    role_id: number;
    role_name: string;
    name: string;
    email: string;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id: string;
    role_id: number;
    role_name: string;
  }
}