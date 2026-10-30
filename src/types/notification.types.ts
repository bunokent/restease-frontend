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
  | "payroll_generated"
  | "payslip_finalized"
  | "payslip_paid"
  | "purchase_order_pending"
  | "purchase_order_approved"
  | "purchase_order_declined"
  | "request_item_approved"
  | "request_item_declined"
  | "request_item_changed"
  
export interface AppNotification {
  id: string
  type: NotificationType
  title: string
  message: string
  link?: string           
  isRead: boolean
  createdAt: string
}