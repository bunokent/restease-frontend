import { type RouteObject } from "react-router-dom"
import RoleGuard from "@/routes/RoleGuard.tsx"
import { LoadingAnimation } from "@/components/LoadingAnimation.tsx"
import DriverLayout from "@/layouts/DriverLayout.tsx"
import Home from "@/pages/roles/driver/Home.tsx"
import DriverAssignments from "@/pages/roles/driver/Assignments.tsx"
import DriverSettings from "@/pages/roles/driver/Settings.tsx"
import DriverRequest from "@/pages/roles/driver/Request.tsx"
import DriverAnnouncement from "@/pages/roles/driver/Announcement.tsx"

export const driverRoutes: RouteObject = {
  element: <RoleGuard allowedRole={["driver"]} />,
  hydrateFallbackElement: <LoadingAnimation />,
  children: [
    {
      path: "/driver",
      element: <DriverLayout />,
      children: [
        {
          index: true,
          Component: Home,
        },
        {
          path: "interment-assignments",
          Component: DriverAssignments,
        },
        {
          path: "settings",
          Component: DriverSettings,
        },
        {
          path: "request",
          Component: DriverRequest,
        },
        {
          path: "announcement",
          Component: DriverAnnouncement,
        },
      ],
    },
  ],
}
