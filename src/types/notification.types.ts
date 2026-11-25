export type NotificationType =
  | "job_assigned"
  | "job_accepted"
  | "job_completed"
  | "job_status_changed"
  | "general"
  | "request_submitted"
  | "request_approved"
  | "request_declined"
  | "request_completed"
  | "request_cancelled"
  | "employee_added"
  | "employee_status_changed"
  | "cash_disbursement"
  | "cash_return"
  | "purchase_order_pending"
  | "purchase_order_approved"
  | "purchase_order_declined"
  | "purchase_order_cancelled"
  | "late_interest"
  | "request_item_approved"
  | "request_item_declined"
  | "request_item_changed"
  | "transport_dispatched"
  | "interment_refused"
  | "interment_reassignment_requested"
  | "wake_items_overdue"
  | "announcement"

export interface AppNotification {
  id: string
  type: NotificationType
  title: string
  message: string
  link?: string           
  isRead: boolean
  createdAt: string
}