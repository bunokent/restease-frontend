import { Navigate, type RouteObject } from "react-router-dom"
import RoleGuard from "@/routes/RoleGuard.tsx"
import { LoadingAnimation } from "@/components/LoadingAnimation.tsx"
import DesignerHome from "@/pages/roles/designer/Home.tsx"
import DesignerRequest from "@/pages/roles/designer/Request.tsx"
import ErrorBoundary from "@/pages/errors/ErrorBoundary";
import EmployeeLayout from "@/layouts/EmployeeLayout";

export const designerRoutes: RouteObject = {
  element: <RoleGuard allowedRole={["designer"]} />,
  hydrateFallbackElement: <LoadingAnimation />,
  children: [
    {
      path: "designer",
        element: <EmployeeLayout />,
        errorElement: <ErrorBoundary />,
        children: [
          {
            index: true,
            element: <Navigate to="home" replace />,
          },
          {
            path: "home",
            Component: DesignerHome,
          },
          {
            path: "request",
            Component: DesignerRequest,
          },
        ],
      },
  ],
};