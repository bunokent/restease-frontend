import { api } from "@/lib/axios"
import type {
  CreateInclusionRequest,
  InclusionListResponse,
  InclusionResponse,
  UpdateInclusionRequest,
} from "@/types/service-package.type.ts"

export const getInclusions = async () => {
  const response = await api.get<InclusionListResponse>("/api/plan/inclusion")
  return response.data
}

export const createInclusion = async (data: CreateInclusionRequest) => {
  const response = await api.post<InclusionResponse>(
    "/api/plan/inclusion/create",
    data
  )
  return response.data
}

export const updateInclusion = async (
  id: string | number,
  data: UpdateInclusionRequest
) => {
  const response = await api.patch<InclusionResponse>(
    `/api/plan/inclusion/${id}/update`,
    data
  )
  return response.data
}

export const deleteInclusion = async (id: string | number) => {
  const response = await api.delete(`/api/plan/inclusion/${id}/delete`)
  return response.data
}
