import type { RouteObject } from "react-router-dom"
import RoleGuard from "@/routes/RoleGuard.tsx"
import { LoadingAnimation } from "@/components/LoadingAnimation.tsx"
import Home from "@/pages/roles/pc/Home.tsx"

export const pcRoutes: RouteObject = {
  element: <RoleGuard allowedRole={["property_custodian"]} />,
  hydrateFallbackElement: <LoadingAnimation />,
  children: [
    {
      path: "/pc",
      Component: Home,
    },
  ],
};
