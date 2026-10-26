import { Navigate, type RouteObject } from "react-router-dom"

import { LoadingAnimation } from "@/components/LoadingAnimation"
import RoleGuard from "@/routes/RoleGuard"
import ClientLayout from "@/layouts/ClientLayout"
import ClientPortal from "@/pages/roles/client/Portal"
import ErrorBoundary from "@/pages/errors/ErrorBoundary"

export const clientRoutes: RouteObject = {
  element: <RoleGuard allowedRole={["client"]} />,
  hydrateFallbackElement: <LoadingAnimation />,
  children: [
    {
      path: "client",
      element: <ClientLayout />,
      errorElement: <ErrorBoundary />,
      children: [
        { index: true, element: <Navigate to="portal" replace /> },
        { path: "portal", Component: ClientPortal },
      ],
    },
  ],
}
