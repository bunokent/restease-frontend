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
 *  =============== PAY RATES =======================
 */

export interface CreatePayRateRequest {
  role_id: number
  day_rate: string | number
  night_rate?: string | number | null
  effective_from: string
  effective_to?: string | null
}

export interface EditPayRateRequest {
  role_id: number
  day_rate: string | number
  night_rate?: string | number | null
  effective_from: string
  effective_to?: string | null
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

export interface PayRateRole {
  id: number
  name: string
  display_name: string
}

export interface PayRate {
  id: string
  role_id: number
  day_rate: string
  night_rate: string | null
  effective_from: string
  effective_to: string | null
  created_at: string
  updated_at: string

  // relationships
  role?: PayRateRole
  created_by?: Employee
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

export interface PayRateIndex {
  pay_rates: PayRate[]
  roles: PayRateRole[]
}

/**
 *  =============== PAYROLL =======================
 */

export interface GeneratePayrollRequest {
  role_id: number
  week_start: string
}

/**
 * A single deduction or bonus line item on a payroll. Deductions are subtracted
 * from the gross pay and bonuses are added back, which is why net pay is
 * gross − deductions + bonuses.
 */
export interface PayrollAdjustment {
  id: string
  payroll_id: string
  note: string
  amount: string
  created_at?: string
  updated_at?: string
}

/**
 * One row as edited in the deduction/bonus dialog. An existing row keeps its id
 * so it is updated in place; a new row has no id and is created on save.
 */
export interface PayrollAdjustmentInput {
  id?: string | null
  note: string
  amount: number
}

export interface UpdatePayrollDeductionsRequest {
  deductions: PayrollAdjustmentInput[]
}

export interface UpdatePayrollBonusesRequest {
  bonuses: PayrollAdjustmentInput[]
}

export interface CreatePayrollPaymentRequest {
  type: "cash" | "cheque"
  amount: string | number
  paid_at?: string | null
  invoice_number?: string | null
  cheque_number?: string | null
  bank_name?: string | null
  account_number?: string | null
  cheque_date?: string | null
  remarks?: string | null
}

export interface PayrollPeriod {
  id: string
  start_date: string
  end_date: string
  status: string // open, closed
  closed_at: string | null
  created_at?: string
  updated_at?: string
}

export interface PayrollItem {
  id: string
  payroll_id: string
  source_type: string
  source_id: string
  role_id: number
  rate_type: string // day, night, flat
  rate: string
  amount: string

  // relationships
  role?: PayRateRole
  source?: PayrollItemSource
}

/**
 * The task behind a payroll item: a body retrieval (drivers) or a manufactured
 * casket (carpenters, painters, designers). Only the fields of the matching
 * source type are present.
 */
export interface PayrollItemSource {
  id: string

  // Body retrieval tasks (driver)
  hospital_or_morgue?: string | null
  retrieved_at?: string | null
  arrived_at?: string | null

  // Manufactured casket tasks (carpenter, painter, designer)
  serial_num?: string
  carpented?: string | null
  painted?: string | null
  designed?: string | null
}

export interface PayrollPayment {
  id: string
  payroll_id: string
  type: string // cash, cheque
  amount: string
  paid_at: string
  invoice_number: string | null
  cheque_number: string | null
  bank_name: string | null
  account_number: string | null
  cheque_date: string | null
  remarks: string | null
  created_at?: string
  updated_at?: string

  // relationships — the employee who recorded the payment (expanded on the
  // details endpoint, a raw id on the index endpoint).
  created_by?: Employee | string | null
}

export interface Payroll {
  id: string
  payroll_period_id: string
  employee_id: string
  role_id: number
  task_count: number
  gross_amount: string
  total_deductions: string
  total_bonuses: string
  net_amount: string
  status: string // draft, finalized, paid, void
  created_at?: string
  updated_at?: string

  // relationships
  employee?: Employee
  role?: PayRateRole
  payroll_period?: PayrollPeriod
  payroll_items?: PayrollItem[]
  payments?: PayrollPayment[]
  deductions?: PayrollAdjustment[]
  bonuses?: PayrollAdjustment[]
}

export interface PayrollIndex {
  roles: PayRateRole[]
  periods: PayrollPeriod[]
  period: PayrollPeriod | null
  payrolls: Payroll[]
}
