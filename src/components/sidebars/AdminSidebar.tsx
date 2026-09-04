import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar"

import {
  LayoutDashboard,
  Users,
  LogOut,
  Loader2,
  ShoppingCart,
  Warehouse,
  Megaphone,
} from "lucide-react"

import { Link, Navigate, useLocation } from "react-router-dom"
import { useAuth } from "@/contexts/AuthContext.tsx"
import { logout } from "@/services/auth.service.ts"
import type { AxiosError } from "axios"
import { useState } from "react"

const sidebarNavigations = [
  {
    name: "Dashboard",
    url: "/admin/dashboard",
    icon: <LayoutDashboard />,
    data: "dashboard",
  },
  {
    name: "Suppliers",
    url: "/admin/suppliers",
    icon: <Users />,
    data: "suppliers",
  },
  {
    name: "Purchase Orders",
    url: "/admin/purchase-orders",
    icon: <ShoppingCart />,
    data: "purchase-orders",
  },
  {
    name: "Inventory",
    url: "/admin/inventory",
    icon: <Warehouse />,
    data: "inventory",
  },
  {
    name: "Clients",
    url: "/admin/clients",
    icon: <Users />,
    data: "clients",
  },
  {
    name: "Announcements",
    url: "/admin/clients/announcements",
    icon: <Megaphone />,
    data: "announcements",
  },
]

const AdminSidebar = () => {
  const { setUser } = useAuth()
  const [loading, setLoading] = useState<boolean>(false)
  const { pathname } = useLocation()
  const [activeBtn, setActiveBtn] = useState<string>(pathname)

  async function handleLogout() {
    setLoading(true)
    try {
      await logout()

      setUser(null)
      return <Navigate to="auth/login" />
    } catch (error) {
      const axiosError = error as AxiosError

      console.error(axiosError)
    } finally {
      setLoading(false)
    }
  }

  return loading ? (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm">
      <div className="flex flex-col items-center gap-4">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
        <p className="animate-pulse text-sm text-muted-foreground">
          Logging out...
        </p>
      </div>
    </div>
  ) : (
    <Sidebar>
      <SidebarHeader>
        <div className="flex flex-col px-2 py-3">
          <span className="text-lg font-bold">Admin Portal</span>
          <span className="text-xs text-muted-foreground">
            Administer your business.
          </span>
        </div>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Administration</SidebarGroupLabel>

          <SidebarGroupContent>
            <SidebarMenu>
              {sidebarNavigations.map((nav) => (
                <SidebarMenuItem key={nav.name}>
                  <SidebarMenuButton
                    render={
                      <Link to={nav.url} onClick={() => setActiveBtn(nav.data)}>
                        {nav.icon}
                        <span>{nav.name}</span>
                      </Link>
                    }
                    isActive={activeBtn.includes(nav.data)}
                  ></SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              className="text-destructive hover:text-destructive"
              onClick={handleLogout}
            >
              <LogOut className="size-4" />
              <span>Logout</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  )
}

export default AdminSidebar
