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

  const load = useCallback(async () => {
    if (!user) {
      setNotifications([])
      return
    }
    setLoading(true)
    try {
      const data = await fetchNotifications()
      setNotifications(data)
    } catch {
      setNotifications([])
    } finally {
      setLoading(false)
    }
  }, [user])

  useEffect(() => {
    load()
  }, [load])

  useEffect(() => {
    const handleFocus = () => load()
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
    reload: load,
    markAsRead: handleMarkAsRead,
    markAllAsRead: handleMarkAllAsRead,
  }
}