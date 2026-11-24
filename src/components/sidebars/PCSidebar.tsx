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
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible"

import {
  LayoutDashboard,
  Users,
  ShoppingCart,
  ScrollText,
  Warehouse,
  Truck,
  Route,
  Boxes,
  RotateCcw,
  CalendarDays,
  CreditCard,
  Megaphone,
  ChevronDown,
  HandCoins,
  FilePlus2,
} from "lucide-react"

import { Link, useLocation, useRevalidator } from "react-router-dom"
import { useEffect, useState, type ReactNode } from "react"
import {
  fetchCasketsOutOfStockCount,
  fetchItemsLowStockCount,
} from "@/services/inventory.service"
import {
  fetchApprovedPOCount,
  fetchPendingRequestCount,
  fetchProcessingReturnsCount,
} from "@/services/purchasing.service"
import { useAuth } from "@/contexts/AuthContext"
import {
  PropertyCustodianPermission,
  REQUEST_PERMISSIONS,
} from "@/constants/Permissions"
import { cn } from "@/lib/utils"

interface SidebarNavItem {
  name: string
  url: string
  icon: ReactNode
  /** Key used to resolve a live notification count for this entry. */
  data: string
  permission: string | null
  /** Entry is visible when the user holds any one of these permissions. */
  permissions?: string[]
}

interface SidebarNavGroup {
  label: string
  items: SidebarNavItem[]
}

const sidebarGroups: SidebarNavGroup[] = [
  {
    label: "Overview",
    items: [
      {
        name: "Dashboard",
        url: "/pc/dashboard",
        icon: <LayoutDashboard />,
        data: "dashboard",
        permission: null,
      },
      {
        name: "Request",
        url: "/pc/request",
        icon: <FilePlus2 />,
        data: "request",
        permission: null,
        permissions: [...REQUEST_PERMISSIONS],
      },
      {
        name: "Announcements",
        url: "/pc/announcements",
        icon: <Megaphone />,
        data: "announcements",
        permission: PropertyCustodianPermission.CAN_VIEW_ANNOUNCEMENTS,
      },
    ],
  },
  {
    label: "Inventory",
    items: [
      {
        name: "Item Inventory",
        url: "/pc/inventory/items",
        icon: <Warehouse />,
        data: "inventory/items",
        permission: PropertyCustodianPermission.CAN_MANAGE_ITEM_INVENTORY,
      },
      {
        name: "Casket Inventory",
        url: "/pc/inventory/caskets",
        icon: <Boxes />,
        data: "inventory/caskets",
        permission: PropertyCustodianPermission.CAN_MANAGE_CASKET_INVENTORY,
      },
    ],
  },
  {
    label: "Purchasing",
    items: [
      {
        name: "Supplier",
        url: "/pc/suppliers",
        icon: <Users />,
        data: "suppliers",
        permission: PropertyCustodianPermission.CAN_MANAGE_SUPPLIERS,
      },
      {
        name: "Purchase Requests",
        url: "/pc/purchase-requests",
        icon: <ScrollText />,
        data: "purchase-requests",
        permission: PropertyCustodianPermission.CAN_REVIEW_REQUEST,
      },
      {
        name: "Purchase Orders",
        url: "/pc/purchase-orders",
        icon: <ShoppingCart />,
        data: "purchase-orders",
        permission: PropertyCustodianPermission.CAN_REVIEW_PURCHASE_ORDERS,
      },
      {
        name: "Purchase Payment",
        url: "/pc/purchase-payments",
        icon: <CreditCard />,
        data: "purchase-payments",
        permission: PropertyCustodianPermission.CAN_MANAGE_PURCHASE_PAYMENTS,
      },
      {
        name: "Delivery",
        url: "/pc/deliveries",
        icon: <Truck />,
        data: "deliveries",
        permission: PropertyCustodianPermission.CAN_MANAGE_DELIVERIES,
      },
      {
        name: "Returns",
        url: "/pc/returns",
        icon: <RotateCcw />,
        data: "returns",
        permission: PropertyCustodianPermission.CAN_MANAGE_RETURNS,
      },
      {
        name: "Cash Returns",
        url: "/pc/cash-returns",
        icon: <HandCoins />,
        data: "cash-returns",
        permission: PropertyCustodianPermission.CAN_MANAGE_CASH_RETURNS,
      },
    ],
  },
  {
    label: "Transport & Scheduling",
    items: [
      {
        name: "Transports",
        url: "/pc/transports",
        icon: <Route />,
        data: "transports",
        permission: PropertyCustodianPermission.CAN_MANAGE_TRANSPORTS,
      },
      {
        name: "Wake Schedule",
        url: "/pc/wake-schedule",
        icon: <CalendarDays />,
        data: "wake-schedule",
        permission: null,
      },
      {
        name: "Dispatch Requests",
        url: "/pc/dispatch-requests",
        icon: <Truck />,
        data: "dispatch-requests",
        permission: null,
      },
    ],
  },
]

const PCSidebar = () => {
  const { pathname } = useLocation()
  const { state } = useRevalidator()
  const { user } = useAuth()
  const [inventoryNotif, setInventoryNotif] = useState<number | null>(null)
  const [casketNotif, setCasketNotif] = useState<number | null>(null)
  const [purchaseReqNotif, setPurchaseReqNotif] = useState<number | null>(null)
  const [pONotif, setPONotif] = useState<number | null>(null)
  const [returnsNotif, setReturnsNotif] = useState<number | null>(null)
  const [now, setNow] = useState(new Date())
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(sidebarGroups.map((group) => [group.label, true]))
  )

  const userPermissions = user?.permissions?.map((p) => p.name) || []

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 30_000)
    return () => clearInterval(id)
  }, [])

  useEffect(() => {
    let isCancelled = false

    async function getLowStockCount() {
      try {
        const response = await fetchItemsLowStockCount()

        if (!isCancelled) {
          setInventoryNotif(response.data)
        }
      } catch (error) {
        console.error(error)
      }
    }

    getLowStockCount()
    return () => {
      isCancelled = true
    }
  }, [pathname, state])

  useEffect(() => {
    let isCancelled = false

    async function getPendingReqCount() {
      try {
        const response = await fetchPendingRequestCount()

        if (!isCancelled) {
          setPurchaseReqNotif(response.data)
        }
      } catch (error) {
        console.error(error)
      }
    }

    getPendingReqCount()
    return () => {
      isCancelled = true
    }
  }, [pathname, state])

  useEffect(() => {
    let isCancelled = false

    async function getApprovedPOCount() {
      try {
        const response = await fetchApprovedPOCount()

        if (!isCancelled) {
          setPONotif(response.data)
        }
      } catch (error) {
        console.error(error)
      }
    }

    getApprovedPOCount()
    return () => {
      isCancelled = true
    }
  }, [pathname, state])

  useEffect(() => {
    let isCancelled = false

    async function getProcessingReturnsCount() {
      try {
        const response = await fetchProcessingReturnsCount()

        if (!isCancelled) {
          setReturnsNotif(response.data)
        }
      } catch (error) {
        console.error(error)
      }
    }

    getProcessingReturnsCount()
    return () => {
      isCancelled = true
    }
  }, [pathname, state])

  useEffect(() => {
    let isCancelled = false

    async function getCasketOutOfStockCount() {
      try {
        const response = await fetchCasketsOutOfStockCount()

        if (!isCancelled) {
          setCasketNotif(response.data)
        }
      } catch (error) {
        console.error(error)
      }
    }

    getCasketOutOfStockCount()
    return () => {
      isCancelled = true
    }
  }, [pathname, state])

  // Always reveal the group that owns the current route. Adjusting state during
  // render (instead of in an effect) avoids a cascading re-render.
  const [lastPath, setLastPath] = useState(pathname)
  if (lastPath !== pathname) {
    setLastPath(pathname)

    const activeGroup = sidebarGroups.find((group) =>
      group.items.some(
        (item) => pathname === item.url || pathname.startsWith(item.url + "/")
      )
    )

    if (activeGroup && openGroups[activeGroup.label] === false) {
      setOpenGroups((current) => ({ ...current, [activeGroup.label]: true }))
    }
  }

  const notifFor = (data: string) =>
    data === "inventory/items"
      ? inventoryNotif
      : data === "inventory/caskets"
        ? casketNotif
        : data === "purchase-requests"
          ? purchaseReqNotif
          : data === "purchase-orders"
            ? pONotif
            : data === "returns"
              ? returnsNotif
              : null

  const badgeTitle = (data: string, notif: number) =>
    data === "purchase-requests"
      ? `${notif} pending request${notif === 1 ? "" : "s"}`
      : data === "inventory/caskets"
        ? `${notif} out-of-stock casket${notif === 1 ? "" : "s"}`
        : data === "purchase-orders"
          ? `${notif} approved purchase order${notif === 1 ? "" : "s"}`
          : data === "returns"
            ? `${notif} return${notif === 1 ? "" : "s"} still processing`
            : `${notif} low stock item${notif === 1 ? "" : "s"}`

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
            <Boxes className="h-5 w-5" strokeWidth={2.25} />
          </div>
          <div className="flex min-w-0 flex-col leading-tight">
            <span className="truncate text-sm font-semibold text-sidebar-foreground">
              Prop. Custodian Portal
            </span>
            <span className="truncate text-xs text-sidebar-foreground/60">
              Purchasing & Inventory Ma…
            </span>
          </div>
        </div>
      </SidebarHeader>

      <SidebarContent>
        {sidebarGroups.map((group) => {
          const items = group.items.filter(
            (item) =>
              (!item.permission && !item.permissions) ||
              (item.permission
                ? userPermissions.includes(item.permission)
                : false) ||
              (item.permissions?.some((permission) =>
                userPermissions.includes(permission)
              ) ??
                false)
          )

          if (items.length === 0) return null

          const isOpen = openGroups[group.label]

          return (
            <Collapsible
              key={group.label}
              open={isOpen}
              onOpenChange={(open) =>
                setOpenGroups((current) => ({
                  ...current,
                  [group.label]: open,
                }))
              }
            >
              <SidebarGroup className="pb-1">
                <SidebarGroupLabel
                  render={<CollapsibleTrigger />}
                  className="flex w-full cursor-pointer items-center justify-between gap-2 text-[11px] font-semibold tracking-wider text-sidebar-foreground/45 uppercase transition-colors hover:text-sidebar-foreground"
                >
                  <span className="truncate text-left">{group.label}</span>
                  <ChevronDown
                    className={cn(
                      "h-3.5 w-3.5 shrink-0 transition-transform duration-200",
                      isOpen && "rotate-180"
                    )}
                  />
                </SidebarGroupLabel>

                <CollapsibleContent>
                  <SidebarGroupContent>
                    <SidebarMenu className="gap-1">
                      {items.map((item) => {
                        const isActive =
                          pathname === item.url ||
                          pathname.startsWith(item.url + "/")
                        const notif = notifFor(item.data)
                        const showBadge =
                          notif !== null && notif !== undefined && notif > 0

                        return (
                          <SidebarMenuItem key={item.name}>
                            {isActive && (
                              <span className="absolute top-1/2 left-0 z-10 h-6 w-1 -translate-y-1/2 rounded-r-full bg-sidebar-primary" />
                            )}

                            <SidebarMenuButton
                              isActive={isActive}
                              className="h-11 rounded-lg px-3 text-sm font-medium transition-colors data-[active=true]:bg-sidebar-accent data-[active=true]:text-sidebar-accent-foreground"
                              render={
                                <Link
                                  to={item.url}
                                  className="flex w-full items-center gap-3"
                                >
                                  <span
                                    className={
                                      isActive
                                        ? "text-sidebar-primary [&_svg]:size-4 [&_svg]:shrink-0"
                                        : "text-sidebar-foreground/60 [&_svg]:size-4 [&_svg]:shrink-0"
                                    }
                                  >
                                    {item.icon}
                                  </span>

                                  <span className="flex min-w-0 flex-1 items-center gap-1.5">
                                    <span className="truncate">{item.name}</span>

                                    {showBadge && (
                                      <span
                                        className="inline-flex h-4 min-w-4 shrink-0 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] leading-none font-bold text-white shadow-sm"
                                        title={badgeTitle(item.data, notif!)}
                                      >
                                        {notif! > 99 ? "99+" : notif}
                                      </span>
                                    )}
                                  </span>
                                </Link>
                              }
                            />
                          </SidebarMenuItem>
                        )
                      })}
                    </SidebarMenu>
                  </SidebarGroupContent>
                </CollapsibleContent>
              </SidebarGroup>
            </Collapsible>
          )
        })}
      </SidebarContent>

      <SidebarFooter className="border-t border-sidebar-border">
        <div className="flex flex-col gap-0.5 px-3 py-4">
          <span className="text-xs text-sidebar-foreground/60">{dateStr}</span>
          <span className="text-sm font-semibold text-sidebar-foreground">
            {timeStr}
          </span>
        </div>
      </SidebarFooter>
    </Sidebar>
  )
}

export default PCSidebar
