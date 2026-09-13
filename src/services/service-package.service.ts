import { api } from "@/lib/axios"
import type {
  CreateServicePackageRequest,
  ServicePackageListResponse,
  ServicePackageResponse,
  UpdateServicePackageRequest,
} from "@/types/service-package.types"

export const getServicePackages = async () => {
  const response = await api.get<ServicePackageListResponse>(
    "/api/service-packages"
  )
  return response.data
}

export const getServicePackage = async (id: string | number) => {
  const response = await api.get<ServicePackageResponse>(
    `/api/service-packages/${id}`
  )
  return response.data
}

export const createServicePackage = async (
  data: CreateServicePackageRequest
) => {
  const response = await api.post<ServicePackageResponse>(
    "/api/service-packages/create",
    data
  )
  return response.data
}

export const updateServicePackage = async (
  id: string | number,
  data: UpdateServicePackageRequest
) => {
  const response = await api.patch<ServicePackageResponse>(
    `/api/service-packages/${id}/update`,
    data
  )
  return response.data
}

export const deleteServicePackage = async (id: string | number) => {
  const response = await api.delete(`/api/service-packages/${id}/delete`)
  return response.data
}
