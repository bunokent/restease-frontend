import type { User } from "@/types/auth.types.ts"
import type { Pagination } from "./shared.types.ts"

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
  roles: Role["id"][]
  permissions: Permission["id"][]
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

  // relationships
  user?: User
}

export interface Role {
  id: number
  name: string
  display_name: string

  //relationships
  permissions?: Permission[]
}

export interface Permission {
  id: number
  name: string
}

/**
 *  =============== PAGINATION =======================
 */

export interface EmployeePagination extends Pagination {
  data: Employee[]
  stats: {
    total: number
    active: number
    resigned: number
    terminated: number
  }
}

export interface EmployeeRolePagination extends Pagination {
  data: Employee[]
  stats: {
    total: number
    multi_role: number
  }
}
