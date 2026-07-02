import * as React from "react"
import type { Role } from "@/routes/roleroutes.ts"

export interface LoginUser {
  email: string;
  password: string;
  role: string;
}

export interface User {
  id: string;
  email: string;
  active_role: Role;
}

export interface AuthContextType {
  user: User | null;
  setUser: React.Dispatch<React.SetStateAction<User | null>>
  loading: boolean;
}

export interface ApiRole {
  id: number
  name: string
}

export interface SetupPassword {
  token: string;
  password: string;
  password_confirmation: string;
}
