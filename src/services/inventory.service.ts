import type { AxiosError } from "axios"
import { api } from "@/lib/axios.ts"
import type {
  CreateItemRequest,
  UpdateItemInventoryRequest,
} from "@/types/inventory.type.ts"
import type { ItemDetail } from "@/types/purchasing.type"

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
    const response = await api.post("api/inventory/items/create", data)

    if (response.status === 201) {
      return response.data
    }
  } catch (error) {
    throw error as AxiosError
  }
}

export const fetchItem = async (id: ItemDetail["id"]) => {
  try {
    const response = await api.get(`api/inventory/items/${id}`)

    if (response.status === 200) {
      return response.data
    }
  } catch (error) {
    throw error as AxiosError
  }
}

export const updateItem = async (data: UpdateItemInventoryRequest) => {
  try {
    const response = await api.patch("api/inventory/items/update", data)

    if (response.status === 200) {
      return response.data
    }
  } catch (error) {
    throw error as AxiosError
  }
}

export const fetchItemsName = async () => {
  try {
    const response = await api.get("api/inventory/items/names")

    if (response.status === 200) {
      return response.data
    }
  } catch (error) {
    throw error as AxiosError
  }
}
