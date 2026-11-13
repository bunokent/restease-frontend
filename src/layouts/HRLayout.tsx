import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar.tsx"
import { Outlet, useLocation, useNavigation, useNavigate } from "react-router-dom" 
import { LoaderPinwheel, LogOut, ChevronDown, WifiOff, Bell, KeyRound } from "lucide-react" 
import HRSidebar from "@/components/sidebars/HRSidebar.tsx"
import ChangePasswordDialog from "@/components/auth/ChangePasswordDialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { useAuth } from "@/contexts/AuthContext.tsx"
import { logout } from "@/services/auth.service.ts"
import { useState } from "react"
import type { AxiosError } from "axios"
import { toast } from "sonner"
import { useOnlineStatus } from "@/hooks/useOnlineStatus"
import { useNotificationsContext } from "@/contexts/NotificationsContext"

import { NotificationBell } from "@/components/NotificationBell"

// Keys are everything after "/hr/"
const PAGE_META: Record<string, { title: string; subtitle: string }> = {
  dashboard: { title: "Dashboard", subtitle: "Overview & analytics" },
  notifications: { title: "Notifications", subtitle: "View your recent alerts and updates" },
  employees: { title: "Employees", subtitle: "Manage employee records" },
  roles: { title: "Roles & Permissions", subtitle: "Manage access control" },
  payroll: { title: "Task-based Payroll", subtitle: "Generate & manage payslips" },
  "payroll/history": { title: "Payslip History", subtitle: "Browse & search past payslips" },
  paylips: { title: "Payslip History", subtitle: "Browse & search past payslips" },
  payslips: { title: "Payslip History", subtitle: "Browse & search past payslips" },
  "cash-requests": { title: "Cash Advances", subtitle: "Track released cash advances by payment status" },
  "cash_advance": { title: "Cash Advances", subtitle: "Track released cash advances by payment status" },
  "cash-returns": { title: "Cash Returns", subtitle: "Unused cash you returned against cash disbursements" },
  request: { title: "Requests", subtitle: "Submit and track your requests" },
}

function resolveMeta(pathname: string) {
  const segments = pathname.split("/").filter(Boolean).slice(1)

  if (segments.length > 0 && segments[0] === "payslips") {
    return { title: "Payslip History", subtitle: "Browse & search past payslips" }
  }
  if (segments.length > 0 && segments[0] === "paylips") {
    return { title: "Payslip History", subtitle: "Browse & search past payslips" }
  }

  for (let i = segments.length; i >= 1; i--) {
    const key = segments.slice(0, i).join("/")
    if (PAGE_META[key]) return PAGE_META[key]
  }

  return { title: "Dashboard", subtitle: "Overview & analytics" }
}

const HRLayout = () => {
  const navigation = useNavigation()
  const { pathname } = useLocation()
  const navigate = useNavigate() // 
  const { user, setUser } = useAuth()
  const [loggingOut, setLoggingOut] = useState(false)
  const [openChangePassword, setOpenChangePassword] = useState(false)
  const isOnline = useOnlineStatus()
  const { unreadCount } = useNotificationsContext()
  
  const isLoading = navigation.state === "loading" && navigation.location?.pathname !== pathname

  const meta = resolveMeta(pathname)

  const fName = user?.employee?.f_name ?? ""
  const lName = user?.employee?.l_name ?? ""
  const email = user?.email ?? ""
  const primaryRole = user?.active_role_display ?? "User"
  const initial = fName?.[0]?.toUpperCase() ?? "U"

  async function handleLogout() {
    setLoggingOut(true)
    try {
      await logout()
      setUser(null)
    } catch (error) {
      const axiosError = error as AxiosError<{ message: string }>
      toast.error(axiosError.response?.data?.message ?? "Logout failed")
    } finally {
      setLoggingOut(false)
    }
  }

  return (
    <SidebarProvider>
      <HRSidebar />

      <main className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-10 flex h-16 items-center justify-between gap-4 border-b border-border bg-background/80 px-6 backdrop-blur-sm">
          <div className="flex min-w-0 items-center gap-3">
            <SidebarTrigger className="-ml-2 shrink-0" />
            <div className="h-6 w-px bg-border" />
            <div className="flex min-w-0 flex-col leading-tight">
              <h1 className="truncate text-base font-semibold tracking-tight text-foreground">
                {meta.title}
              </h1>
              <p className="truncate text-xs text-muted-foreground">
                {meta.subtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {!isOnline && (
              <span className="hidden items-center gap-1.5 rounded-full bg-red-500/10 px-3 py-1 text-xs font-medium text-red-600 sm:inline-flex" title="You are offline">
                <WifiOff className="h-3.5 w-3.5" />
                Offline
              </span>
            )}

            {/*  1. STANDALONE BELL IN THE HEADER  */}
            <NotificationBell />
            
            <div className="hidden sm:block h-6 w-px bg-border" />

            <DropdownMenu>
              <DropdownMenuTrigger className="flex cursor-pointer items-center gap-3 rounded-lg px-2 py-1.5 transition-colors outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring">
                <div className="relative shrink-0">
                  <div className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-600 text-sm font-semibold text-white ring-2 ring-blue-600/20">
                    {initial}
                  </div>
                  <span
                    className={
                      "absolute -right-0.5 -bottom-0.5 h-3 w-3 rounded-full ring-2 ring-background " +
                      (isOnline ? "bg-green-500" : "bg-gray-400")
                    }
                    title={isOnline ? "Online" : "Offline"}
                  />
                </div>
                <div className="hidden min-w-0 flex-col items-start leading-tight sm:flex">
                  <span className="truncate text-sm font-medium text-foreground">
                    {fName || "User"}
                  </span>
                  <span className="truncate text-xs text-muted-foreground">
                    {primaryRole}
                  </span>
                </div>
                <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground transition-transform data-[state=open]:rotate-180" />
              </DropdownMenuTrigger>

              <DropdownMenuContent align="end" className="w-64">
                <DropdownMenuGroup>
                  <DropdownMenuLabel className="flex items-center gap-3 py-2">
                    <div className="relative shrink-0">
                      <div className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-600 text-sm font-semibold text-white">
                        {initial}
                      </div>
                      <span
                        className={
                          "absolute -right-0.5 -bottom-0.5 h-3 w-3 rounded-full ring-2 ring-popover " +
                          (isOnline ? "bg-green-500" : "bg-gray-400")
                        }
                      />
                    </div>
                    <div className="flex min-w-0 flex-col leading-tight">
                      <span className="truncate text-sm font-semibold text-foreground">
                        {fName} {lName}
                      </span>
                      <span className="truncate text-xs font-normal text-muted-foreground">
                        {email}
                      </span>
                    </div>
                  </DropdownMenuLabel>
                </DropdownMenuGroup>

                <DropdownMenuSeparator />

                {/* Connection status row */}
                <div className="flex items-center justify-between px-2 py-2">
                  <span className="text-xs font-medium text-muted-foreground">
                    Status
                  </span>
                  <span
                    className={
                      "inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-medium " +
                      (isOnline
                        ? "bg-green-500/10 text-green-600"
                        : "bg-gray-500/10 text-gray-500")
                    }
                  >
                    <span
                      className={
                        "h-1.5 w-1.5 rounded-full " +
                        (isOnline ? "bg-green-500" : "bg-gray-400")
                      }
                    />
                    {isOnline ? "Online" : "Offline"}
                  </span>
                </div>

                <DropdownMenuSeparator />

                {/*  2. NOTIFICATION BUTTON IN THE DROPDOWN */}
                <DropdownMenuItem
                  onClick={() => navigate("/hr/notifications")}
                  className="cursor-pointer font-medium flex items-center justify-between"
                >
                  <div className="flex items-center">
                    <Bell className="mr-2 h-4 w-4 text-muted-foreground" />
                    Notifications
                  </div>
                  {unreadCount > 0 && (
                    <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1.5 text-[10px] font-bold text-white">
                      {unreadCount > 99 ? "99+" : unreadCount}
                    </span>
                  )}
                </DropdownMenuItem>

                <DropdownMenuSeparator />

                <DropdownMenuItem
                  onClick={() => setOpenChangePassword(true)}
                  className="cursor-pointer font-medium"
                >
                  <KeyRound className="mr-2 h-4 w-4" />
                  Change Password
                </DropdownMenuItem>

                <DropdownMenuSeparator />

                <DropdownMenuItem
                  onClick={handleLogout}
                  disabled={loggingOut}
                  variant="destructive"
                  className="cursor-pointer font-medium"
                >
                  <LogOut className="mr-2 h-4 w-4" />
                  {loggingOut ? "Logging out…" : "Logout"}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        <div className="flex flex-1 flex-col bg-muted dark:bg-background">
          {isLoading ? (
            <div className="flex flex-1 items-center justify-center py-24">
              <div className="flex flex-col items-center gap-3">
                <LoaderPinwheel
                  className="h-8 w-8 animate-spin text-primary"
                  strokeWidth={1.75}
                />
                <p className="animate-pulse text-xs text-muted-foreground">
                  Loading…
                </p>
              </div>
            </div>
          ) : (
            <Outlet />
          )}
        </div>
      </main>

      <ChangePasswordDialog
        open={openChangePassword}
        setOpen={setOpenChangePassword}
      />
    </SidebarProvider>
  )
}

export default HRLayout