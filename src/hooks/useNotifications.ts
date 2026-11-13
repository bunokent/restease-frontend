import { useCallback, useEffect, useMemo, useState } from "react"
import { useAuth } from "@/contexts/AuthContext"
import { echo } from "@/lib/echo.ts"
import { resolveNotificationLink } from "@/lib/notificationLinks.ts"
import type { AppNotification } from "@/types/notification.types.ts"
import {
  fetchNotifications,
  markAllAsRead,
  markAsRead,
} from "@/services/notification.service.ts"

// Websocket is the primary transport; this is only a safety net for dropped
// connections so the bell still updates without a manual refresh.
const POLL_INTERVAL_MS = 30000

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

  // 2. Realtime push: listen on the user's private notification channel
  useEffect(() => {
    const client = echo
    if (!user || !client) return

    const channelName = `notifications.${user.id}`
    const channel = client.private(channelName)

    channel.listen(".notification.created", (notification: AppNotification) => {
      setNotifications((prev) => {
        if (prev.some((item) => item.id === notification.id)) return prev
        return [notification, ...prev]
      })
    })

    return () => {
      client.leave(channelName)
    }
  }, [user])

  // 3. Fallback polling in case the websocket drops
  useEffect(() => {
    if (!user) return

    const intervalId = setInterval(() => {
      load(true)
    }, POLL_INTERVAL_MS)

    return () => clearInterval(intervalId)
  }, [user, load])

  // 4. Also refresh when the user switches back to the tab
  useEffect(() => {
    const handleFocus = () => load(true)
    window.addEventListener("focus", handleFocus)
    return () => window.removeEventListener("focus", handleFocus)
  }, [load])

  // Case/client links are stored with one role prefix; point them at the
  // active role so admin and frontdesk can both open the notification.
  const resolvedNotifications = useMemo(
    () =>
      notifications.map((notification) => ({
        ...notification,
        link: resolveNotificationLink(notification.link, user?.active_role),
      })),
    [notifications, user?.active_role],
  )

  const unreadCount = notifications.filter((n) => !n.isRead).length

  async function handleMarkAsRead(id: string) {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, isRead: true } : n))
    )
    try {
      await markAsRead(id)
    } catch {
      // Optimistic update already applied; ignore network failures.
    }
  }

  async function handleMarkAllAsRead() {
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })))
    try {
      await markAllAsRead()
    } catch {
      // Optimistic update already applied; ignore network failures.
    }
  }

  return {
    notifications: resolvedNotifications,
    loading,
    unreadCount,
    reload: () => load(false),
    markAsRead: handleMarkAsRead,
    markAllAsRead: handleMarkAllAsRead,
  }
}
