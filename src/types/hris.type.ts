import type { User, UserPermission } from "@/types/auth.types.ts"

/**
 *  =============== REQUESTS =======================
 */

export interface CreateEmployeeRequest {
  email: string
  f_name: string
  l_name: string
  m_name: string
  sex: string
  dob: string
  civil_status: string
  contact_number: string
  address: string
  roles: number[]
  permissions: number[]
}

export interface EditEmployeeRequest {
  email: string
  f_name: string
  l_name: string
  m_name: string
  sex: string
  dob: string
  civil_status: string
  employment_status: string
  contact_number: string
  address: string
}

export interface EditRoleRequest {
  roles: Role["id"][]
  permissions: Permission["id"][]
}

/**
 *  =============== BASE TYPE =======================
 */

export interface Employee {
  id: string
  user_id: string
  code: number
  status: string
  employment_status: string
  f_name: string
  l_name: string
  m_name: string
  sex: string
  dob: string
  civil_status: string
  contact_number: string
  address: string
}

export interface Role {
  id: number
  name: string
}

export interface Permission {
  id: number
  name: string
}

/**
 *  =============== EXTENDED TYPE =======================
 */
export interface EmployeeUser extends Employee {
  user: User
}

export interface RolePermission extends Role {
  permissions: Permission[]
}

export interface EmployeeRolePermission extends Employee {
  user: UserPermission
  roles: Role[]
}
