import type { RouteObject } from "react-router-dom"
import RoleGuard from "@/routes/RoleGuard.tsx"
import { LoadingAnimation } from "@/components/LoadingAnimation.tsx"
import Home from "@/pages/roles/frontdesk/Home.tsx"

export const frontdeskRoutes: RouteObject = {
  element: <RoleGuard allowedRole={["frontdesk"]} />,
  hydrateFallbackElement: <LoadingAnimation />,
  children: [
    {
      path: "/frontdesk",
      Component: Home,
    },
  ],
};