import * as React from "react"
import type { RoleName } from "@/routes/roleroutes.ts"
import type { Employee, Permission, Role } from "@/types/hris.type.ts"
import type { Client } from "@/types/plan.type.ts"

export type TokenType = "forgot_password" | "setup"

export interface LoginUser {
  email: string
  password: string
}

export interface User {
  id: string
  email: string
  active_role: RoleName
  active_role_display: string
  email_verified_at: string

  // relationships
  permissions?: Permission[]
  roles?: Role[]
  employee?: Employee
  client?: Client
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

export interface ChangePasswordForm {
  current_password: string
  password: string
  password_confirmation: string
}
