import { NotificationDropdown } from "@/components/notifications/NotificationDropdown"

/**
 * Notifications bell for the Admin top bar.
 * Shows purchase orders awaiting review plus any other admin alerts.
 */
export function AdminNotifications() {
  return <NotificationDropdown viewAllLink="/admin/notifications" />
}
