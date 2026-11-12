import type { AxiosError } from "axios"
import { api } from "@/lib/axios.ts"
import type {
  AdjustCasketInventoryRequest,
  AdjustItemInventoryRequest,
  CreateItemRequest,
  UpdateItemRequest,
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

export const createItem = async (data: CreateItemRequest | FormData) => {
  try {
    const response = await api.post("api/inventory/items/create", data, {
      headers:
        data instanceof FormData
          ? { "Content-Type": "multipart/form-data" }
          : undefined,
    })

    if (response.status === 201) {
      return response.data
    }
  } catch (error) {
    throw error as AxiosError
  }
}

export const fetchItem = async (
  id: ItemDetail["id"],
  params?: { month?: string; year?: string; page?: string }
) => {
  try {
    const response = await api.get(`api/inventory/items/${id}`, { params })

    if (response.status === 200) {
      return response.data
    }
  } catch (error) {
    throw error as AxiosError
  }
}

export const fetchItemDetail = async (id: ItemDetail["id"]) => {
  try {
    const response = await api.get(`api/inventory/items/detail/${id}`)

    if (response.status === 200) {
      return response.data
    }
  } catch (error) {
    throw error as AxiosError
  }
}

export const adjustItem = async (data: AdjustItemInventoryRequest) => {
  try {
    const response = await api.patch("api/inventory/items/adjust", data)

    if (response.status === 200) {
      return response.data
    }
  } catch (error) {
    throw error as AxiosError
  }
}

export const updateItem = async (data: UpdateItemRequest | FormData) => {
  try {
    if (data instanceof FormData) {
      // Laravel only parses uploaded files on POST, so spoof the PATCH verb.
      if (!data.has("_method")) {
        data.append("_method", "PATCH")
      }

      const response = await api.post("api/inventory/items/update", data, {
        headers: { "Content-Type": "multipart/form-data" },
      })

      if (response.status === 200) {
        return response.data
      }

      return
    }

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

export const fetchItemsLowStockCount = async () => {
  try {
    const response = await api.get("api/inventory/items/low-stock-count")

    if (response.status === 200) {
      return response.data
    }
  } catch (error) {
    throw error as AxiosError
  }
}

export const fetchCasketsOutOfStockCount = async () => {
  try {
    const response = await api.get("api/inventory/caskets/out-of-stock-count")

    if (response.status === 200) {
      return response.data
    }
  } catch (error) {
    throw error as AxiosError
  }
}

export const fetchCaskets = async (params?: {
  search?: string
  page?: string | number
  sort?: string
  dir?: string
  kind?: string
}) => {
  try {
    const response = await api.get("api/inventory/caskets", {
      params: {
        search: params?.search ?? "",
        page: params?.page,
        sort: params?.sort ?? "",
        dir: params?.dir ?? "",
        kind: params?.kind ?? "",
      },
    })

    if (response.status === 200) {
      return response.data
    }
  } catch (error) {
    throw error as AxiosError
  }
}

export const fetchCasket = async (
  id: string,
  params?: { month?: string; year?: string; page?: string }
) => {
  try {
    const response = await api.get(`api/inventory/caskets/${id}`, { params })

    if (response.status === 200) {
      return response.data
    }
  } catch (error) {
    throw error as AxiosError
  }
}

export const adjustCasket = async (data: AdjustCasketInventoryRequest) => {
  try {
    const response = await api.patch("api/inventory/caskets/adjust", data)

    if (response.status === 200) {
      return response.data
    }
  } catch (error) {
    throw error as AxiosError
  }
}
