import RoleGuard from "@/routes/RoleGuard.tsx"
import { LoadingAnimation } from "@/components/LoadingAnimation.tsx"
import  Home from "@/pages/roles/frontdesk/Home.tsx"
import type { RouteObject } from "react-router-dom"

export const adminRoutes: RouteObject = {
  element: <RoleGuard allowedRole={["admin"]} />,
  hydrateFallbackElement: <LoadingAnimation />,
  children: [
    {
      path: "/admin",
      Component: Home,
    },
  ],
};
