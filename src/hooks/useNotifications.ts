import { useCallback, useEffect, useState } from "react"
import { useAuth } from "@/contexts/AuthContext"
import type { AppNotification } from "@/types/notification.types.ts"
import {
  fetchNotifications,
  markAllAsRead,
  markAsRead,
} from "@/services/notification.service.ts"

export function useNotifications() {
  const { user } = useAuth()
  const [notifications, setNotifications] = useState<AppNotification[]>([])
  const [loading, setLoading] = useState(false)

  const load = useCallback(async (isBackgroundRefresh = false) => {
    if (!user) {
      setNotifications([])
      return
    }
    
    // Only show the loading state on the initial load, not on background polls
    if (!isBackgroundRefresh) {
      setLoading(true)
    }

    try {
      const data = await fetchNotifications()
      setNotifications(data)
    } catch {
      // Ignore background fetch errors to prevent UI flashing
    } finally {
      if (!isBackgroundRefresh) {
        setLoading(false)
      }
    }
  }, [user])

  // 1. Initial load when the app starts or user logs in
  useEffect(() => {
    load()
  }, [load])

  // 2. Polling: Check for new notifications every 15 seconds
  useEffect(() => {
    if (!user) return

    const intervalId = setInterval(() => {
      load(true) 
    }, 5000) 

    return () => clearInterval(intervalId)
  }, [user, load])

  // 3. Also refresh when the user switches back to the tab
  useEffect(() => {
    const handleFocus = () => load(true)
    window.addEventListener("focus", handleFocus)
    return () => window.removeEventListener("focus", handleFocus)
  }, [load])

  const unreadCount = notifications.filter((n) => !n.isRead).length

  async function handleMarkAsRead(id: string) {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, isRead: true } : n))
    )
    try {
      await markAsRead(id)
    } catch {}
  }

  async function handleMarkAllAsRead() {
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })))
    try {
      await markAllAsRead()
    } catch {}
  }

  return {
    notifications,
    loading,
    unreadCount,
    reload: () => load(false),
    markAsRead: handleMarkAsRead,
    markAllAsRead: handleMarkAllAsRead,
  }
}