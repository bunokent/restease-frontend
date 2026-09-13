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
  Boxes,
  Cuboid,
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
    name: "Item Inventories",
    url: "/pc/inventory/items",
    icon: <Warehouse />,
    data: "inventory/items",
  },
  {
    name: "Casket Inventories",
    url: "/pc/inventory/caskets",
    icon: <Cuboid />,
    data: "inventories/caskets",
  },
  {
    name: "Delivery",
    url: "/pc/deliveries",
    icon: <Truck />,
    data: "deliveries",
  },
]

const PCSidebar = () => {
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
      <SidebarHeader className="border-b border-sidebar-border">
        <div className="flex items-center gap-3 px-2 py-4">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-600 text-white shadow-sm">
            <Boxes className="h-5 w-5" strokeWidth={2.25} />
          </div>
          <div className="flex min-w-0 flex-col leading-tight">
            <span className="truncate text-sm font-semibold text-sidebar-foreground">
              Prop. Custodian Portal
            </span>
            <span className="truncate text-xs text-muted-foreground">
              Purchasing & Inventory Management
            </span>
          </div>
        </div>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel className="px-3 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
            Administration
          </SidebarGroupLabel>

          <SidebarGroupContent>
            <SidebarMenu className="gap-1">
              {sidebarNavigations.map((nav) => {
                const isActive = activeBtn.includes(nav.data)
                return (
                  <SidebarMenuItem key={nav.name}>
                    <SidebarMenuButton
                      isActive={isActive}
                      className="h-11 rounded-lg px-3 text-sm font-medium transition-colors data-[active=true]:bg-sidebar-accent data-[active=true]:text-sidebar-accent-foreground"
                      render={
                        <Link
                          to={nav.url}
                          onClick={() => setActiveBtn(nav.data)}
                          className="flex w-full items-center gap-3"
                        >
                          <span
                            className={
                              isActive
                                ? "text-primary [&_svg]:size-4 [&_svg]:shrink-0"
                                : "text-muted-foreground [&_svg]:size-4 [&_svg]:shrink-0"
                            }
                          >
                            {nav.icon}
                          </span>
                          <span className="flex-1 truncate">{nav.name}</span>
                          {isActive && (
                            <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-blue-500" />
                          )}
                        </Link>
                      }
                    />
                  </SidebarMenuItem>
                )
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="border-t border-sidebar-border">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              className="h-11 cursor-pointer rounded-lg px-3 text-sm font-medium text-destructive hover:bg-destructive/10 hover:text-destructive [&_svg]:size-4"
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

export default PCSidebar
