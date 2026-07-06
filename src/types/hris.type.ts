import type { User } from "@/types/auth.types.ts"

type Sex = 'male' | 'female';
type CivilStatus = 'single' | 'married' |  'widowed' | 'separated';

export interface Employee {
  id: string;
  user_id: string;
  code: number;
  status: string;
  employment_status: string;
  f_name: string;
  l_name: string;
  m_name: string;
  sex: Sex;
  dob: string;
  civil_status: CivilStatus;
  contact_number: string;
  address: string;
}

export interface EmployeeInfo extends Employee {
  user: User;
}

export interface Role {
  id: number;
  name: string;
}

export interface Permission {
  id: number;
  name: string;
}

export interface RolePermission extends Role{
  permissions: Permission[]
}

export interface CreateEmployee {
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

export interface EditEmployee {
  email: string
  f_name: string
  l_name: string
  m_name: string
  sex: string
  dob: string
  civil_status: string
  employment_status: string;
  contact_number: string
  address: string
}


