import { Outlet, Link, useLocation, useNavigate } from "react-router-dom"
import { Button } from "@/components/ui/button"
import { Hammer, History, LayoutDashboard, LogOut } from "lucide-react"
import { useAuth } from "@/contexts/AuthContext"
import { logout } from "@/services/auth.service"
import { toast } from "sonner"
import type { AxiosError } from "axios"

const navItems = [
  { name: "Dashboard", url: "/carpenter/dashboard", icon: LayoutDashboard },
  { name: "History", url: "/carpenter/history", icon: History },
]

const CarpenterLayout = () => {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const { user, setUser } = useAuth()

  const fName = user?.employee?.f_name ?? ""
  const lName = user?.employee?.l_name ?? ""

  async function handleLogout() {
    try {
      await logout()
      setUser(null)
      navigate("/auth/login")
    } catch (error) {
      const axiosError = error as AxiosError<{ message?: string }>
      toast.error(axiosError.response?.data?.message ?? "Logout failed")
    }
  }

  return (
    <div className="flex min-h-screen">
      {/* Sidebar */}
      <aside className="flex w-64 flex-col border-r bg-background">
        <div className="flex items-center gap-3 border-b px-4 py-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-orange-600 text-white">
            <Hammer className="h-5 w-5" />
          </div>
          <div className="flex flex-col leading-tight">
            <span className="text-sm font-semibold">Carpenter Portal</span>
            <span className="text-xs text-muted-foreground">
              Build with precision
            </span>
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

        <div className="border-t p-3">
          <div className="mb-2 flex flex-col px-2">
            <span className="text-sm font-medium">
              {fName} {lName}
            </span>
            <span className="text-xs text-muted-foreground">Carpenter</span>
          </div>
          <Button
            variant="outline"
            size="sm"
            className="w-full cursor-pointer"
            onClick={handleLogout}
          >
            <LogOut className="mr-2 h-4 w-4" />
            Logout
          </Button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-auto bg-muted/20">
        <Outlet />
      </main>
    </div>
  )
}

export default CarpenterLayout