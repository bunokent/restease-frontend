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
  ShoppingCart,
  ScrollText,
  Warehouse,
  Truck,
  Boxes,
} from "lucide-react"

import { Link, useLocation } from "react-router-dom"
import { useEffect, useState } from "react"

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
    name: "Item Inventory",
    url: "/pc/inventory/items",
    icon: <Warehouse />,
    data: "inventory/items",
  },
  {
    name: "Casket Inventory",
    url: "/pc/inventory/caskets",
    icon: <Boxes />,
    data: "inventory/caskets",
  },
  {
    name: "Delivery",
    url: "/pc/deliveries",
    icon: <Truck />,
    data: "deliveries",
  },
  {
    name: "Announcements",
    url: "/pc/announcements",
    icon: <ScrollText />,
    // data: "announcements",
  },
]

const PCSidebar = () => {
  const { pathname } = useLocation()
  const [now, setNow] = useState(new Date())

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 30_000)
    return () => clearInterval(id)
  }, [])

  const dateStr = now.toLocaleDateString("en-US", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  })
  const timeStr = now.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  })

  // Deepest matching URL wins — future-proof against nested routes
  const activeUrl =
    sidebarNavigations
      .map((n) => n.url)
      .filter((u) => pathname === u || pathname.startsWith(u + "/"))
      .sort((a, b) => b.length - a.length)[0] ?? ""

  return (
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
              Purchasing & Inventory Ma…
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
                const isActive = nav.url === activeUrl
                return (
                  <SidebarMenuItem key={nav.name}>
                    <SidebarMenuButton
                      isActive={isActive}
                      className="h-11 rounded-lg px-3 text-sm font-medium transition-colors data-[active=true]:bg-sidebar-accent data-[active=true]:text-sidebar-accent-foreground"
                      render={
                        <Link
                          to={nav.url}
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
        <div className="flex flex-col gap-0.5 px-3 py-4">
          <span className="text-xs text-muted-foreground">{dateStr}</span>
          <span className="text-sm font-semibold text-foreground">
            {timeStr}
          </span>
        </div>
      </SidebarFooter>
    </Sidebar>
  )
}

export default PCSidebar
