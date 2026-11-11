import type { AxiosError } from "axios"
import { api } from "@/lib/axios.ts"
import type {
  CreateServicePackageRequest,
  UpdateServicePackageRequest,
  ServicePackageFilters,
} from "@/types/service-package.type.ts"

/* ─────────────────────────────────────────────
   Caskets
   ───────────────────────────────────────────── */
export const fetchCaskets = async () => {
  try {
    const response = await api.get("/api/plan/service-package/caskets")

    if (response.status === 200) {
      return response.data
    }
  } catch (error) {
    throw error as AxiosError
  }
}
/* ─────────────────────────────────────────────
   Service Packages
   ───────────────────────────────────────────── */

export const fetchServicePackages = async (filters?: ServicePackageFilters) => {
  try {
    const response = await api.get("/api/plan/service-package", {
      params: filters,
    })

    if (response.status === 200) {
      return response.data
    }
  } catch (error) {
    throw error as AxiosError
  }
}

export const fetchServicePackage = async (id: number | string) => {
  try {
    const response = await api.get(`/api/plan/service-package/${id}`)

    if (response.status === 200) {
      return response.data
    }
  } catch (error) {
    throw error as AxiosError
  }
}

export const createServicePackage = async (
  data: CreateServicePackageRequest
) => {
  try {
    const response = await api.post("/api/plan/service-package/create", data)

    if (response.status === 201) {
      return response.data
    }
  } catch (error) {
    throw error as AxiosError
  }
}

export const updateServicePackage = async (
  id: number | string,
  data: UpdateServicePackageRequest
) => {
  try {
    const response = await api.patch(
      `/api/plan/service-package/${id}/update`,
      data
    )
    if (response.status === 200) return response.data
  } catch (error) {
    throw error as AxiosError
  }
}

export const updateServicePackageStatus = async (
  id: number | string,
  status: "active" | "inactive"
) => {
  try {
    const response = await api.patch(
      `/api/plan/service-package/${id}/status/${status}`
    )

    if (response.status === 200) {
      return response.data
    }
  } catch (error) {
    throw error as AxiosError
  }
}

export const deleteServicePackage = async (id: number | string) => {
  try {
    const response = await api.delete(`/api/plan/service-package/${id}/delete`)

    if (response.status === 200) {
      return response.data
    }
  } catch (error) {
    throw error as AxiosError
  }
}

/* ─────────────────────────────────────────────
   Inclusions
   ───────────────────────────────────────────── */

export const fetchInclusions = async () => {
  try {
    const response = await api.get("/api/plan/inclusion")

    if (response.status === 200) {
      return response.data
    }
  } catch (error) {
    throw error as AxiosError
  }
}

export const fetchInclusion = async (id: number | string) => {
  try {
    const response = await api.get(`/api/plan/inclusion/${id}`)

    if (response.status === 200) {
      return response.data
    }
  } catch (error) {
    throw error as AxiosError
  }
}

export const createInclusion = async (data: {
  name: string
  description: string
}) => {
  try {
    const response = await api.post("/api/plan/inclusion/create", data)

    if (response.status === 201) {
      return response.data
    }
  } catch (error) {
    throw error as AxiosError
  }
}

export const updateInclusion = async (
  id: number | string,
  data: { name?: string; description?: string }
) => {
  try {
    const response = await api.patch(`/api/plan/inclusion/${id}/update`, data)

    if (response.status === 200) {
      return response.data
    }
  } catch (error) {
    throw error as AxiosError
  }
}

export const deleteInclusion = async (id: number | string) => {
  try {
    const response = await api.delete(`/api/plan/inclusion/${id}/delete`)

    if (response.status === 200) {
      return response.data
    }
  } catch (error) {
    throw error as AxiosError
  }
}
