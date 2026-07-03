import type { RouteObject } from "react-router-dom"
import RoleGuard from "@/routes/RoleGuard.tsx"
import { LoadingAnimation } from "@/components/LoadingAnimation.tsx"
import DesignerHome from "@/pages/roles/designer/Home.tsx"

export const designerRoutes: RouteObject = {
  element: <RoleGuard allowedRole={["designer"]} />,
  hydrateFallbackElement: <LoadingAnimation />,
  children: [
    {
      path: "/designer",
      Component: DesignerHome,
    },
  ],
};