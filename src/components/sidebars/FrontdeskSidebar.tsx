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
  Archive,
  ConciergeBell,
  MapPin,
  Megaphone,
  CalendarDays,
  Church,
  Truck,
  Package,
  UserCheck,
  FilePlus2,
  ClipboardCheck,
  ShoppingCart,
} from "lucide-react"

import { Link, useLocation } from "react-router-dom"
import { useEffect, useState, type ReactNode } from "react"
import { useAuth } from "@/contexts/AuthContext"
import {
  FrontdeskPermission,
  REQUEST_PERMISSIONS,
} from "@/constants/Permissions"

type SidebarNav = {
  name: string
  url: string
  icon: ReactNode
  data: string
  permission?: string
  /** Entry is visible when the user holds any one of these permissions. */
  permissions?: string[]
}

const sidebarNavigations: SidebarNav[] = [
  {
    name: "Dashboard",
    url: "/frontdesk/dashboard",
    icon: <LayoutDashboard />,
    data: "dashboard",
  },
  {
    name: "Request",
    url: "/frontdesk/request",
    icon: <FilePlus2 />,
    data: "request",
    permissions: [...REQUEST_PERMISSIONS],
  },
  {
    name: "Clients",
    url: "/frontdesk/clients",
    icon: <Users />,
    data: "clients",
  },
  {
    name: "Pre-registrations",
    url: "/frontdesk/pre-registrations",
    icon: <ClipboardCheck />,
    data: "pre-registrations",
  },
  {
    name: "Pre-orders",
    url: "/frontdesk/pre-orders",
    icon: <ShoppingCart />,
    data: "pre-orders",
  },
  {
    name: "Service Packages",
    url: "/frontdesk/service-packages",
    icon: <Package />,
    data: "service-packages",
  },
  {
    name: "Chapels",
    url: "/frontdesk/chapels",
    icon: <Church />,
    data: "chapels",
    // notif: null as number | null,
    // permission: FrontdeskPermission.CAN_MANAGE_CASES,
  },
  {
    name: "Funeral Cases",
    url: "/frontdesk/cases",
    icon: <Archive />,
    data: "cases",
  },
  {
    name: "Wake Schedule",
    url: "/frontdesk/wake-schedule",
    icon: <CalendarDays />,
    data: "wake-schedule",
  },
  {
    name: "Vehicles",
    url: "/frontdesk/vehicles",
    icon: <Truck />,
    data: "vehicles",
  },
  {
    name: "Body Retrieval",
    url: "/frontdesk/body-retrievals",
    icon: <MapPin />,
    data: "body-retrievals",
  },
  {
    name: "Embalmer Assignment",
    url: "/frontdesk/embalmer-assignment",
    icon: <UserCheck />,
    data: "embalmer-assignment",
  },
  {
    name: "Announcements",
    url: "/frontdesk/announcements",
    icon: <Megaphone />,
    data: "announcements",
    permission: FrontdeskPermission.CAN_MANAGE_ANNOUNCEMENTS,
  },
]

const FrontdeskSidebar = () => {
  const { pathname } = useLocation()
  const { user } = useAuth()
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

  const userPermissions = user?.permissions?.map((p) => p.name) ?? []

  const filteredNavigations = sidebarNavigations.filter(
    (nav) =>
      (!nav.permission && !nav.permissions) ||
      (nav.permission ? userPermissions.includes(nav.permission) : false) ||
      (nav.permissions?.some((permission) =>
        userPermissions.includes(permission)
      ) ??
        false)
  )

  return (
    <Sidebar>
      <SidebarHeader className="border-b border-sidebar-border">
        <div className="flex items-center gap-3 px-2 py-4">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-emerald-600 text-white shadow-sm">
            <ConciergeBell className="h-5 w-5" strokeWidth={2.25} />
          </div>
          <div className="flex min-w-0 flex-col leading-tight">
            <span className="truncate text-sm font-semibold text-sidebar-foreground">
              Frontdesk Portal
            </span>
            <span className="truncate text-xs text-sidebar-foreground/60">
              Client & Case Services
            </span>
          </div>
        </div>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel className="px-3 text-[11px] font-semibold tracking-wider text-sidebar-foreground/60 uppercase">
            Operations
          </SidebarGroupLabel>

          <SidebarGroupContent>
            <SidebarMenu className="gap-1">
              {filteredNavigations.map((nav) => {
                const isActive =
                  pathname === nav.url || pathname.startsWith(nav.url + "/")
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

export default FrontdeskSidebar
