import type { AxiosError } from "axios"
import { api } from "@/lib/axios"
import type {
  AvailableChapelsParams,
  ChapelListResponse,
  ChapelResponse,
  ChapelSchedulesResponse,
  CreateChapelRequest,
  UpdateChapelRequest,
} from "@/types/chapel.type"

export const getChapels = async (): Promise<ChapelListResponse> => {
  try {
    const response = await api.get<ChapelListResponse>("/api/chapel")
    return response.data
  } catch (error) {
    throw error as AxiosError
  }
}

export const getChapelSchedules = async (
  id: string
): Promise<ChapelSchedulesResponse> => {
  try {
    const response = await api.get<ChapelSchedulesResponse>(
      `/api/chapel/${id}/schedules`
    )
    return response.data
  } catch (error) {
    throw error as AxiosError
  }
}

export const getChapelById = async (id: string): Promise<ChapelResponse> => {
  try {
    const response = await api.get<ChapelResponse>(`/api/chapel/${id}`)
    return response.data
  } catch (error) {
    throw error as AxiosError
  }
}

export const createChapel = async (
  payload: CreateChapelRequest
): Promise<ChapelResponse> => {
  try {
    const response = await api.post<ChapelResponse>(
      "/api/chapel/create",
      payload
    )
    return response.data
  } catch (error) {
    throw error as AxiosError
  }
}

export const updateChapel = async (
  id: string,
  payload: UpdateChapelRequest
): Promise<ChapelResponse> => {
  try {
    const response = await api.put<ChapelResponse>(`/api/chapel/${id}`, payload)
    return response.data
  } catch (error) {
    throw error as AxiosError
  }
}

export const updateChapelStatus = async (
  id: string,
  status: CreateChapelRequest["status"]
): Promise<ChapelResponse> => {
  try {
    const response = await api.patch<ChapelResponse>(
      `/api/chapel/${id}/status`,
      {
        status,
      }
    )
    return response.data
  } catch (error) {
    throw error as AxiosError
  }
}

/**
 * Chapels with an `available` status that are not reserved by another case
 * over the given wake span.
 */
export const getAvailableChapels = async (
  params: AvailableChapelsParams
): Promise<ChapelListResponse> => {
  try {
    const response = await api.get<ChapelListResponse>(
      "/api/chapel/available",
      {
        params,
      }
    )
    return response.data
  } catch (error) {
    throw error as AxiosError
  }
}
