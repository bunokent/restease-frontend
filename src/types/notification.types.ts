export type NotificationType =
  | "job_assigned"
  | "job_accepted"
  | "job_completed"
  | "job_status_changed"
  | "general"

export interface AppNotification {
  id: string
  type: NotificationType
  title: string
  message: string
  link?: string           
  isRead: boolean
  createdAt: string
}