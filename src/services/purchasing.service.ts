import type { AxiosError } from "axios"
import { api } from "@/lib/axios.ts"
import type { SupplierRequest, Supplier } from "@/types/purchasing.type.ts"

export const fetchSuppliers = async () => {
  try {
    const response = await api.get("/api/suppliers")

    if (response.status === 200) {
      return response.data
    }
  } catch (error) {
    throw error as AxiosError
  }
}

export const createSupplier = async (
  data: SupplierRequest
): Promise<{
  data: Supplier
  message: string
} | null> => {
  try {
    const response = await api.post("api/suppliers/create", data)

    if (response.status === 201) {
      return response.data
    }
    return null
  } catch (error) {
    throw error as AxiosError
  }
}

export const updateSupplier = async (
  id: string | null,
  data: SupplierRequest
): Promise<{
  data: Supplier
  message: string
} | null> => {
  if (id === null) return null
  try {
    const response = await api.patch(`api/suppliers/${id}/update`, data)

    if (response.status === 200) {
      return response.data
    }
    return null
  } catch (error) {
    throw error as AxiosError
  }
}
