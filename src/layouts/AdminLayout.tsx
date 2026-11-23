import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar.tsx"
import { Outlet, useLocation, useNavigation } from "react-router-dom"
import { LoaderPinwheel, LogOut, ChevronDown, WifiOff, KeyRound } from "lucide-react"
import AdminSidebar from "@/components/sidebars/AdminSidebar.tsx"
import { AdminNotifications } from "@/components/notifications/AdminNotifications"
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

// Keys are everything after "/admin/"
const PAGE_META: Record<string, { title: string; subtitle: string }> = {
  dashboard: { title: "Dashboard", subtitle: "Overview & analytics" },
  suppliers: { title: "Suppliers", subtitle: "Manage supplier records" },
  "purchase-orders": {
    title: "Purchase Orders",
    subtitle: "Track orders and suppliers",
  },
  inventory: {
    title: "Inventory",
    subtitle: "Monitor stock across the business",
  },
  clients: { title: "Clients", subtitle: "Manage client records" },
  "pre-registrations": {
    title: "Pre-registrations",
    subtitle: "Review visitor registrations",
  },
  "pre-orders": {
    title: "Pre-orders",
    subtitle: "Review client package pre-orders",
  },
  announcements: {
    title: "Announcements",
    subtitle: "Publish updates and notices",
  },
  "service-packages": {
    title: "Service Packages",
    subtitle: "Manage bundled service packages",
  },
  inclusions: {
    title: "Inclusions",
    subtitle: "Manage service package inclusions",
  },

  caskets: {
    title: "Caskets",
    subtitle: "Manage caskets and production",
  },
  vehicles: {
    title: "Vehicles",
    subtitle: "Manage interment delivery vehicles",
  },
  cases: {
    title: "Cases",
    subtitle: "Manage cases and deceased profiles",
  },
  "cremation-records": {
    title: "Cremation Records",
    subtitle: "Process cremation services for cases",
  },
  "body-retrievals": {
    title: "Body Retrieval",
    subtitle: "Record arrivals and deceased profiles",
  },
  "embalmer-assignment": {
    title: "Embalmer Assignment",
    subtitle: "Assign embalmers to deceased profiles",
  },
  "job-requests": {
    title: "Job Requests",
    subtitle: "Review and process employee job requests",
  },
  "cash-requests": {
    title: "Cash Requests",
    subtitle: "Review and process employee cash requests",
  },
  "cash-returns": {
    title: "Cash Returns",
    subtitle: "Returned unused cash against disbursements",
  },
  "purchase-payments": {
    title: "Purchase Payments",
    subtitle: "Record & track pay-on-purchase and net 15 payments",
  },
  deliveries: {
    title: "Deliveries",
    subtitle: "Review incoming deliveries and returns",
  },
  "pay-rates": {
    title: "Pay Rates",
    subtitle: "Day & night rates per role",
  },
  payroll: {
    title: "Task-based Payroll",
    subtitle: "Generate & manage payslips",
  },
  "payroll/history": {
    title: "Payslip History",
    subtitle: "Browse & search past payslips",
  },
  "system-settings": {
    title: "System Settings",
    subtitle: "Configure system-wide parameters",
  },
}

function resolveMeta(pathname: string) {
  // Drop the role prefix (e.g. "admin")
  const segments = pathname.split("/").filter(Boolean).slice(1)

  // Try longest prefix first, then progressively shorter
  for (let i = segments.length; i >= 1; i--) {
    const key = segments.slice(0, i).join("/")
    if (PAGE_META[key]) return PAGE_META[key]
  }

  return { title: "Dashboard", subtitle: "Overview & analytics" }
}

const AdminLayout = () => {
  const navigation = useNavigation()
  const { pathname } = useLocation()
  const { user, setUser } = useAuth()
  const [loggingOut, setLoggingOut] = useState(false)
  const [openChangePassword, setOpenChangePassword] = useState(false)
  const isOnline = useOnlineStatus()
  // Only show the full-page loader when the route itself changes. A same-path
  // navigation (search, filters, pagination) just refreshes the loader data, so
  // the page and its table stay mounted instead of remounting.
  const isLoading =
    navigation.state === "loading" && navigation.location?.pathname !== pathname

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
      <AdminSidebar />

      <main className="flex min-w-0 flex-1 flex-col">
        {/* Top bar — background left as-is */}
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

          {/* Right side: offline indicator + profile dropdown */}
          <div className="flex items-center gap-3">
            {!isOnline && (
              <span
                className="hidden items-center gap-1.5 rounded-full bg-red-500/10 px-3 py-1 text-xs font-medium text-red-600 sm:inline-flex"
                title="You are offline"
              >
                <WifiOff className="h-3.5 w-3.5" />
                Offline
              </span>
            )}

            <AdminNotifications />

            <div className="hidden h-6 w-px bg-border sm:block" />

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

        {/* Content */}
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

export default AdminLayout
