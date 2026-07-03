import type { RouteObject } from "react-router-dom"
import RoleGuard from "@/routes/RoleGuard.tsx"
import { LoadingAnimation } from "@/components/LoadingAnimation.tsx"
import Home from "@/pages/roles/rider/Home.tsx"

export const riderRoutes: RouteObject = {
  element: <RoleGuard allowedRole={["rider"]} />,
  hydrateFallbackElement: <LoadingAnimation />,
  children: [
    {
      path: "/rider",
      Component: Home,
    },
  ],
};