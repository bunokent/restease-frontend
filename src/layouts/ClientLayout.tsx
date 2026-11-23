import { Link, useLocation, useNavigate, Outlet } from "react-router-dom"
import { ClipboardList, FileText, Home, LogOut, Package, Settings } from "lucide-react"
import { useAuth } from "@/contexts/AuthContext"
import { Button } from "@/components/ui/button"
import { logout } from "@/services/auth.service"
import { cn } from "@/lib/utils"
import { toast } from "sonner"

const TABS = [
  { name: "dashboard", title: "Home", path: "/client", icon: Home },
  {
    name: "packages",
    title: "Packages",
    path: "/client/packages",
    icon: Package,
  },
  {
    name: "invoices",
    title: "Invoices",
    path: "/client/invoices",
    icon: FileText,
  },
  {
    name: "pre-orders",
    title: "Pre-orders",
    path: "/client/pre-orders",
    icon: ClipboardList,
  },
  {
    name: "settings",
    title: "Settings",
    path: "/client/settings",
    icon: Settings,
  },
] as const

/**
 * Client shell layout. Mobile-first: a compact app bar, a fixed bottom tab bar
 * on phones, and inline tab navigation on desktop (mirrors the mobile client
 * tab layout). Renders the active client page via <Outlet />.
 */
export default function ClientLayout() {
  const { user, setUser } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()

  // Match the most specific route so "/client" does not swallow children.
  const activeTab =
    [...TABS]
      .reverse()
      .find(
        (tab) =>
          location.pathname === tab.path ||
          location.pathname.startsWith(`${tab.path}/`)
      ) ?? TABS[0]

  const handleLogout = async () => {
    try {
      await logout()
      setUser(null)
      navigate("/auth/login")
    } catch {
      toast.error("Logout failed. Please try again.")
    }
  }

  const displayName =
    [user?.client?.f_name, user?.client?.l_name].filter(Boolean).join(" ") ||
    "Client"
  const initial = (
    user?.client?.f_name?.charAt(0) ||
    user?.email?.charAt(0) ||
    "C"
  ).toUpperCase()

  return (
    <div className="min-h-screen bg-muted/30">
      {/* Top app bar */}
      <header className="sticky top-0 z-30 border-b border-border bg-background/90 backdrop-blur supports-[backdrop-filter]:bg-background/70">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 px-4 sm:h-16 sm:px-6">
          {/* Brand */}
          <Link to="/client" className="flex min-w-0 items-center gap-2">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-[11px] font-bold text-primary-foreground">
              SW
            </span>
            <span className="min-w-0 leading-tight">
              <span className="block truncate text-sm font-bold tracking-tight text-foreground sm:text-base">
                St. William
              </span>
              <span className="hidden text-[11px] font-light text-muted-foreground sm:block">
                Funeral Homes
              </span>
            </span>
          </Link>

          {/* Desktop tabs */}
          <nav className="hidden items-center gap-1 md:flex">
            {TABS.map((tab) => {
              const Icon = tab.icon
              const isActive = activeTab.name === tab.name
              return (
                <Link
                  key={tab.name}
                  to={tab.path}
                  className={cn(
                    "flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium transition-colors",
                    isActive
                      ? "bg-primary text-primary-foreground shadow-sm"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground"
                  )}
                >
                  <Icon className="h-4 w-4" />
                  <span>{tab.title}</span>
                </Link>
              )
            })}
          </nav>

          {/* Account */}
          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <div className="hidden text-right lg:block">
              <p className="max-w-[12rem] truncate text-sm font-semibold text-foreground">
                {displayName}
              </p>
              <p className="max-w-[12rem] truncate text-xs text-muted-foreground">
                {user?.email}
              </p>
            </div>
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/10 text-sm font-bold text-primary">
              {initial}
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={handleLogout}
              className="h-9 w-9 text-muted-foreground hover:text-destructive"
              aria-label="Logout"
            >
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </header>

      {/* Page content — extra bottom padding leaves room for the mobile tabs */}
      <main className="mx-auto w-full max-w-6xl px-4 pt-5 pb-24 sm:px-6 sm:pt-6 md:pb-10">
        <Outlet />
      </main>

      {/* Mobile bottom tab bar */}
      <nav
        aria-label="Client navigation"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80 md:hidden"
      >
        <div className="mx-auto grid max-w-md grid-cols-5 px-1 pt-1.5 pb-[max(env(safe-area-inset-bottom),0.35rem)]">
          {TABS.map((tab) => {
            const Icon = tab.icon
            const isActive = activeTab.name === tab.name
            return (
              <Link
                key={tab.name}
                to={tab.path}
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  "flex flex-col items-center gap-1 rounded-xl px-1 py-1.5 text-[11px] font-semibold transition-colors",
                  isActive
                    ? "text-primary"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <span
                  className={cn(
                    "flex h-8 w-12 items-center justify-center rounded-full transition-colors",
                    isActive && "bg-primary/10"
                  )}
                >
                  <Icon className="h-[18px] w-[18px]" />
                </span>
                <span className="truncate">{tab.title}</span>
              </Link>
            )
          })}
        </div>
      </nav>
    </div>
  )
}
