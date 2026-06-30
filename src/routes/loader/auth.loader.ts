import { fetchRoles } from "@/services/auth.service.ts"
import type { AxiosError } from "axios"

export const loginLoader = async () => {
  try {
    const response = await fetchRoles()
    console.log(response.data)
    return response.data
  } catch (error) {
    const axiosError = error as AxiosError

    console.error(axiosError)

  }
}
