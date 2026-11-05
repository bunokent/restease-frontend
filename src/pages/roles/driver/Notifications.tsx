import { useNavigate } from "react-router-dom"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Bell,
  CheckCheck,
  Truck, // ✅ Added for Driver
  CheckCircle2,
  Info,
  ChevronRight,
  FileText,
  XCircle,
  PackageCheck,
  Ban,
  Banknote,
  Hammer,
} from "lucide-react"
import { useNotificationsContext } from "@/contexts/NotificationsContext"
import type { AppNotification, } from "@/types/notification.types"

// ✅ Kept all your existing icons, added Driver specific ones
const ICONS: Record<string, React.ReactNode> = {
  // Driver (Trips)
  trip_assigned: <Truck className="h-5 w-5" />,
  trip_completed: <CheckCircle2 className="h-5 w-5" />,
  trip_failed: <XCircle className="h-5 w-5" />,

  // Manufacturing (Jobs)
  job_assigned: <Hammer className="h-5 w-5" />,
  job_accepted: <Hammer className="h-5 w-5" />,
  job_completed: <CheckCircle2 className="h-5 w-5" />,
  job_status_changed: <Hammer className="h-5 w-5" />,
  general: <Info className="h-5 w-5" />,
  
  // Requisition (Requests)
  request_submitted: <FileText className="h-5 w-5" />,
  request_approved: <CheckCircle2 className="h-5 w-5" />,
  request_declined: <XCircle className="h-5 w-5" />,
  request_completed: <PackageCheck className="h-5 w-5" />,
  request_cancelled: <Ban className="h-5 w-5" />,
  employee_added: <CheckCircle2 className="h-5 w-5" />,
  employee_status_changed: <Info className="h-5 w-5" />,
  cash_disbursement: <Banknote className="h-5 w-5" />,
  request_item_approved: <CheckCircle2 className="h-5 w-5" />,
  request_item_declined: <XCircle className="h-5 w-5" />,
  request_item_changed: <Info className="h-5 w-5" />,

  // Purchasing (Purchase Orders)
  purchase_order_pending: <FileText className="h-5 w-5" />,
  purchase_order_approved: <CheckCircle2 className="h-5 w-5" />,
  purchase_order_declined: <XCircle className="h-5 w-5" />,
}

// ✅ Kept all your existing colors, added Driver specific ones
const COLORS: Record<string, string> = {
  // Driver (Trips)
  trip_assigned: "bg-teal-500/10 text-teal-500",
  trip_completed: "bg-emerald-500/10 text-emerald-500",
  trip_failed: "bg-rose-500/10 text-rose-500",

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
  employee_added: "bg-blue-500/10 text-blue-500",
  employee_status_changed: "bg-purple-500/10 text-purple-500",
  cash_disbursement: "bg-cyan-500/10 text-cyan-500",
  request_item_approved: "bg-green-500/10 text-green-500",
  request_item_declined: "bg-red-500/10 text-red-500",
  request_item_changed: "bg-amber-500/10 text-amber-500",

  // Purchasing (Purchase Orders)
  purchase_order_pending: "bg-amber-500/10 text-amber-500",
  purchase_order_approved: "bg-green-500/10 text-green-500",
  purchase_order_declined: "bg-red-500/10 text-red-500",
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

const Notification = () => {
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
    <div className="space-y-6 p-5 max-w-4xl mx-auto">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Notifications</h1>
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
            className="cursor-pointer border-teal-500/30 text-teal-600 hover:bg-teal-500/10 hover:text-teal-700"
          >
            <CheckCheck className="mr-2 h-4 w-4" />
            Mark all as read
          </Button>
        )}
      </div>

      {loading && (
        <div className="rounded-md border py-12 text-center text-sm text-muted-foreground">
          Loading notifications...
        </div>
      )}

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

      {!loading && notifications.length > 0 && (
        <div className="space-y-3">
          {notifications.map((notif) => {
            // Fallbacks for icons/colors in case the backend sends an unknown type
            const Icon = ICONS[notif.type] ?? <Info className="h-5 w-5" />
            const colorClass = COLORS[notif.type] ?? "bg-gray-500/10 text-gray-500"

            return (
              <Card
                key={notif.id}
                onClick={() => handleClick(notif)}
                className={`cursor-pointer transition-all hover:border-teal-500/50 hover:shadow-md ${
                  !notif.isRead ? "border-l-4 border-l-teal-500 bg-teal-500/5" : ""
                }`}
              >
                <CardContent className="flex items-start gap-4 p-4">
                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${colorClass}`}
                  >
                    {Icon}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <h3 className="text-sm font-semibold">{notif.title}</h3>
                        {!notif.isRead && (
                          <Badge className="h-2 w-2 rounded-full bg-teal-500 p-0" />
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
                      <div className="mt-2 flex items-center gap-1 text-xs font-medium text-teal-600 dark:text-teal-400">
                        View details
                        <ChevronRight className="h-3 w-3" />
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}

export default Notification