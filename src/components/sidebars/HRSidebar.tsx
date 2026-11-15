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
  Shield,
  ReceiptText,
  History,
  UserRound,
  Megaphone,
  Banknote,
  HandCoins,
  FilePlus2,
} from "lucide-react"

import { Link, useLocation } from "react-router-dom"
import { useEffect, useState, type ReactNode } from "react"
import { useAuth } from "@/contexts/AuthContext"
import {
  HRPersonnelPermission,
  REQUEST_PERMISSIONS,
} from "@/constants/Permissions"
import { fetchUnverifiedEmployeesCount } from "@/services/hris.service"

interface SidebarNavigation {
  name: string
  url: string
  icon: ReactNode
  data: string
  permission: string | null
  /** Entry is visible when the user holds any one of these permissions. */
  permissions?: string[]
  /** Paths that start with `url` but should NOT mark this entry active. */
  exclude?: string[]
}

const sidebarNavigations: SidebarNavigation[] = [
  {
    name: "Dashboard",
    url: "/hr/dashboard",
    icon: <LayoutDashboard />,
    data: "dashboard",
    permission: null,
  },
  {
    name: "Announcements",
    url: "/hr/announcements",
    icon: <Megaphone />,
    data: "announcements",
    permission: null,
  },
  {
    name: "Request",
    url: "/hr/request",
    icon: <FilePlus2 />,
    data: "request",
    permission: null,
    permissions: [...REQUEST_PERMISSIONS],
  },
  {
    name: "Employees",
    url: "/hr/employees",
    icon: <Users />,
    data: "employees",
    permission: HRPersonnelPermission.CAN_MANAGE_EMPLOYEES,
  },
  {
    name: "Roles & Permissions",
    url: "/hr/roles",
    icon: <Shield />,
    data: "roles",
    permission: HRPersonnelPermission.CAN_MANAGE_ROLES,
  },
  {
    name: "Task-based Payroll",
    url: "/hr/payroll",
    icon: <ReceiptText />,
    data: "payroll",
    permission: HRPersonnelPermission.CAN_MANAGE_PAYROLL,
    exclude: ["/hr/payroll/history", "/hr/payroll/payslip/", "/hr/payslips/"],
  },
  {
    name: "Payslip History",
    url: "/hr/paylips",
    icon: <History />,
    data: "payslip-history",
    permission: HRPersonnelPermission.CAN_MANAGE_PAYROLL,
  },
  {
    name: "Cash Advances",
    url: "/hr/cash_advance",
    icon: <Banknote />,
    data: "cash_advance",
    permission: null,
  },
  {
    name: "Cash Returns",
    url: "/hr/cash-returns",
    icon: <HandCoins />,
    data: "cash-returns",
    permission: HRPersonnelPermission.CAN_MANAGE_CASH_RETURNS,
  },
]

const HRSidebar = () => {
  const { pathname } = useLocation()
  const { user } = useAuth()
  const [now, setNow] = useState(new Date())
  const [employeeNotif, setEmployeeNotif] = useState<number | null>(null)

  const userPermissions = user?.permissions?.map((p) => p.name) || []

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 30_000)
    return () => clearInterval(id)
  }, [])

  // Active employees whose account is still unverified.
  useEffect(() => {
    let isCancelled = false

    async function getUnverifiedCount() {
      try {
        const response = await fetchUnverifiedEmployeesCount()

        if (!isCancelled) {
          setEmployeeNotif(response.data)
        }
      } catch (error) {
        console.error(error)
      }
    }

    getUnverifiedCount()
    return () => {
      isCancelled = true
    }
  }, [])

  const notifFor = (data: string) =>
    data === "employees" ? employeeNotif : null

  const badgeTitle = (notif: number) =>
    `${notif} unverified employee${notif === 1 ? "" : "s"}`

  const filteredNavigations = sidebarNavigations.filter(
    (nav) =>
      (!nav.permission && !nav.permissions) ||
      (nav.permission ? userPermissions.includes(nav.permission) : false) ||
      (nav.permissions?.some((permission) =>
        userPermissions.includes(permission)
      ) ??
        false)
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
            <UserRound className="h-5 w-5" strokeWidth={2.25} />
          </div>
          <div className="flex min-w-0 flex-col leading-tight">
            <span className="truncate text-sm font-semibold text-sidebar-foreground">
              Human Resources Portal
            </span>
            <span className="truncate text-xs text-sidebar-foreground/60">
              Employee Management
            </span>
          </div>
        </div>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel className="px-3 text-[11px] font-semibold tracking-wider text-sidebar-foreground/60 uppercase">
            Administration
          </SidebarGroupLabel>

          <SidebarGroupContent>
            <SidebarMenu className="gap-1">
              {filteredNavigations.map((nav) => {
                const excluded = (nav.exclude ?? []).some(
                  (path) => pathname === path || pathname.startsWith(path + "/")
                )
                const isActive =
                  !excluded &&
                  (pathname === nav.url || pathname.startsWith(nav.url + "/"))
                const notif = notifFor(nav.data)
                const showBadge =
                  notif !== null && notif !== undefined && notif > 0
                return (
                  <SidebarMenuItem key={nav.name}>
                    {isActive && (
                      <span className="absolute top-1/2 left-0 z-10 h-6 w-1 -translate-y-1/2 rounded-r-full bg-sidebar-primary" />
                    )}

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
                                ? "text-sidebar-primary [&_svg]:size-4 [&_svg]:shrink-0"
                                : "text-sidebar-foreground/60 [&_svg]:size-4 [&_svg]:shrink-0"
                            }
                          >
                            {nav.icon}
                          </span>
                          <span className="flex-1 truncate">{nav.name}</span>
                          {showBadge && (
                            <span
                              className="inline-flex h-4 min-w-4 shrink-0 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] leading-none font-bold text-white shadow-sm"
                              title={badgeTitle(notif!)}
                            >
                              {notif! > 99 ? "99+" : notif}
                            </span>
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
          <span className="text-xs text-sidebar-foreground/60">{dateStr}</span>
          <span className="text-sm font-semibold text-sidebar-foreground">
            {timeStr}
          </span>
        </div>
      </SidebarFooter>
    </Sidebar>
  )
}

export default HRSidebar
