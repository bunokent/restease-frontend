import type { User } from "@/types/auth.types.ts"
import type { CashDisbursementRequest, PaymentMethod } from "./requisition.type.ts"
import type { Pagination } from "./shared.types.ts"

/**
 *  =============== REQUESTS =======================
 */

export interface EducationalBackgroundInput {
  id?: number
  highest_attainment: string
  degree_or_program?: string
  field_of_study?: string
  strand?: string
  institution?: string
  start_year?: number | string | null
  end_year?: number | string | null
  honors?: string
}

export interface CertificateInput {
  id?: number
  certificate_name: string
  issuing_organization: string
  date_issued?: string | null
  expiry_date?: string | null
  credential_id?: string
}

export interface ReferralInput {
  id?: number
  type: "internal" | "external" | ""
  referred_employee_id?: string | null
  referral_name?: string
  referral_contact_number?: string
}

export interface EmployeeReferral {
  id: number
  type: "internal" | "external"
  referred_employee_id: string | null
  referral_name: string | null
  referral_contact_number: string | null
  referred_employee?: {
    id: string
    code: string
    f_name: string
    l_name: string
    m_name: string | null
  } | null
}

/**
 * The rows returned by the API for the three qualification tables.
 */
export interface EducationalBackground {
  id: number
  employee_id: string
  highest_attainment: string
  degree_or_program?: string | null
  field_of_study?: string | null
  strand?: string | null
  institution?: string | null
  start_year?: number | null
  end_year?: number | null
  honors?: string | null
  created_at?: string
  updated_at?: string
}

export interface Certificate {
  id: number
  employee_id: string
  certificate_name: string
  issuing_organization: string
  date_issued?: string | null
  expiry_date?: string | null
  credential_id?: string | null
  created_at?: string
  updated_at?: string
}

export interface LicenseInput {
  id?: number
  license_name: string
  issuing_authority: string
  license_number: string
  date_issued?: string | null
  expiry_date?: string | null
  status?: string
}

export interface ReferralInput {
  id?: number
  type: "internal" | "external" | ""
  referred_employee_id?: string | null
  referral_name?: string
  referral_contact_number?: string
}

export interface EmployeeReferral {
  id: number
  type: "internal" | "external"
  referred_employee_id: string | null
  referral_name: string | null
  referral_contact_number: string | null
  referred_employee?: {
    id: string
    code: string
    f_name: string
    l_name: string
    m_name: string | null
  } | null
}

export interface License {
  id: number
  employee_id: string
  license_name: string
  issuing_authority: string
  license_number: string
  date_issued?: string | null
  expiry_date?: string | null
  status?: string
  created_at?: string
  updated_at?: string
}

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
  /** Base64 PNG data URL captured on the signature pad (nullable). */
  signature?: string | null
  roles: Role["id"][]
  permissions: Permission["id"][]
  educational_background?: EducationalBackgroundInput
  certificates?: CertificateInput[]
  licenses?: LicenseInput[]
  referrals?: ReferralInput[]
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
  signature?: string | null
  educational_background?: EducationalBackgroundInput | null
  certificates?: CertificateInput[]
  licenses?: LicenseInput[]
  referrals?: ReferralInput[]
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
  /** Set for manufacturing roles — the casket the rate applies to. */
  casket_id?: number | null
  day_rate: string | number
  night_rate?: string | number | null
  effective_from: string
  effective_to?: string | null
}

export interface EditPayRateRequest {
  role_id: number
  casket_id?: number | null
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
  code: string
  employment_status: string
  f_name: string
  l_name: string
  m_name: string
  sex: string
  dob: string
  civil_status: string
  contact_number: string
  address: string
  signature?: string | null

  // relationships
  user?: User
  educational_background?: EducationalBackground
  certificates?: Certificate[]
  licenses?: License[]
  referrals?: EmployeeReferral[]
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

/**
 * A manufactured casket, listed on the pay rates page so each one can carry
 * its own manufacturing rates.
 */
export interface PayRateCasket {
  id: number
  name: string
  type: string
  color: string
  size: string
  price: number
}

export interface PayRate {
  id: string
  role_id: number
  /** The casket a manufacturing rate is tied to (null for role-wide rates). */
  casket_id: number | null
  day_rate: string
  night_rate: string | null
  effective_from: string
  effective_to: string | null
  created_at: string
  updated_at: string

  // relationships
  role?: PayRateRole
  casket?: PayRateCasket | null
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
  roles?: Role[]
}

export interface EmployeeRolePagination extends Pagination {
  data: Employee[]
  stats: {
    total: number
    multi_role: number
  }
  roles?: Role[]
}

export interface PayRateIndex {
  pay_rates: PayRate[]
  roles: PayRateRole[]
  /** Manufactured (non-purchasable) caskets that carry their own rates. */
  caskets?: PayRateCasket[]
}

/**
 *  =============== PAYROLL =======================
 */

/**
 * Global payroll settings (singleton row). The night window decides which
 * task timestamps are priced at the night rate — it may span midnight,
 * e.g. the default 18:00 → 01:00.
 */
export interface PayrollSetting {
  id: number
  night_starts: string // "HH:mm"
  night_ends: string // "HH:mm"
}

export interface UpdatePayrollSettingsRequest {
  night_starts: string
  night_ends: string
}

/**
 * Generates the draft payslips of every payroll role that has an active pay
 * rate over the given period.
 */
export interface GeneratePayrollRequest {
  start_date: string
  end_date: string
}

/**
 * A payroll role that has no active pay rate covering the period. It cannot
 * be priced, so no payslip is generated for it.
 */
export interface PayrollRoleWithoutRate {
  id: number
  name: string
  display_name: string
}

/**
 * A single deduction line item on a payslip. Deductions are subtracted from
 * the gross pay, so net pay is gross − deductions.
 */
export interface PayrollAdjustment {
  id: string
  payroll_id: string
  name: string
  amount: string
  created_at?: string
  updated_at?: string
}

/**
 * One row as edited in the deduction dialog. An existing row keeps its id
 * so it is updated in place; a new row has no id and is created on save.
 */
export interface PayrollAdjustmentInput {
  id?: string | null
  name: string
  amount: number
}

export interface UpdatePayrollDeductionsRequest {
  deductions: PayrollAdjustmentInput[]
}

/**
 * A payroll period covers a date range for a single role, so each role runs
 * its own payroll window independently.
 */
export interface PayrollPeriod {
  id: string
  start_date: string
  end_date: string
  status: string // open, closed
  closed_at: string | null
  created_at?: string
  updated_at?: string
  /**
   * Released cash still on hand across every disbursed request for the period.
   * Present on the payslip detail payload.
   */
  disbursement_available_balance?: number

  // relationships
  role?: PayRateRole
}

export interface PayslipItem {
  id: string
  payslip_id: string
  source_type: string
  source_id: string
  role_id: number
  rate_type: string // day, night, flat
  rate: string
  /**
   * Hours worked, for hourly roles (drivers): the span from retrieved_at to
   * arrived_at. Per-task roles (manufacturing) leave this null and are paid
   * one flat rate per finished task.
   */
  hours_worked?: string | null
  amount: string

  // relationships
  role?: PayRateRole
  source?: PayslipItemSource
}

/**
 * The task behind a payslip item: a body retrieval (drivers) or a manufactured
 * casket (carpenters, painters, designers). Only the fields of the matching
 * source type are present.
 */
/** The casket behind a manufacturing task (priced at its own pay rate). */
export interface PayslipItemCasket {
  id: number
  type: string
  color: string
  size: string
}

export interface PayslipItemSource {
  id: string

  // Body retrieval tasks (driver)
  hospital_or_morgue?: string | null
  retrieved_at?: string | null
  arrived_at?: string | null

  // Interment assignment tasks (driver)
  picked_up_at?: string | null
  completed_at?: string | null
  funeral_case?: { id?: string; case_number?: string } | null

  // Manufactured casket tasks (carpenter, painter, designer)
  serial_num?: string
  carpented?: string | null
  painted?: string | null
  designed?: string | null
  casket_request?: { casket?: PayslipItemCasket | null } | null
}

export interface Payslip {
  id: string
  payroll_period_id: string
  employee_id: string
  role_id?: number
  task_count: number
  gross_amount: string
  total_deductions: string
  net_amount: string
  status: string // draft, finalized, received, void
  payslip_number: string | null // PYN-YYYY-000001, assigned on finalize
  received_at: string | null // YYYY-MM-DD, set when marked as received
  created_at?: string
  updated_at?: string

  // relationships
  employee?: Employee
  payroll_period?: PayrollPeriod
  role?: PayRateRole
  payslip_items?: PayslipItem[]
  deductions?: PayrollAdjustment[]
}

export interface PayslipIndex {
  roles: PayRateRole[]
  periods: PayrollPeriod[]
  period: PayrollPeriod | null
  payslips: Payslip[]
}

export interface PayrollPeriodWithCount extends PayrollPeriod {
  payslips_count?: number
}

export interface PayrollPeriodsPagination extends Pagination {
  data: PayrollPeriodWithCount[]
  stats?: {
    total: number
    open: number
    closed: number
  }
}

export interface PayrollPeriodDetails {
  period: PayrollPeriod
  payslips: Payslip[]
  /**
   * The payroll roles that have no active pay rate for this period, so they
   * generate no payslip.
   */
  roles_without_pay_rate: PayrollRoleWithoutRate[]
  /**
   * The active cash disbursement request raised for this period, if any. Set
   * once HR requests the period's net total be disbursed for payroll.
   */
  disbursement_request?: CashDisbursementRequest | null
  /**
   * Every cash disbursement request ever raised for this period, newest first,
   * paginated (8 per page), each carrying its full workflow trail. Powers the
   * lifetime table below the payslips.
   */
  disbursement_requests?: PayrollDisbursementPagination
  /**
   * The total spendable balance across the period's disbursed disbursements —
   * the pool payslips are settled from.
   */
  disbursement_available_balance?: number
}

/**
 * Paginated payroll-period cash disbursement requests. Mirrors the backend
 * paginator spread into `disbursement_requests`.
 */
export interface PayrollDisbursementPagination extends Pagination {
  data: CashDisbursementRequest[]
}

/**
 * Payload for raising a cash disbursement request for a payroll period. The
 * amount is derived server-side from the period's finalized payslips.
 */
export interface RequestPayrollDisbursementRequest {
  required_disbursement_date: string
  payment_method: PaymentMethod
  remarks?: string | null
}

/**
 * The result of refreshing or generating a period's payslips: every role's
 * payslips plus the roles that were skipped for lack of an active pay rate.
 */
export interface PayrollSyncResult {
  period: PayrollPeriod
  payslips: Payslip[]
  roles_without_pay_rate: PayrollRoleWithoutRate[]
}

export interface PayslipHistoryPagination extends Pagination {
  data: Payslip[]
}
