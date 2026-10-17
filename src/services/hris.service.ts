import type { AxiosError } from "axios"
import { api } from "@/lib/axios.ts"
import type {
  CreateEmployeeRequest,
  CreatePayRateRequest,
  CreatePayrollPaymentRequest,
  EditEmployeeRequest,
  EditPayRateRequest,
  EditRoleRequest,
  GeneratePayrollRequest,
  UpdatePayrollBonusesRequest,
  UpdatePayrollDeductionsRequest,
} from "@/types/hris.type.ts"

export const fetchEmployees = async (params?: {
  search?: string
  page?: string | number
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

export const fetchEmployeesRoles = async (params?: {
  search?: string
  page?: string | number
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

export const fetchPayrolls = async (params: {
  role_id?: number
  week_start?: string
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

export const fetchPayroll = async (id: string) => {
  try {
    const response = await api.get(`/api/payrolls/${id}`)

    if (response.status === 200) {
      return response.data
    }
  } catch (error) {
    throw error as AxiosError
  }
}

export const generatePayrollDrafts = async (data: GeneratePayrollRequest) => {
  try {
    const response = await api.post("/api/payrolls/generate", data)

    if (response.status === 201) {
      return response.data
    }
  } catch (error) {
    throw error as AxiosError
  }
}

export const refreshPayrollItems = async (data: GeneratePayrollRequest) => {
  try {
    const response = await api.post("/api/payrolls/refresh", data)

    if (response.status === 200) {
      return response.data
    }
  } catch (error) {
    throw error as AxiosError
  }
}

export const updatePayrollDeductions = async (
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

export const updatePayrollBonuses = async (
  id: string,
  data: UpdatePayrollBonusesRequest
) => {
  try {
    const response = await api.patch(`/api/payrolls/${id}/bonuses`, data)

    if (response.status === 200) {
      return response.data
    }
  } catch (error) {
    throw error as AxiosError
  }
}

export const finalizePayroll = async (id: string) => {
  try {
    const response = await api.patch(`/api/payrolls/${id}/finalize`)

    if (response.status === 200) {
      return response.data
    }
  } catch (error) {
    throw error as AxiosError
  }
}

export const recordPayrollPayment = async (
  id: string,
  data: CreatePayrollPaymentRequest
) => {
  try {
    const response = await api.post(`/api/payrolls/${id}/payments`, data)

    if (response.status === 201) {
      return response.data
    }
  } catch (error) {
    throw error as AxiosError
  }
}
