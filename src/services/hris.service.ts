import type { AxiosError } from "axios"
import { api } from "@/lib/axios.ts"
import type {
  CreateEmployeeRequest,
  CreatePayRateRequest,
  EditEmployeeRequest,
  EditPayRateRequest,
  EditRoleRequest,
  GeneratePayrollRequest,
  RequestPayrollDisbursementRequest,
  UpdatePayrollDeductionsRequest,
  UpdatePayrollSettingsRequest,
} from "@/types/hris.type.ts"

export const fetchEmployees = async (params?: {
  search?: string
  page?: string | number
  role?: string
}) => {
  try {
    const response = await api.get("/api/employees", { params })

    if (response.status === 200) {
      return response.data
    }
  } catch (error) {
    throw error as AxiosError
  }
}

export const fetchEmployee = async (id: string) => {
  try {
    const response = await api.get(`/api/employees/${id}`)

    if (response.status === 200) {
      return response.data
    }
  } catch (error) {
    throw error as AxiosError
  }
}

export const fetchRolePermissions = async () => {
  try {
    const response = await api.get("/api/meta/role-permissions")

    if (response.status === 200) {
      return response.data
    }
  } catch (errors) {
    throw errors as AxiosError
  }
}

/**
 * The lightweight list of every employee, used by the referral picker when a
 * referral is internal.
 */
export const fetchReferralOptions = async () => {
  try {
    const response = await api.get("/api/employees/referral-options")

    if (response.status === 200) {
      return response.data
    }
  } catch (errors) {
    throw errors as AxiosError
  }
}

export const fetchEmployeesRoles = async (params?: {
  search?: string
  page?: string | number
  role?: string
}) => {
  try {
    const response = await api.get("/api/employees/roles", { params })

    if (response.status === 200) {
      return response.data
    }
  } catch (errors) {
    throw errors as AxiosError
  }
}

export const fetchEmployeeRoles = async (id: string) => {
  try {
    const response = await api.get(`/api/employees/${id}/roles`)

    if (response.status === 200) {
      return response.data
    }
  } catch (errors) {
    throw errors as AxiosError
  }
}

export const createEmployee = async (data: CreateEmployeeRequest) => {
  try {
    const response = await api.post("/api/employees/create", data)

    if (response.status === 201) {
      return response.data
    }
  } catch (error) {
    throw error as AxiosError
  }
}

export const editEmployee = async (id: string, data: EditEmployeeRequest) => {
  try {
    const response = await api.patch(`/api/employees/${id}/edit`, data)

    if (response.status === 200) {
      return response.data
    }
  } catch (error) {
    throw error as AxiosError
  }
}

export const fetchUnverifiedEmployeesCount = async () => {
  try {
    const response = await api.get("/api/employees/unverified-count")

    if (response.status === 200) {
      return response.data
    }
  } catch (error) {
    throw error as AxiosError
  }
}

export const editEmployeeRoles = async (id: string, data: EditRoleRequest) => {
  try {
    const response = await api.patch(`/api/employees/${id}/roles/edit`, data)

    if (response.status === 200) {
      return response.data
    }
  } catch (error) {
    throw error as AxiosError
  }
}

export const fetchPayRates = async () => {
  try {
    const response = await api.get("/api/pay-rates")

    if (response.status === 200) {
      return response.data
    }
  } catch (error) {
    throw error as AxiosError
  }
}

export const createPayRate = async (data: CreatePayRateRequest) => {
  try {
    const response = await api.post("/api/pay-rates/create", data)

    if (response.status === 201) {
      return response.data
    }
  } catch (error) {
    throw error as AxiosError
  }
}

export const editPayRate = async (id: string, data: EditPayRateRequest) => {
  try {
    const response = await api.patch(`/api/pay-rates/${id}/edit`, data)

    if (response.status === 200) {
      return response.data
    }
  } catch (error) {
    throw error as AxiosError
  }
}

export const fetchPayrollSettings = async () => {
  try {
    const response = await api.get("/api/payroll-settings")

    if (response.status === 200) {
      return response.data
    }
  } catch (error) {
    throw error as AxiosError
  }
}

export const updatePayrollSettings = async (
  data: UpdatePayrollSettingsRequest
) => {
  try {
    const response = await api.patch("/api/payroll-settings", data)

    if (response.status === 200) {
      return response.data
    }
  } catch (error) {
    throw error as AxiosError
  }
}

export const fetchPayslips = async (params: {
  role_id?: number
  start_date?: string
  end_date?: string
}) => {
  try {
    const response = await api.get("/api/payrolls", { params })

    if (response.status === 200) {
      return response.data
    }
  } catch (error) {
    throw error as AxiosError
  }
}

export const fetchPayrollPeriods = async (params?: {
  search?: string
  status?: string
  year?: string | number
  month?: string | number
  page?: string | number
  per_page?: string | number
}) => {
  try {
    const response = await api.get("/api/payrolls/periods", { params })

    if (response.status === 200) {
      return response.data
    }
  } catch (error) {
    throw error as AxiosError
  }
}

export const fetchPayrollPeriod = async (
  id: string,
  params?: { page?: string | number }
) => {
  try {
    const response = await api.get(`/api/payrolls/periods/${id}`, { params })

    if (response.status === 200) {
      return response.data
    }
  } catch (error) {
    throw error as AxiosError
  }
}

export const updatePayrollPeriod = async (id: string, data: { start_date: string; end_date: string }) => {
  try {
    const response = await api.patch(`/api/payrolls/periods/${id}`, data)

    if (response.status === 200) {
      return response.data
    }
  } catch (error) {
    throw error as AxiosError
  }
}

/**
 * Sync the draft payslips of every payroll role in the period. Roles
 * without an active pay rate are skipped and reported back.
 */
export const syncPayroll = async (periodId: string) => {
  try {
    const response = await api.post(`/api/payrolls/period/${periodId}`)

    if (response.status === 200) {
      return response.data
    }
  } catch (error) {
    throw error as AxiosError
  }
}

/**
 * Paginated payslip history — filterable by month / year / role and searchable
 * by payslip number or the employee's name.
 */
export const fetchPayslipHistory = async (params?: {
  search?: string
  role?: string
  month?: string | number
  year?: string | number
  page?: string | number
  per_page?: string | number
}) => {
  try {
    const response = await api.get("/api/payrolls/history", { params })

    if (response.status === 200) {
      return response.data
    }
  } catch (error) {
    throw error as AxiosError
  }
}

export const fetchPayslip = async (id: string) => {
  try {
    const response = await api.get(`/api/payrolls/${id}`)

    if (response.status === 200) {
      return response.data
    }
  } catch (error) {
    throw error as AxiosError
  }
}

export const generatePayslipDrafts = async (data: GeneratePayrollRequest) => {
  try {
    const response = await api.post("/api/payrolls/generate", data)

    if (response.status === 201) {
      return response.data
    }
  } catch (error) {
    throw error as AxiosError
  }
}

// refreshPayslipItems removed; use syncPayroll.

export const updatePayslipDeductions = async (
  id: string,
  data: UpdatePayrollDeductionsRequest
) => {
  try {
    const response = await api.patch(`/api/payrolls/${id}/deductions`, data)

    if (response.status === 200) {
      return response.data
    }
  } catch (error) {
    throw error as AxiosError
  }
}

export const finalizePayslip = async (id: string) => {
  try {
    const response = await api.patch(`/api/payrolls/${id}/finalize`)

    if (response.status === 200) {
      return response.data
    }
  } catch (error) {
    throw error as AxiosError
  }
}

/**
 * Finalize every draft payslip in a payroll period in one request.
 */
export const finalizeAllPayslips = async (periodId: string) => {
  try {
    const response = await api.post(`/api/payrolls/periods/${periodId}/finalize-all`)

    if (response.status === 200) {
      return response.data
    }
  } catch (error) {
    throw error as AxiosError
  }
}

/**
 * Unlock a finalized payslip, returning it to draft so it can be edited again.
 */
export const unfinalizePayslip = async (id: string) => {
  try {
    const response = await api.patch(`/api/payrolls/${id}/unfinalize`)

    if (response.status === 200) {
      return response.data
    }
  } catch (error) {
    throw error as AxiosError
  }
}

/**
 * Flip a finalized payslip to "received", recording the date it was received
 * (defaults to today on the server when none is given).
 */
export const markPayslipReceived = async (id: string, receivedAt?: string) => {
  try {
    const response = await api.patch(`/api/payrolls/${id}/mark-received`, {
      received_at: receivedAt,
    })

    if (response.status === 200) {
      return response.data
    }
  } catch (error) {
    throw error as AxiosError
  }
}

/**
 * Download the payslip PDF as a file.
 */
export const downloadPayslipPdf = async (
  id: string,
  payslipNumber?: string | null
) => {
  try {
    const response = await api.get(`/api/payrolls/${id}/payslip-pdf`, {
      responseType: "blob",
    })

    const blob = new Blob([response.data], { type: "application/pdf" })
    const url = window.URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.href = url
    link.download = `${payslipNumber || "payslip"}.pdf`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    window.URL.revokeObjectURL(url)
  } catch (error) {
    throw error as AxiosError
  }
}

export async function closePayrollPeriod(periodId: string) {
    const response = await api.patch(`/api/payrolls/periods/${periodId}/close`);
    return response.data;
}

/**
 * Raise a cash disbursement request for a payroll period. The backend derives
 * the amount from the period's finalized payslips (their net total).
 */
export async function requestPayrollDisbursement(
  periodId: string,
  data: RequestPayrollDisbursementRequest
) {
  const response = await api.post(
    `/api/payrolls/periods/${periodId}/request-disbursement`,
    data
  )

  return response.data
}
