import type { RouteObject } from "react-router-dom"
import RoleGuard from "@/routes/RoleGuard.tsx"
import { LoadingAnimation } from "@/components/LoadingAnimation.tsx"
import Home from "@/pages/roles/painter/Home.tsx"

export const painterRoutes: RouteObject = {
  element: <RoleGuard allowedRole={["painter"]} />,
  hydrateFallbackElement: <LoadingAnimation />,
  children: [
    {
      path: "/painter",
      Component: Home,
    },
  ],
};