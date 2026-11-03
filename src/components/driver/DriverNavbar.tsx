import { Link, useLocation } from "react-router-dom"
import { useAuth } from "@/contexts/AuthContext"
import { Home, Truck, Settings, FilePlus2, Megaphone } from "lucide-react"
import { cn } from "@/lib/utils"

export default function DriverNavbar() {
  const { pathname } = useLocation()
  const { user } = useAuth()

  const role = user?.active_role?.toLowerCase()

  const navigations = [
    {
      name: "Home",
      url: `/${role}/home`,
      icon: Home,
    },
    {
      name: "Assignments",
      url: `/${role}/interment-assignments`,
      icon: Truck,
    },
    {
      name: "Request",
      url: `/${role}/request`,
      icon: FilePlus2,
    },
    {
      name: "Announcement",
      url: `/${role}/announcement`,
      icon: Megaphone,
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
            pathname === nav.url || pathname.startsWith(nav.url + "/")

          return (
            <Link
              key={nav.name}
              to={nav.url}
              className={cn(
                "mx-1 my-1.5 flex flex-col items-center justify-center gap-0.5 rounded-xl",
                "transition-colors select-none",
                "active:bg-muted",
                active ? "bg-primary/10 text-primary" : "text-muted-foreground"
              )}
              aria-current={active ? "page" : undefined}
            >
              <Icon className={cn("h-5 w-5", active && "stroke-[2.2]")} />
              <span className="text-[10px] leading-none font-medium">
                {nav.name}
              </span>
            </Link>
          )
        })}
      </div>
    </nav>
  )
}
