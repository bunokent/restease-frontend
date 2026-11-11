import { api } from "@/lib/axios"
import type { AxiosError } from "axios"

export interface Company {
  id: string
  company_name: string
  logo_path: string | null
  vision: string | null
  mission: string | null
  address: string | null
  phone_number: string | null
  email: string | null
  office_hours: string | null
  emergency_support_number: string | null
}

export const getCompany = async (): Promise<Company | null> => {
  try {
    const response = await api.get(`/api/company`)
    return response.data.data
  } catch (error) {
    throw error as AxiosError
  }
}

export const updateCompany = async (
  payload: Partial<Company>,
): Promise<{ message: string; data: Company }> => {
  try {
    const response = await api.put(`/api/company`, payload)
    return response.data
  } catch (error) {
    throw error as AxiosError
  }
}
