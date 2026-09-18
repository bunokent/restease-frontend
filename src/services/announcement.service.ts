import { api } from "@/lib/axios"
import type {
  Announcement,
  CreateAnnouncementRequest,
  UpdateAnnouncementRequest,
  AnnouncementFilters,
  AnnouncementResponse,
  AnnouncementListResponse,
  AnnouncementStats,
  AnnouncementRole,
} from "@/types/announcement.types"
import { AxiosError } from "axios"

export const getRoles = async (): Promise<AnnouncementRole[]> => {
  try {
    const response = await api.get<{ data: { roles: AnnouncementRole[] } }>(
      "/api/announcements/roles"
    )
    return response.data?.data?.roles ?? []
  } catch (error) {
    throw error as AxiosError
  }
}
/**
 * Fetch all announcements with optional filters
 */
export const getAnnouncements = async (filters?: AnnouncementFilters) => {
  try {
    const response = await api.get<AnnouncementListResponse>(
      "/api/announcements",
      {
        params: filters,
      }
    )

    if (response.status === 200) {
      return response.data
    }
  } catch (error) {
    throw error as AxiosError
  }
}

/**
 * Get active announcements
 */
export const getActiveAnnouncements = async () => {
  try {
    const response = await api.get<AnnouncementListResponse>(
      "/api/announcements/active"
    )

    if (response.status === 200) {
      return response.data
    }
  } catch (error) {
    throw error as AxiosError
  }
}

/**
 * Get a single announcement by ID
 */
export const getAnnouncementById = async (id: string | number) => {
  try {
    const response = await api.get<AnnouncementResponse>(
      `/api/announcements/${id}`
    )

    if (response.status === 200) {
      return response.data
    }
  } catch (error) {
    throw error as AxiosError
  }
}

/**
 * Create a new announcement
 */
export const createAnnouncement = async (data: CreateAnnouncementRequest) => {
  try {
    const response = await api.post<AnnouncementResponse>(
      "/api/announcements/create",
      data
    )

    if (response.status === 201 || response.status === 200) {
      return response.data
    }
  } catch (error) {
    throw error as AxiosError
  }
}

/**
 * Update an existing announcement
 */
export const updateAnnouncement = async (
  id: string | number,
  data: UpdateAnnouncementRequest
) => {
  try {
    // console.log("📤 PATCH /api/announcements/" + id + "/update", data) // for debugging ^^
    const response = await api.patch<AnnouncementResponse>(
      `/api/announcements/${id}/update`,
      data
    )
    console.log(" Response:", response.data)
    if (response.status === 200) {
      return response.data
    }
  } catch (error) {
    console.error(" Update failed:", (error as AxiosError).response?.data)
    throw error as AxiosError
  }
}

/**
 * Update announcement status
 */
export const updateAnnouncementStatus = async (
  id: string | number,
  status: "draft" | "active" | "archived"
) => {
  try {
    const response = await api.patch<AnnouncementResponse>(
      `/api/announcements/${id}/status/${status}`
    )

    if (response.status === 200) {
      return response.data
    }
  } catch (error) {
    throw error as AxiosError
  }
}

/**
 * Delete an announcement
 */
export const deleteAnnouncement = async (id: string | number) => {
  try {
    const response = await api.delete(`/api/announcements/${id}`)

    if (response.status === 200) {
      return response.data
    }
  } catch (error) {
    throw error as AxiosError
  }
}
// export const toggleAnnouncementPin = async (id: string | number) => {
//   try {
//     const response = await api.patch<AnnouncementResponse>(
//       `/api/announcements/${id}/toggle-pin`
//     )
//     if (response.status === 200) return response.data
//   } catch (error) {
//     throw error as AxiosError
//   }
// }
/**
 * Toggle announcement pin status
 * Note: IDEAAAAAAAAAA
 */
// export const toggleAnnouncementPin = async (id: string | number) => {
//   try {
//     const response = await api.patch<AnnouncementResponse>(
//       `/api/announcements/${id}/toggle-pin`
//     )

//     if (response.status === 200) {
//       return response.data
//     }
//   } catch (error) {
//     throw error as AxiosError
//   }
// }

/**
 * Get announcement statistics
 * Note: IDEAAAAAAAAAA
 */
// export const getAnnouncementStats = async () => {
//   try {
//     const response = await api.get<AnnouncementStats>(
//       "/api/announcements/stats"
//     )

//     if (response.status === 200) {
//       return response.data
//     }
//   } catch (error) {
//     throw error as AxiosError
//   }
// }
