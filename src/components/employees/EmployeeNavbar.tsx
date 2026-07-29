import { Link, useLocation } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import {
  BriefcaseBusiness,
  FilePlus2,
  Bell,
  History,
  Home,
} from "lucide-react";

export default function EmployeeNavbar() {
  const { pathname } = useLocation();
  const { user } = useAuth();

  const role = user?.active_role?.toLowerCase();

  const navigations = [
    {
      name: "Home",
      url: `/${role}/home`,
      icon: Home,
      data: "home",
    },
    {
      name: "Job Orders",
      url: `/${role}/job-orders`,
      icon: BriefcaseBusiness,
      data: "job-orders",
    },
    {
      name: "Request",
      url: `/${role}/request`,
      icon: FilePlus2,
      data: "request",
    },
    {
      name: "Notifications",
      url: `/${role}/notifications`,
      icon: Bell,
      data: "notifications",
    },
    {
      name: "History",
      url: `/${role}/history`,
      icon: History,
      data: "history",
    },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 border-t bg-background">
      <div className="grid h-16 grid-cols-5">
        {navigations.map((nav) => {
          const Icon = nav.icon;
          const active = pathname.includes(nav.data);

          return (
            <Link
              key={nav.name}
              to={nav.url}
              className={`mx-1 my-2 flex flex-col items-center justify-center rounded-xl transition-all ${
                active
                  ? "bg-primary/10 text-primary"
                  : "text-muted-foreground hover:bg-muted hover:text-primary"
              }`}
            >
              <Icon className="h-5 w-5" />
              <span className="mt-1 text-[11px] font-medium">
                {nav.name}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}