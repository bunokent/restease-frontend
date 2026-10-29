import { NotificationDropdown } from "@/components/notifications/NotificationDropdown"

/**
 * Notifications bell for the Property Custodian top bar.
 * Shows purchase order approval/decline decisions plus other PC alerts.
 */
export function PCNotifications() {
  return <NotificationDropdown viewAllLink="/pc/notifications" />
}
