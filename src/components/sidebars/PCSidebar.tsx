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
  RotateCcw,
  CalendarDays,
  CreditCard,
} from "lucide-react"

import { Link, useLocation, useRevalidator } from "react-router-dom"
import { useEffect, useMemo, useState } from "react"
import { fetchItemsLowStockCount } from "@/services/inventory.service"
import {
  fetchApprovedPOCount,
  fetchPendingDeliveriesReturnCount,
  fetchPendingRequestCount,
} from "@/services/purchasing.service"
import { useAuth } from "@/contexts/AuthContext"
import { PropertyCustodianPermission } from "@/constants/Permissions"

const PCSidebar = () => {
  const { pathname } = useLocation()
  const { state } = useRevalidator()
  const { user } = useAuth()
  const [inventoryNotif, setInventoryNotif] = useState<number | null>(null)
  const [purchaseReqNotif, setPurchaseReqNotif] = useState<number | null>(null)
  const [pONotif, setPONotif] = useState<number | null>(null)
  const [deliveryNotif, setDeliveryNotif] = useState<number | null>(null)
  const [now, setNow] = useState(new Date())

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

    async function getDeliveryCount() {
      try {
        const response = await fetchPendingDeliveriesReturnCount()

        if (!isCancelled) {
          setDeliveryNotif(response.data)
        }
      } catch (error) {
        console.error(error)
      }
    }

    getDeliveryCount()
    return () => {
      isCancelled = true
    }
  }, [pathname, state])

  const sidebarNavigations = useMemo(
    () => [
      {
        name: "Dashboard",
        url: "/pc/dashboard",
        icon: <LayoutDashboard />,
        data: "dashboard",
        notif: null as number | null,
        permission: null,
      },
      {
        name: "Supplier",
        url: "/pc/suppliers",
        icon: <Users />,
        data: "suppliers",
        notif: null as number | null,
        permission: PropertyCustodianPermission.CAN_MANAGE_SUPPLIERS,
      },
      {
        name: "Purchase Requests",
        url: "/pc/purchase-requests",
        icon: <ScrollText />,
        data: "purchase-requests",
        notif: purchaseReqNotif,
        permission: PropertyCustodianPermission.CAN_REVIEW_REQUEST,
      },
      {
        name: "Transports",
        url: "/pc/transports",
        icon: <Truck />,
        data: "transports",
        notif: null as number | null,
        permission: PropertyCustodianPermission.CAN_MANAGE_TRANSPORTS,
      },
      {
        name: "Purchase Orders",
        url: "/pc/purchase-orders",
        icon: <ShoppingCart />,
        data: "purchase-orders",
        notif: pONotif,
        permission: PropertyCustodianPermission.CAN_REVIEW_PURCHASE_ORDERS,
      },
      {
        name: "Purchase Payment",
        url: "/pc/purchase-payments",
        icon: <CreditCard />,
        data: "purchase-payments",
        notif: null as number | null,
        permission: PropertyCustodianPermission.CAN_MANAGE_PURCHASE_PAYMENTS,
      },
      {
        name: "Item Inventory",
        url: "/pc/inventory/items",
        icon: <Warehouse />,
        data: "inventory/items",
        notif: inventoryNotif,
        permission: PropertyCustodianPermission.CAN_MANAGE_ITEM_INVENTORY,
      },
      {
        name: "Casket Inventory",
        url: "/pc/inventory/caskets",
        icon: <Boxes />,
        data: "inventory/caskets",
        notif: null as number | null,
        permission: PropertyCustodianPermission.CAN_MANAGE_CASKET_INVENTORY,
      },
      {
        name: "Delivery",
        url: "/pc/deliveries",
        icon: <Truck />,
        data: "deliveries",
        notif: deliveryNotif,
        permission: PropertyCustodianPermission.CAN_MANAGE_DELIVERIES,
      },
      {
        name: "Returns",
        url: "/pc/returns",
        icon: <RotateCcw />,
        data: "returns",
        notif: null as number | null,
        permission: PropertyCustodianPermission.CAN_MANAGE_RETURNS,
      },
      {
        name: "Wake Schedule",
        url: "/pc/wake-schedule",
        icon: <CalendarDays />,
        data: "wake-schedule",
        notif: null as number | null,
        permission: null,
      },
      {
        name: "Announcements",
        url: "/pc/announcements",
        icon: <ScrollText />,
        notif: null as number | null,
        permission: PropertyCustodianPermission.CAN_VIEW_ANNOUNCEMENTS,
      },
    ],
    [inventoryNotif, purchaseReqNotif, pONotif, deliveryNotif]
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

  // Deepest matching URL wins — future-proof against nested routes
  const activeUrl =
    filteredNavigations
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
              {filteredNavigations.map((nav) => {
                const isActive = nav.url === activeUrl
                const showBadge =
                  nav.notif !== null && nav.notif !== undefined && nav.notif > 0

                return (
                  <SidebarMenuItem key={nav.name}>
                    <SidebarMenuButton
                      isActive={isActive}
                      className="h-12 rounded-lg px-3 text-sm font-medium transition-colors data-[active=true]:bg-sidebar-accent data-[active=true]:text-sidebar-accent-foreground"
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
                                title={
                                  nav.data === "purchase-requests"
                                    ? `${nav.notif} pending request${nav.notif === 1 ? "" : "s"}`
                                    : nav.data === "purchase-orders"
                                      ? `${nav.notif} approved purchase order${nav.notif === 1 ? "" : "s"}`
                                      : nav.data === "deliveries"
                                        ? `${nav.notif} delivery with pending return${nav.notif === 1 ? "" : "s"}`
                                        : `${nav.notif} low stock item${nav.notif === 1 ? "" : "s"}`
                                }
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

export default PCSidebar
