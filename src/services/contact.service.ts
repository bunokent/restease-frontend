import { api } from "@/lib/axios"
import type { AxiosError } from "axios"

export interface ContactFormData {
  name: string
  email: string
  phone?: string | null
  message: string
}

export const sendContactMessage = async (
  payload: ContactFormData,
): Promise<{ message: string }> => {
  try {
    const response = await api.post(`/api/contact`, payload)
    return response.data
  } catch (error) {
    throw error as AxiosError<{ message?: string; errors?: Record<string, string[]> }>
  }
}
