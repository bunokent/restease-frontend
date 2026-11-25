import { useNavigate } from "react-router-dom"
import {
  Bell,
  CheckCheck,
  CheckCircle2,
  FileText,
  Info,
  XCircle,
  PackageCheck,
  UserPlus,
  UserMinus,
  Banknote,
  ClipboardList,
  ThumbsUp,
  ThumbsDown,
  RotateCcw,
  Percent,
  PackageX,
  Truck,
  AlertTriangle,
} from "lucide-react"
import { Badge } from "@/components/ui/badge"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { useNotificationsContext } from "@/contexts/NotificationsContext"

const ICONS: Record<string, React.ReactNode> = {
  job_assigned: <FileText className="h-4 w-4" />,
  job_accepted: <FileText className="h-4 w-4" />,
  job_completed: <CheckCircle2 className="h-4 w-4" />,
  job_status_changed: <FileText className="h-4 w-4" />,
  general: <Info className="h-4 w-4" />,
  request_submitted: <FileText className="h-4 w-4" />,
  request_approved: <CheckCircle2 className="h-4 w-4" />,
  request_declined: <XCircle className="h-4 w-4" />,
  request_completed: <PackageCheck className="h-4 w-4" />,
  request_cancelled: <XCircle className="h-4 w-4" />,
  employee_added: <UserPlus className="h-4 w-4" />,
  employee_status_changed: <UserMinus className="h-4 w-4" />,
  cash_disbursement: <Banknote className="h-4 w-4" />,
  cash_return: <RotateCcw className="h-4 w-4" />,
  announcement: <Bell className="h-4 w-4" />,
  purchase_order_pending: <ClipboardList className="h-4 w-4" />,
  purchase_order_approved: <ThumbsUp className="h-4 w-4" />,
  purchase_order_declined: <ThumbsDown className="h-4 w-4" />,
  purchase_order_cancelled: <XCircle className="h-4 w-4" />,
  late_interest: <Percent className="h-4 w-4" />,
  request_item_approved: <CheckCircle2 className="h-4 w-4" />,
  request_item_declined: <XCircle className="h-4 w-4" />,
  request_item_changed: <Info className="h-4 w-4" />,
  inventory_stock_alert: <PackageX className="h-4 w-4" />,
  equipment_dispatch_requested: <Truck className="h-4 w-4" />,
  wake_items_overdue: <AlertTriangle className="h-4 w-4" />,
}

const COLORS: Record<string, string> = {
  job_assigned: "bg-blue-500/10 text-blue-500",
  job_accepted: "bg-yellow-500/10 text-yellow-500",
  job_completed: "bg-green-500/10 text-green-500",
  job_status_changed: "bg-purple-500/10 text-purple-500",
  general: "bg-gray-500/10 text-gray-500",
  request_submitted: "bg-indigo-500/10 text-indigo-500",
  request_approved: "bg-green-500/10 text-green-500",
  request_declined: "bg-red-500/10 text-red-500",
  request_completed: "bg-emerald-500/10 text-emerald-500",
  request_cancelled: "bg-zinc-500/10 text-zinc-500",
  employee_added: "bg-teal-500/10 text-teal-500",
  employee_status_changed: "bg-orange-500/10 text-orange-500",
  cash_disbursement: "bg-cyan-500/10 text-cyan-500",
  cash_return: "bg-amber-500/10 text-amber-600",
  announcement: "bg-blue-500/10 text-blue-500",
  purchase_order_pending: "bg-amber-500/10 text-amber-500",
  purchase_order_approved: "bg-green-500/10 text-green-500",
  purchase_order_declined: "bg-red-500/10 text-red-500",
  purchase_order_cancelled: "bg-zinc-500/10 text-zinc-500",
  late_interest: "bg-red-500/10 text-red-500",
  request_item_approved: "bg-green-500/10 text-green-500",
  request_item_declined: "bg-red-500/10 text-red-500",
  request_item_changed: "bg-amber-500/10 text-amber-500",
  inventory_stock_alert: "bg-amber-500/10 text-amber-600",
  equipment_dispatch_requested: "bg-blue-500/10 text-blue-500",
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

interface NotificationDropdownProps {
  /** Where the "View all notifications" action navigates. */
  viewAllLink: string
}

/**
 * Bell + dropdown used in the role top bars. Receives its data from the shared
 * NotificationsContext, which is fed in real time over Reverb.
 */
export function NotificationDropdown({ viewAllLink }: NotificationDropdownProps) {
  const navigate = useNavigate()
  const { notifications, loading, unreadCount, markAsRead, markAllAsRead } =
    useNotificationsContext()

  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="relative flex h-9 w-9 cursor-pointer items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring overflow-visible">
        <Bell className="h-5 w-5" />
        {unreadCount > 0 && (
          <span className="absolute right-1 top-1 z-10 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[9px] font-bold text-white">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </DropdownMenuTrigger>

      <DropdownMenuContent className="w-80 p-0 sm:w-96" align="end">
        <DropdownMenuGroup>
          <DropdownMenuLabel className="flex items-center justify-between border-b px-4 py-3">
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-semibold">Notifications</h3>
              {unreadCount > 0 && (
                <Badge variant="secondary" className="h-5 px-1.5 text-[10px]">
                  {unreadCount} new
                </Badge>
              )}
            </div>
            {unreadCount > 0 && (
              <button
                className="cursor-pointer text-xs font-medium text-primary hover:underline"
                onClick={(e) => {
                  e.preventDefault()
                  markAllAsRead()
                }}
              >
                Mark all as read
              </button>
            )}
          </DropdownMenuLabel>
        </DropdownMenuGroup>

        <DropdownMenuSeparator className="m-0" />

        <div className="max-h-[350px] overflow-y-auto">
          {loading ? (
            <div className="flex h-[200px] items-center justify-center text-sm text-muted-foreground">
              Loading...
            </div>
          ) : notifications.length === 0 ? (
            <div className="flex h-[200px] flex-col items-center justify-center gap-2 text-muted-foreground">
              <Bell className="h-8 w-8 opacity-20" />
              <p className="text-sm">No notifications yet.</p>
            </div>
          ) : (
            <div className="flex flex-col">
              {notifications.map((notif) => (
                <DropdownMenuItem
                  key={notif.id}
                  onClick={() => {
                    if (!notif.isRead) markAsRead(notif.id)
                    if (notif.link) navigate(notif.link)
                  }}
                  className={`flex cursor-pointer items-start gap-3 rounded-none border-b px-4 py-3 transition-colors last:border-0 focus:bg-muted/50 ${
                    !notif.isRead ? "bg-primary/5" : ""
                  }`}
                >
                  <div
                    className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
                      COLORS[notif.type] || COLORS.general
                    }`}
                  >
                    {ICONS[notif.type] || ICONS.general}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <p
                        className={`truncate text-xs ${
                          !notif.isRead
                            ? "font-semibold"
                            : "font-medium text-muted-foreground"
                        }`}
                      >
                        {notif.title}
                      </p>
                      <span className="shrink-0 text-[10px] text-muted-foreground">
                        {formatTimeAgo(notif.createdAt)}
                      </span>
                    </div>
                    <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">
                      {notif.message}
                    </p>
                  </div>
                  {!notif.isRead && (
                    <div className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-primary" />
                  )}
                </DropdownMenuItem>
              ))}
            </div>
          )}
        </div>

        <DropdownMenuSeparator className="m-0" />

        <DropdownMenuItem
          className="flex w-full cursor-pointer items-center justify-center rounded-none py-3 text-xs font-medium text-primary focus:bg-primary/10 focus:text-primary"
          onClick={() => navigate(viewAllLink)}
        >
          <CheckCheck className="mr-2 h-4 w-4" />
          View All Notifications
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
