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
  Warehouse,
  Megaphone,
  ShieldCheck,
  Factory,
  Package,
  Shield,
  Boxes,
  MapPin,
  Wallet,
  Briefcase,
  CalendarDays,
  AlertTriangle,
  Church,
} from "lucide-react"

import { Link, useLocation } from "react-router-dom"
import { useEffect, useMemo, useState } from "react"
import { fetchItemsLowStockCount } from "@/services/inventory.service"
import { fetchPendingPOCount } from "@/services/purchasing.service"
import { useAuth } from "@/contexts/AuthContext"
import { AdminPermission } from "@/constants/Permissions"

const AdminSidebar = () => {
  const { pathname } = useLocation()
  const { user } = useAuth()
  const [now, setNow] = useState(new Date())
  const [inventoryNotif, setInventoryNotif] = useState<number | null>(null)
  const [PONotif, setPONotif] = useState<number | null>(null)

  const userPermissions = user?.permissions?.map((p) => p.name) || []

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 30_000)
    return () => clearInterval(id)
  }, [])

  useEffect(() => {
    async function getStockCount() {
      try {
        const response = await fetchItemsLowStockCount()

        setInventoryNotif(response.data)
      } catch (error) {
        console.error(error)
      }
    }

    getStockCount()
  }, [])

  useEffect(() => {
    async function getPOCount() {
      try {
        const response = await fetchPendingPOCount()

        setPONotif(response.data)
      } catch (error) {
        console.error(error)
      }
    }

    getPOCount()
  }, [])

  const sidebarNavigations = useMemo(
    () => [
      {
        name: "Dashboard",
        url: "/admin/dashboard",
        icon: <LayoutDashboard />,
        data: "dashboard",
        notif: null as number | null,
        permission: null,
      },
      {
        name: "Employees",
        url: "/admin/employees",
        icon: <Users />,
        data: "employees",
        notif: null as number | null,
        permission: AdminPermission.CAN_MANAGE_EMPLOYEES,
      },
      {
        name: "Roles & Permissions",
        url: "/admin/roles",
        icon: <Shield />,
        data: "roles",
        notif: null as number | null,
        permission: AdminPermission.CAN_MANAGE_ROLES,
      },
      {
        name: "Suppliers",
        url: "/admin/suppliers",
        icon: <Users />,
        data: "suppliers",
        notif: null as number | null,
        permission: AdminPermission.CAN_MANAGE_SUPPLIERS,
      },
      {
        name: "Purchase Orders",
        url: "/admin/purchase-orders",
        icon: <ShoppingCart />,
        data: "purchase-orders",
        notif: PONotif,
        permission: AdminPermission.CAN_REVIEW_PURCHASE_ORDERS,
      },
      {
        name: "Cash Requests",
        url: "/admin/cash-requests",
        icon: <Wallet />,
        data: "cash-requests",
        notif: null as number | null,
        permission: null,
      },
      {
        name: "Job Requests",
        url: "/admin/job-requests",
        icon: <Briefcase />,
        data: "job-requests",
        notif: null as number | null,
        permission: null,
      },
      {
        name: "Item Inventory",
        url: "/admin/inventory/items",
        icon: <Warehouse />,
        data: "inventory/items",
        notif: inventoryNotif,
        permission: AdminPermission.CAN_MANAGE_ITEM_INVENTORY,
      },
      {
        name: "Casket Inventory",
        url: "/admin/inventory/caskets",
        icon: <Boxes />,
        data: "inventory/caskets",
        notif: null as number | null,
        permission: AdminPermission.CAN_MANAGE_CASKET_INVENTORY,
      },
      {
        name: "Caskets",
        url: "/admin/caskets",
        icon: <Factory />,
        data: "caskets",
        notif: null as number | null,
        permission: AdminPermission.CAN_MANAGE_MANUFACTURING,
      },
      {
        name: "Clients",
        url: "/admin/clients",
        icon: <Users />,
        data: "clients",
        notif: null as number | null,
        permission: AdminPermission.CAN_MANAGE_CLIENTS,
      },
      {
        name: "Service Packages",
        url: "/admin/service-packages",
        icon: <Package />,
        data: "service-packages",
        notif: null as number | null,
        permission: AdminPermission.CAN_MANAGE_SERVICE_PACKAGES,
      },
      {
        name: "Inclusions",
        url: "/admin/inclusions",
        icon: <ShieldCheck />,
        data: "inclusions",
        notif: null as number | null,
        permission: AdminPermission.CAN_MANAGE_INCLUSIONS,
      },
      {
        name: "Cases",
        url: "/admin/cases",
        icon: <ShieldCheck />,
        data: "cases",
        permission: AdminPermission.CAN_MANAGE_CASES,
      },
      {
        name: "Chapels",
        url: "/admin/chapels",
        icon: <Church />,
        data: "chapels",
        notif: null as number | null,
        permission: AdminPermission.CAN_MANAGE_CASES,
      },
      {
        name: "Wake Schedule",
        url: "/admin/wake-schedule",
        icon: <CalendarDays />,
        data: "wake-schedule",
        notif: null as number | null,
        permission: AdminPermission.CAN_MANAGE_CASES,
      },
      {
        name: "Damage & Loss",
        url: "/admin/damage-loss",
        icon: <AlertTriangle />,
        data: "damage-loss",
        notif: null as number | null,
        permission: AdminPermission.CAN_MANAGE_CASES,
      },
      {
        name: "Body Retrieval",
        url: "/admin/body-retrievals",
        icon: <MapPin />,
        data: "body-retrievals",
        notif: null as number | null,
        permission: AdminPermission.CAN_MANAGE_CASES,
      },
      {
        name: "Announcements",
        url: "/admin/announcements",
        icon: <Megaphone />,
        data: "announcements",
        notif: null as number | null,
        permission: AdminPermission.CAN_MANAGE_ANNOUNCEMENTS,
      },
    ],
    [inventoryNotif, PONotif]
  )

  const filteredNavigations = sidebarNavigations.filter(
    (nav) => !nav.permission || userPermissions.includes(nav.permission)
  )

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

  return (
    <Sidebar>
      <SidebarHeader className="border-b border-sidebar-border">
        <div className="flex items-center gap-3 px-2 py-4">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-600 text-white shadow-sm">
            <ShieldCheck className="h-5 w-5" strokeWidth={2.25} />
          </div>
          <div className="flex min-w-0 flex-col leading-tight">
            <span className="truncate text-sm font-semibold text-sidebar-foreground">
              Admin Portal
            </span>
            <span className="truncate text-xs text-muted-foreground">
              Administer your business.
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
              {filteredNavigations.map((nav) => {
                const isActive =
                  pathname === nav.url || pathname.startsWith(nav.url + "/")
                const showBadge =
                  nav.notif !== null && nav.notif !== undefined && nav.notif > 0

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

                          <span className="flex min-w-0 flex-1 items-center gap-1.5">
                            <span className="truncate">{nav.name}</span>

                            {showBadge && (
                              <span
                                className="inline-flex h-4 min-w-4 shrink-0 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] leading-none font-bold text-white shadow-sm"
                                title={`${nav.notif} notification${nav.notif === 1 ? "" : "s"}`}
                              >
                                {nav.notif! > 99 ? "99+" : nav.notif}
                              </span>
                            )}
                          </span>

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

export default AdminSidebar
