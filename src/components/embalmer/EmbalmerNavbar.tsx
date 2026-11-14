import { Link, useLocation } from "react-router-dom"
import { useAuth } from "@/contexts/AuthContext"
import { useNotificationsContext } from "@/contexts/NotificationsContext"
import { Home, FilePlus2, Bell, Settings, UserCheck } from "lucide-react"
import { cn } from "@/lib/utils"

export default function EmbalmerNavbar() {
  const { pathname } = useLocation()
  const { user } = useAuth()
  const { unreadCount } = useNotificationsContext()

  const role = user?.active_role?.toLowerCase() || "embalmer"

  const navigations = [
    {
      name: "Home",
      url: `/${role}`,
      icon: Home,
    },
    {
      name: "Embalming",
      url: `/${role}/assigned-deceased`,
      icon: UserCheck,
    },
    {
      name: "Request",
      url: `/${role}/request`,
      icon: FilePlus2,
    },
    {
      name: "Notifications",
      url: `/${role}/notifications`,
      icon: Bell,
    },

    {
      name: "Settings",
      url: `/${role}/settings`,
      icon: Settings,
    },
  ]

  return (
    <nav className="fixed right-0 bottom-0 left-0 z-40 border-t bg-background pb-[env(safe-area-inset-bottom)]">
      <div className="grid h-16 grid-cols-5">
        {navigations.map((nav) => {
          const Icon = nav.icon

          const active =
            pathname === nav.url ||
            (nav.url !== `/${role}` && pathname.startsWith(nav.url + "/"))

          return (
            <Link
              key={nav.name}
              to={nav.url}
              className={cn(
                "mx-0.5 my-1.5 flex flex-col items-center justify-center gap-0.5 rounded-lg",
                "transition-colors select-none",
                "active:bg-muted",
                active
                  ? "bg-violet-500/10 text-violet-600 dark:text-violet-400"
                  : "text-muted-foreground hover:bg-muted/50 hover:text-foreground"
              )}
              aria-current={active ? "page" : undefined}
            >
              <div className="relative overflow-visible">
                <Icon
                  className={cn(
                    "h-5 w-5 sm:h-4.5 sm:w-4.5",
                    active && "stroke-[2.2]"
                  )}
                />

                {nav.name === "Notifications" && unreadCount > 0 && (
                  <span className="absolute -top-2 -right-2 z-10 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[9px] font-bold text-white">
                    {unreadCount > 99 ? "99+" : unreadCount}
                  </span>
                )}
              </div>
              <span className="w-full truncate px-0.5 text-center text-[9px] leading-none font-medium">
                {nav.name}
              </span>
            </Link>
          )
        })}
      </div>
    </nav>
  )
}
