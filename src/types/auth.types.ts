import * as React from "react"
import type { Role } from "@/routes/roleroutes.ts"
import type { Permission } from "@/types/hris.type.ts"

export type TokenType = "forgot_password" | "setup"

export interface LoginUser {
  email: string
  password: string
  role: string
}

export interface User {
  id: string
  email: string
  active_role: Role
  email_verified_at: string
}

export interface UserPermission extends User {
  permissions: Permission[]
}

export interface AuthContextType {
  user: User | null
  setUser: React.Dispatch<React.SetStateAction<User | null>>
  loading: boolean
}

export interface ApiRole {
  id: number
  name: string
}

export interface UpdatePasswordForm {
  token: string
  token_type: TokenType
  password: string
  password_confirmation: string
}
