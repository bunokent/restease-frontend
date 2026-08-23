import type { AxiosError } from "axios"
import { api } from "@/lib/axios.ts"
import type {
  CreateItemRequest,
  UpdateItemRequest,
} from "@/types/inventory.type.ts"

export const fetchItems = async (params: string) => {
  try {
    const response = await api.get(`api/inventory/items${params}`)

    if (response.status === 200) {
      return response.data
    }
  } catch (error) {
    throw error as AxiosError
  }
}

export const createItem = async (data: CreateItemRequest) => {
  try {
    const response = await api.post("api/inventory/update", data)

    if (response.status === 201) {
      return response.data
    }
  } catch (error) {
    throw error as AxiosError
  }
}

export const updateItem = async (data: UpdateItemRequest) => {
  try {
    const response = await api.post("api/inventory/create", data)

    if (response.status === 200) {
      return response.data
    }
  } catch (error) {
    throw error as AxiosError
  }
}
