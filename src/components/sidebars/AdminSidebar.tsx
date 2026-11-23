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
  Truck,
  Flame,
  ChevronDown,
  Coins,
  History,
  ReceiptText,
  CreditCard,
  HandCoins,
  RotateCcw,
  UserCheck,
  Save,
  ClipboardCheck,
} from "lucide-react"

import { Link, useLocation } from "react-router-dom"
import { useEffect, useState, type ReactNode } from "react"
import {
  fetchCasketsOutOfStockCount,
  fetchItemsLowStockCount,
} from "@/services/inventory.service"
import { fetchPendingPOCount } from "@/services/purchasing.service"
import { fetchUnverifiedEmployeesCount } from "@/services/hris.service"
import { useAuth } from "@/contexts/AuthContext"
import { AdminPermission } from "@/constants/Permissions"
import { cn } from "@/lib/utils"

interface SidebarNavItem {
  name: string
  url: string
  icon: ReactNode
  /** Key used to resolve a live notification count for this entry. */
  data: string
  permission: string | null
  /** Paths that start with `url` but should NOT mark this entry active. */
  exclude?: string[]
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
        url: "/admin/dashboard",
        icon: <LayoutDashboard />,
        data: "dashboard",
        permission: null,
      },
      {
        name: "Company Settings",
        url: "/admin/company",
        icon: <Save />,
        data: "company",
        permission: AdminPermission.CAN_MANAGE_CASES,
      },
      {
        name: "Announcements",
        url: "/admin/announcements",
        icon: <Megaphone />,
        data: "announcements",
        permission: AdminPermission.CAN_MANAGE_ANNOUNCEMENTS,
      },
      {
        name: "System Settings",
        url: "/admin/system-settings",
        icon: <Save />,
        data: "system-settings",
        permission: AdminPermission.CAN_MANAGE_CASES,
      },
    ],
  },
  {
    label: "Client & Case Management",
    items: [
      {
        name: "Clients",
        url: "/admin/clients",
        icon: <Users />,
        data: "clients",
        permission: AdminPermission.CAN_MANAGE_CLIENTS,
      },
      {
        name: "Pre-registrations",
        url: "/admin/pre-registrations",
        icon: <ClipboardCheck />,
        data: "pre-registrations",
        permission: AdminPermission.CAN_MANAGE_CLIENTS,
      },
      {
        name: "Pre-orders",
        url: "/admin/pre-orders",
        icon: <ShoppingCart />,
        data: "pre-orders",
        permission: AdminPermission.CAN_MANAGE_CLIENTS,
      },
      {
        name: "Cases",
        url: "/admin/cases",
        icon: <ShieldCheck />,
        data: "cases",
        permission: AdminPermission.CAN_MANAGE_CASES,
      },
      {
        name: "Cremation Records",
        url: "/admin/cremation-records",
        icon: <Flame />,
        data: "cremation-records",
        permission: AdminPermission.CAN_MANAGE_CASES,
      },
      {
        name: "Damage & Loss",
        url: "/admin/damage-loss",
        icon: <AlertTriangle />,
        data: "damage-loss",
        permission: AdminPermission.CAN_MANAGE_CASES,
      },
    ],
  },
  {
    label: "Services & Scheduling",
    items: [
      {
        name: "Service Packages",
        url: "/admin/service-packages",
        icon: <Package />,
        data: "service-packages",
        permission: AdminPermission.CAN_MANAGE_SERVICE_PACKAGES,
      },
      {
        name: "Inclusions",
        url: "/admin/inclusions",
        icon: <ShieldCheck />,
        data: "inclusions",
        permission: AdminPermission.CAN_MANAGE_INCLUSIONS,
      },
      {
        name: "Wake Schedule",
        url: "/admin/wake-schedule",
        icon: <CalendarDays />,
        data: "wake-schedule",
        permission: AdminPermission.CAN_MANAGE_CASES,
      },
      {
        name: "Chapels",
        url: "/admin/chapels",
        icon: <Church />,
        data: "chapels",
        permission: AdminPermission.CAN_MANAGE_CASES,
      },
      {
        name: "Vehicles",
        url: "/admin/vehicles",
        icon: <Truck />,
        data: "vehicles",
        permission: AdminPermission.CAN_MANAGE_CASES,
      },
      {
        name: "Body Retrieval",
        url: "/admin/body-retrievals",
        icon: <MapPin />,
        data: "body-retrievals",
        permission: AdminPermission.CAN_MANAGE_CASES,
      },
      {
        name: "Embalmer Assignment",
        url: "/admin/embalmer-assignment",
        icon: <UserCheck />,
        data: "embalmer-assignment",
        permission: AdminPermission.CAN_MANAGE_ASSIGNMENT,
      },
    ],
  },
  {
    label: "Operations & Purchasing",
    items: [
      {
        name: "Suppliers",
        url: "/admin/suppliers",
        icon: <Users />,
        data: "suppliers",
        permission: AdminPermission.CAN_MANAGE_SUPPLIERS,
      },
      {
        name: "Purchase Orders",
        url: "/admin/purchase-orders",
        icon: <ShoppingCart />,
        data: "purchase-orders",
        permission: AdminPermission.CAN_REVIEW_PURCHASE_ORDERS,
      },
      {
        name: "Purchase Payments",
        url: "/admin/purchase-payments",
        icon: <CreditCard />,
        data: "purchase-payments",
        permission: AdminPermission.CAN_MANAGE_PURCHASE_PAYMENTS,
      },
      {
        name: "Deliveries",
        url: "/admin/deliveries",
        icon: <Truck />,
        data: "deliveries",
        permission: AdminPermission.CAN_VIEW_DELIVERIES,
      },
      {
        name: "Returns",
        url: "/admin/returns",
        icon: <RotateCcw />,
        data: "returns",
        permission: AdminPermission.CAN_VIEW_RETURNS,
      },
      {
        name: "Cash Requests",
        url: "/admin/cash-requests",
        icon: <Wallet />,
        data: "cash-requests",
        permission: null,
      },
      {
        name: "Cash Returns",
        url: "/admin/cash-returns",
        icon: <HandCoins />,
        data: "cash-returns",
        permission: AdminPermission.CAN_MANAGE_CASH_RETURNS,
      },
      {
        name: "Job Requests",
        url: "/admin/job-requests",
        icon: <Briefcase />,
        data: "job-requests",
        permission: null,
      },
      {
        name: "Caskets",
        url: "/admin/caskets",
        icon: <Factory />,
        data: "caskets",
        permission: AdminPermission.CAN_MANAGE_MANUFACTURING,
      },
    ],
  },
  {
    label: "Inventory Management",
    items: [
      {
        name: "Item Inventory",
        url: "/admin/inventory/items",
        icon: <Warehouse />,
        data: "inventory/items",
        permission: AdminPermission.CAN_MANAGE_ITEM_INVENTORY,
      },
      {
        name: "Casket Inventory",
        url: "/admin/inventory/caskets",
        icon: <Boxes />,
        data: "inventory/caskets",
        permission: AdminPermission.CAN_MANAGE_CASKET_INVENTORY,
      },
    ],
  },
  {
    label: "Human Resource",
    items: [
      {
        name: "Employees",
        url: "/admin/employees",
        icon: <Users />,
        data: "employees",
        permission: AdminPermission.CAN_MANAGE_EMPLOYEES,
      },
      {
        name: "Roles & Permissions",
        url: "/admin/roles",
        icon: <Shield />,
        data: "roles",
        permission: AdminPermission.CAN_MANAGE_ROLES,
      },
      {
        name: "Task-based Payroll",
        url: "/admin/payroll",
        icon: <ReceiptText />,
        data: "payroll",
        permission: AdminPermission.CAN_MANAGE_PAYROLL,
        exclude: ["/admin/payroll/history", "/admin/payroll/payslip/"],
      },
      {
        name: "Payslip History",
        url: "/admin/payroll/history",
        icon: <History />,
        data: "payroll-history",
        permission: AdminPermission.CAN_MANAGE_PAYROLL,
      },
      {
        name: "Pay Rates",
        url: "/admin/pay-rates",
        icon: <Coins />,
        data: "pay-rates",
        permission: AdminPermission.CAN_MANAGE_PAY_RATES,
      },
    ],
  },
]

// Display order: Overview, HR, Operations, Inventory, then the rest.
const GROUP_ORDER = [
  "Overview",
  "Human Resource",
  "Operations & Purchasing",
  "Inventory Management",
  "Client & Case Management",
  "Services & Scheduling",
]

const orderedSidebarGroups = [...sidebarGroups].sort(
  (a, b) => GROUP_ORDER.indexOf(a.label) - GROUP_ORDER.indexOf(b.label)
)

const AdminSidebar = () => {
  const { pathname } = useLocation()
  const { user } = useAuth()
  const [now, setNow] = useState(new Date())
  const [inventoryNotif, setInventoryNotif] = useState<number | null>(null)
  const [casketNotif, setCasketNotif] = useState<number | null>(null)
  const [employeeNotif, setEmployeeNotif] = useState<number | null>(null)
  const [PONotif, setPONotif] = useState<number | null>(null)
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(sidebarGroups.map((group) => [group.label, true]))
  )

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

  useEffect(() => {
    async function getCasketCount() {
      try {
        const response = await fetchCasketsOutOfStockCount()

        setCasketNotif(response.data)
      } catch (error) {
        console.error(error)
      }
    }

    getCasketCount()
  }, [])

  useEffect(() => {
    async function getEmployeeCount() {
      try {
        const response = await fetchUnverifiedEmployeesCount()

        setEmployeeNotif(response.data)
      } catch (error) {
        console.error(error)
      }
    }

    getEmployeeCount()
  }, [])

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
        : data === "purchase-orders"
          ? PONotif
          : data === "employees"
            ? employeeNotif
            : null

  const badgeTitle = (data: string, notif: number) =>
    data === "inventory/items"
      ? `${notif} low stock item${notif === 1 ? "" : "s"}`
      : data === "inventory/caskets"
        ? `${notif} out-of-stock casket${notif === 1 ? "" : "s"}`
        : data === "purchase-orders"
          ? `${notif} pending purchase order${notif === 1 ? "" : "s"}`
          : data === "employees"
            ? `${notif} unverified employee${notif === 1 ? "" : "s"}`
            : `${notif} notification${notif === 1 ? "" : "s"}`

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
            <span className="truncate text-xs text-sidebar-foreground/60">
              Business workspace
            </span>
          </div>
        </div>
      </SidebarHeader>

      <SidebarContent>
        {orderedSidebarGroups.map((group) => {
          const items = group.items.filter(
            (item) =>
              !item.permission || userPermissions.includes(item.permission)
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
                        const excluded = (item.exclude ?? []).some(
                          (path) =>
                            pathname === path || pathname.startsWith(path + "/")
                        )
                        const isActive =
                          !excluded &&
                          (pathname === item.url ||
                            pathname.startsWith(item.url + "/"))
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
                                    <span className="truncate">
                                      {item.name}
                                    </span>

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

export default AdminSidebar
