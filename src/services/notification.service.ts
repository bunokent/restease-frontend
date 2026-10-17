
import { api } from "@/lib/axios.ts"
import type { AppNotification } from "@/types/notification.types.ts"
import type { AxiosError } from "axios"

/**
 * Fetch notifications for the current user
 */
export const fetchNotifications = async (): Promise<AppNotification[]> => {
  try {
    const response = await api.get("/api/notifications")
    return response.data.data ?? []
  } catch (error) {
    console.error("Failed to fetch notifications from API:", error)
    throw error as AxiosError
  }
}

/**
 * Mark a single notification as read
 */
export const markAsRead = async (id: string): Promise<void> => {
  try {
    await api.patch(`/api/notifications/${id}/read`)
  } catch (error) {
    console.warn("Failed to mark notification as read", error)
    throw error as AxiosError
  }
}

/**
 * Mark all notifications as read
 */
export const markAllAsRead = async (): Promise<void> => {
  try {
    await api.patch("/api/notifications/read-all")
  } catch (error) {
    console.warn("Failed to mark all as read", error)
    throw error as AxiosError
  }
}