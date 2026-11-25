import { useNavigate } from "react-router-dom"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Bell,
  CheckCheck,
  Paintbrush,
  CheckCircle2,
  Info,
  ChevronRight,
  FileText,
  XCircle,
  PackageCheck,
  Ban,
  Banknote,
  Truck,
} from "lucide-react"
import { useNotificationsContext } from "@/contexts/NotificationsContext"
import type { AppNotification, NotificationType } from "@/types/notification.types"

const ICONS: Record<NotificationType, React.ReactNode> = {
  // Manufacturing (Jobs)
  job_assigned: <Paintbrush className="h-5 w-5" />, // 👈 Painter Icon
  job_accepted: <Paintbrush className="h-5 w-5" />, // 👈 Painter Icon
  job_completed: <CheckCircle2 className="h-5 w-5" />,
  job_status_changed: <Paintbrush className="h-5 w-5" />, // 👈 Painter Icon
  general: <Info className="h-5 w-5" />,
  
  // Requisition (Requests)
  request_submitted: <FileText className="h-5 w-5" />,
  request_approved: <CheckCircle2 className="h-5 w-5" />,
  request_declined: <XCircle className="h-5 w-5" />,
  request_completed: <PackageCheck className="h-5 w-5" />,
  request_cancelled: <Ban className="h-5 w-5" />,
  request_item_approved: <CheckCircle2 className="h-5 w-5" />,
  request_item_declined: <XCircle className="h-5 w-5" />,
  request_item_changed: <Info className="h-5 w-5" />,

  // HR & Purchasing
  employee_added: <Info className="h-5 w-5" />,
  employee_status_changed: <Info className="h-5 w-5" />,
  cash_disbursement: <Banknote className="h-5 w-5" />,
  purchase_order_pending: <FileText className="h-5 w-5" />,
  purchase_order_approved: <CheckCircle2 className="h-5 w-5" />,
  purchase_order_declined: <XCircle className="h-5 w-5" />,
  wake_items_overdue: <Ban className="h-5 w-5" />,
  cash_return: <Banknote className="h-5 w-5" />,
  purchase_order_cancelled: <Ban className="h-5 w-5" />,
  late_interest: <Info className="h-5 w-5" />,
  transport_dispatched: <Truck className="h-5 w-5" />,
  interment_refused: <XCircle className="h-5 w-5" />,
  interment_reassignment_requested: <FileText className="h-5 w-5" />,
  announcement: <Bell className="h-5 w-5" />,
}

const COLORS: Record<NotificationType, string> = {
  // Manufacturing (Jobs)
  job_assigned: "bg-blue-500/10 text-blue-500",
  job_accepted: "bg-yellow-500/10 text-yellow-500",
  job_completed: "bg-green-500/10 text-green-500",
  job_status_changed: "bg-purple-500/10 text-purple-500",
  general: "bg-gray-500/10 text-gray-500",
  
  // Requisition (Requests)
  request_submitted: "bg-indigo-500/10 text-indigo-500",
  request_approved: "bg-green-500/10 text-green-500",
  request_declined: "bg-red-500/10 text-red-500",
  request_completed: "bg-emerald-500/10 text-emerald-500",
  request_cancelled: "bg-zinc-500/10 text-zinc-500",
  request_item_approved: "bg-green-500/10 text-green-500",
  request_item_declined: "bg-red-500/10 text-red-500",
  request_item_changed: "bg-amber-500/10 text-amber-500",

  // HR & Purchasing
  employee_added: "bg-teal-500/10 text-teal-500",
  employee_status_changed: "bg-orange-500/10 text-orange-500",
  cash_disbursement: "bg-cyan-500/10 text-cyan-500",
  purchase_order_pending: "bg-amber-500/10 text-amber-500",
  purchase_order_approved: "bg-green-500/10 text-green-500",
  purchase_order_declined: "bg-red-500/10 text-red-500",
  wake_items_overdue: "bg-red-500/10 text-red-500",
  cash_return: "bg-teal-500/10 text-teal-500",
  purchase_order_cancelled: "bg-zinc-500/10 text-zinc-500",
  late_interest: "bg-orange-500/10 text-orange-500",
  transport_dispatched: "bg-blue-500/10 text-blue-500",
  interment_refused: "bg-red-500/10 text-red-500",
  interment_reassignment_requested: "bg-amber-500/10 text-amber-500",
  announcement: "bg-indigo-500/10 text-indigo-500",
}

function formatTimeAgo(iso: string) {
  const now = Date.now()
  const diff = now - new Date(iso).getTime()
  const mins = Math.floor(diff / (1000 * 60))
  if (mins < 1) return "Just now"
  if (mins < 60) return `${mins}m ago`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.floor(hours / 24)
  return `${days}d ago`
}

const PainterNotification = () => {
  const navigate = useNavigate()
  const {
    notifications,
    loading,
    unreadCount,
    markAsRead,
    markAllAsRead,
  } = useNotificationsContext()

  function handleClick(notif: AppNotification) {
    if (!notif.isRead) markAsRead(notif.id)
    if (notif.link) navigate(notif.link)
  }

  return (
    <div className="space-y-6 p-5">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold">Notifications</h1>
          <p className="text-sm text-muted-foreground">
            {unreadCount > 0
              ? `You have ${unreadCount} unread notification${unreadCount !== 1 ? "s" : ""}`
              : "You're all caught up!"}
          </p>
        </div>

        {unreadCount > 0 && (
          <Button
            variant="outline"
            onClick={markAllAsRead}
            className="cursor-pointer"
          >
            <CheckCheck className="mr-2 h-4 w-4" />
            Mark all as read
          </Button>
        )}
      </div>

      {/* Loading State */}
      {loading && (
        <div className="rounded-md border py-12 text-center text-sm text-muted-foreground">
          Loading notifications...
        </div>
      )}

      {/* Empty State */}
      {!loading && notifications.length === 0 && (
        <div className="flex flex-col items-center justify-center gap-3 rounded-md border py-16">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-muted text-muted-foreground">
            <Bell className="h-7 w-7" />
          </div>
          <p className="text-sm font-medium">No notifications</p>
          <p className="text-xs text-muted-foreground">
            We'll let you know when something new happens.
          </p>
        </div>
      )}

      {/* Notification List */}
      {!loading && notifications.length > 0 && (
        <div className="space-y-3">
          {notifications.map((notif) => (
            <Card
              key={notif.id}
              onClick={() => handleClick(notif)}
              className={`cursor-pointer transition-all hover:border-primary hover:shadow-md ${
                !notif.isRead ? "border-l-4 border-l-blue-500 bg-blue-500/5" : ""
              }`}
            >
              <CardContent className="flex items-start gap-4 p-4">
                <div
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${COLORS[notif.type]}`}
                >
                  {ICONS[notif.type]}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-semibold">{notif.title}</h3>
                      {!notif.isRead && (
                        <Badge className="h-2 w-2 rounded-full bg-blue-500 p-0" />
                      )}
                    </div>
                    <span className="shrink-0 text-xs text-muted-foreground">
                      {formatTimeAgo(notif.createdAt)}
                    </span>
                  </div>

                  <p className="mt-1 text-sm text-muted-foreground">
                    {notif.message}
                  </p>

                  {notif.link && (
                    <div className="mt-2 flex items-center gap-1 text-xs font-medium text-primary">
                      View details
                      <ChevronRight className="h-3 w-3" />
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}

export default PainterNotification