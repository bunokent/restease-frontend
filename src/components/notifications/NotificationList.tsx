import { useNavigate } from "react-router-dom"
import {
  Banknote,
  Bell,
  CheckCheck,
  CheckCircle2,
  AlertTriangle,
  ChevronRight,
  ClipboardList,
  FileText,
  Info,
  PackageCheck,
  PackageX,
  Percent,
  RotateCcw,
  ThumbsDown,
  ThumbsUp,
  XCircle,
} from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { useNotificationsContext } from "@/contexts/NotificationsContext"
import type { AppNotification } from "@/types/notification.types"

const ICONS: Record<string, React.ReactNode> = {
  general: <Info className="h-5 w-5" />,
  request_submitted: <FileText className="h-5 w-5" />,
  request_approved: <CheckCircle2 className="h-5 w-5" />,
  request_declined: <XCircle className="h-5 w-5" />,
  request_completed: <PackageCheck className="h-5 w-5" />,
  cash_disbursement: <Banknote className="h-5 w-5" />,
  cash_return: <RotateCcw className="h-5 w-5" />,
  purchase_order_pending: <ClipboardList className="h-5 w-5" />,
  purchase_order_approved: <ThumbsUp className="h-5 w-5" />,
  purchase_order_declined: <ThumbsDown className="h-5 w-5" />,
  purchase_order_cancelled: <XCircle className="h-5 w-5" />,
  late_interest: <Percent className="h-5 w-5" />,
  request_item_approved: <CheckCircle2 className="h-5 w-5" />,
  request_item_declined: <XCircle className="h-5 w-5" />,
  request_item_changed: <Info className="h-5 w-5" />,
  inventory_stock_alert: <PackageX className="h-5 w-5" />,
  wake_items_overdue: <AlertTriangle className="h-5 w-5" />,
}

const COLORS: Record<string, string> = {
  general: "bg-gray-500/10 text-gray-500",
  request_submitted: "bg-indigo-500/10 text-indigo-500",
  request_approved: "bg-green-500/10 text-green-500",
  request_declined: "bg-red-500/10 text-red-500",
  request_completed: "bg-emerald-500/10 text-emerald-500",
  cash_disbursement: "bg-cyan-500/10 text-cyan-500",
  cash_return: "bg-amber-500/10 text-amber-600",
  purchase_order_pending: "bg-amber-500/10 text-amber-500",
  purchase_order_approved: "bg-green-500/10 text-green-500",
  purchase_order_declined: "bg-red-500/10 text-red-500",
  purchase_order_cancelled: "bg-zinc-500/10 text-zinc-500",
  late_interest: "bg-red-500/10 text-red-500",
  request_item_approved: "bg-green-500/10 text-green-500",
  request_item_declined: "bg-red-500/10 text-red-500",
  request_item_changed: "bg-amber-500/10 text-amber-500",
  inventory_stock_alert: "bg-amber-500/10 text-amber-600",
  wake_items_overdue: "bg-red-500/10 text-red-500",
}

function formatTimeAgo(iso: string) {
  const mins = Math.floor((Date.now() - new Date(iso).getTime()) / 60000)
  if (mins < 1) return "Just now"
  if (mins < 60) return `${mins}m ago`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return `${hours}h ago`
  return `${Math.floor(hours / 24)}d ago`
}

interface NotificationListProps {
  title: string
  description?: string
}

/**
 * Full-page notification feed, shared by the admin and PC "view all" routes.
 */
export function NotificationList({ title, description }: NotificationListProps) {
  const navigate = useNavigate()
  const { notifications, loading, unreadCount, markAsRead, markAllAsRead } =
    useNotificationsContext()

  function handleClick(notif: AppNotification) {
    if (!notif.isRead) markAsRead(notif.id)
    if (notif.link) navigate(notif.link)
  }

  return (
    <div className="container mx-auto max-w-4xl space-y-6 px-4 py-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold">{title}</h1>
          <p className="text-sm text-muted-foreground">
            {description ??
              (unreadCount > 0
                ? `You have ${unreadCount} unread alerts`
                : "You're all caught up!")}
          </p>
        </div>
        {unreadCount > 0 && (
          <Button variant="outline" onClick={markAllAsRead} className="cursor-pointer">
            <CheckCheck className="mr-2 h-4 w-4" /> Mark all as read
          </Button>
        )}
      </div>

      {loading && (
        <div className="py-10 text-center text-muted-foreground">Loading...</div>
      )}

      {!loading && notifications.length === 0 && (
        <div className="flex flex-col items-center justify-center gap-3 rounded-xl border py-16">
          <Bell className="h-10 w-10 text-muted-foreground/30" />
          <p className="text-sm font-medium">No notifications yet</p>
        </div>
      )}

      {!loading && notifications.length > 0 && (
        <div className="space-y-3">
          {notifications.map((notif) => (
            <Card
              key={notif.id}
              onClick={() => handleClick(notif)}
              className={`cursor-pointer transition-all hover:border-primary hover:shadow-md ${
                !notif.isRead ? "border-l-4 border-l-primary bg-primary/5" : ""
              }`}
            >
              <CardContent className="flex items-start gap-4 p-4">
                <div
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${
                    COLORS[notif.type] || COLORS.general
                  }`}
                >
                  {ICONS[notif.type] || ICONS.general}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-semibold">{notif.title}</h3>
                      {!notif.isRead && (
                        <Badge className="h-2 w-2 rounded-full bg-primary p-0" />
                      )}
                    </div>
                    <span className="shrink-0 text-xs text-muted-foreground">
                      {formatTimeAgo(notif.createdAt)}
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-muted-foreground">{notif.message}</p>
                  {notif.link && (
                    <div className="mt-2 flex items-center gap-1 text-xs font-medium text-primary">
                      View details <ChevronRight className="h-3 w-3" />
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
