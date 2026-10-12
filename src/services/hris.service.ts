import type { AxiosError } from "axios"
import { api } from "@/lib/axios.ts"
import type {
  CreateEmployeeRequest,
  EditEmployeeRequest,
  EditRoleRequest,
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
