import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar.tsx"
import { Outlet, useLocation, useNavigation } from "react-router-dom"
import { LoaderPinwheel, LogOut, ChevronDown } from "lucide-react"
import AdminSidebar from "@/components/sidebars/AdminSidebar.tsx"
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
  announcements: {
    title: "Announcements",
    subtitle: "Publish updates and notices",
  },
  // ✅ MANUFACTURING
  manufacturing: {
    title: "Manufacturing",
    subtitle: "Manage caskets and production",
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
  const { state } = useNavigation()
  const { pathname } = useLocation()
  const { user, setUser } = useAuth()
  const [loggingOut, setLoggingOut] = useState(false)
  const isLoading = state === "loading"

  const meta = resolveMeta(pathname)

  const fName = user?.employee?.f_name ?? ""
  const lName = user?.employee?.l_name ?? ""
  const email = user?.email ?? ""
  const primaryRole = user?.roles?.[0]?.name ?? "User"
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

          {/* Profile dropdown — Logout only */}
          <DropdownMenu>
            <DropdownMenuTrigger className="flex cursor-pointer items-center gap-3 rounded-lg px-2 py-1.5 transition-colors outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-600 text-sm font-semibold text-white ring-2 ring-blue-600/20">
                {initial}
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

            <DropdownMenuContent align="end" className="w-60">
              <DropdownMenuGroup>
                <DropdownMenuLabel className="flex items-center gap-3 py-2">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-600 text-sm font-semibold text-white">
                    {initial}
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
        </header>

        {/* Content */}
        <div className="flex flex-1 flex-col">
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
    </SidebarProvider>
  )
}

export default AdminLayout