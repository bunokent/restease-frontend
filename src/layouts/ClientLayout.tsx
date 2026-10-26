import { useState } from "react"
import { Link, Outlet, useLocation, useNavigate } from "react-router-dom"
import type { AxiosError } from "axios"
import { Download, Heart, LayoutDashboard, LogOut } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { useAuth } from "@/contexts/AuthContext"
import { logout } from "@/services/auth.service"

const navItems = [
  { name: "Portal", url: "/client/portal", icon: LayoutDashboard },
]

const ClientLayout = () => {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const { user, setUser } = useAuth()
  const [loggingOut, setLoggingOut] = useState(false)

  const client = user?.client
  const firstName = client?.f_name ?? ""
  const lastName = client?.l_name ?? ""
  const email = user?.email ?? ""

  const fullName =
    [firstName, lastName].filter(Boolean).join(" ") ||
    email.split("@")[0] ||
    "Client"

  const initials =
    [firstName, lastName]
      .filter(Boolean)
      .map((part) => part.charAt(0))
      .join("")
      .toUpperCase() ||
    email.charAt(0).toUpperCase() ||
    "C"

  async function handleLogout() {
    setLoggingOut(true)

    try {
      await logout()
      setUser(null)
      navigate("/auth/login")
    } catch (error) {
      const axiosError = error as AxiosError<{ message?: string }>
      toast.error(axiosError.response?.data?.message ?? "Logout failed")
    } finally {
      setLoggingOut(false)
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-background md:flex-row">
      {/* Client sidebar — only the Portal is available */}
      <aside className="flex w-full shrink-0 flex-col border-b bg-background md:w-64 md:border-r md:border-b-0">
        <div className="flex items-center gap-3 border-b px-4 py-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <Heart className="h-5 w-5" />
          </div>
          <div className="flex flex-col leading-tight">
            <span className="text-sm font-semibold">St. William</span>
            <span className="text-xs text-muted-foreground">Client Portal</span>
          </div>
        </div>

        <nav className="flex-1 space-y-1 p-3">
          {navItems.map((item) => {
            const isActive = pathname.startsWith(item.url)
            const Icon = item.icon

            return (
              <Link
                key={item.name}
                to={item.url}
                className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                  isActive
                    ? "bg-accent text-accent-foreground"
                    : "text-muted-foreground hover:bg-accent/50 hover:text-accent-foreground"
                }`}
              >
                <Icon className="h-4 w-4" />
                {item.name}
              </Link>
            )
          })}
        </nav>

        <div className="space-y-3 border-t p-3">
          <div className="flex items-center gap-3 px-2">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground">
              {initials}
            </div>
            <div className="flex min-w-0 flex-col leading-tight">
              <span className="truncate text-sm font-medium">{fullName}</span>
              <span className="truncate text-xs text-muted-foreground">Client</span>
            </div>
          </div>

          <div className="space-y-1">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="w-full"
              disabled
              title="The Restease mobile app is coming soon"
            >
              <Download className="mr-2 h-4 w-4" />
              Download App
            </Button>
            <p className="text-center text-[11px] text-muted-foreground">
              Coming soon for iOS and Android
            </p>
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            className="w-full cursor-pointer"
            onClick={handleLogout}
            disabled={loggingOut}
          >
            <LogOut className="mr-2 h-4 w-4" />
            {loggingOut ? "Logging out…" : "Logout"}
          </Button>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex min-w-0 flex-1 overflow-auto bg-muted/20">
        <Outlet />
      </main>
    </div>
  )
}

export default ClientLayout
