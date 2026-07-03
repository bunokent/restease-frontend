import type { RouteObject } from "react-router-dom"
import RoleGuard from "@/routes/RoleGuard.tsx"
import { LoadingAnimation } from "@/components/LoadingAnimation.tsx"
import Home from "@/pages/roles/driver/Home.tsx"

export const driverRoutes: RouteObject = {
  element: <RoleGuard allowedRole={["driver"]} />,
  hydrateFallbackElement: <LoadingAnimation />,
  children: [
    {
      path: "/driver",
      Component: Home,
    },
  ],
};