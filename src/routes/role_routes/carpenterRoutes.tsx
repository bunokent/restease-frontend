import type { RouteObject } from "react-router-dom"
import RoleGuard from "@/routes/RoleGuard.tsx"
import { LoadingAnimation } from "@/components/LoadingAnimation.tsx"
import Home from "@/pages/roles/carpenter/Home.tsx"

export const carpenterRoutes: RouteObject = {
  element: <RoleGuard allowedRole={["carpenter"]} />,
  hydrateFallbackElement: <LoadingAnimation />,
  children: [
    {
      path: "/carpenter",
      Component: Home,
    },
  ],
};