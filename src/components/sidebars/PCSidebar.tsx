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
  ScrollText,
  Warehouse,
  Truck,
} from "lucide-react"

import { Link, Navigate, useLocation } from "react-router-dom"
import { useAuth } from "@/contexts/AuthContext.tsx"
import { logout } from "@/services/auth.service.ts"
import type { AxiosError } from "axios"
import { useState } from "react"

const sidebarNavigations = [
  {
    name: "Dashboard",
    url: "/pc/dashboard",
    icon: <LayoutDashboard />,
    data: "dashboard",
  },
  {
    name: "Supplier",
    url: "/pc/suppliers",
    icon: <Users />,
    data: "suppliers",
  },
  {
    name: "Purchase Requests",
    url: "/pc/purchase-requests",
    icon: <ScrollText />,
    data: "purchase-requests",
  },
  {
    name: "Purchase Orders",
    url: "/pc/purchase-orders",
    icon: <ShoppingCart />,
    data: "purchase-orders",
  },
  {
    name: "Inventory",
    url: "/pc/inventory",
    icon: <Warehouse />,
    data: "inventory",
  },
  {
    name: "Delivery",
    url: "/pc/deliveries",
    icon: <Truck />,
    data: "deliveries",
  },
]

const HRSidebar = () => {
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
          <span className="text-lg font-bold">Prop. Custodian Portal</span>
          <span className="text-xs text-muted-foreground">
            Purchasing & Inventory Management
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

export default HRSidebar
