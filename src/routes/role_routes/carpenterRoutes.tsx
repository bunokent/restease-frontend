import { Navigate, type RouteObject } from "react-router-dom"

import RoleGuard from "@/routes/RoleGuard"
import { LoadingAnimation } from "@/components/LoadingAnimation"

import EmployeeLayout from "@/layouts/EmployeeLayout"
import CarpenterHome from "@/pages/roles/carpenter/Home"
import CarpenterRequest from "@/pages/roles/carpenter/Request"
import ErrorBoundary from "@/pages/errors/ErrorBoundary"
import CarpenterNotification from "@/pages/roles/carpenter/Notification"

export const carpenterRoutes: RouteObject = {
  element: <RoleGuard allowedRole={["carpenter"]} />,
  hydrateFallbackElement: <LoadingAnimation />,
  children: [
    {
      path: "carpenter",
      element: <EmployeeLayout />,
      errorElement: <ErrorBoundary />,
      children: [
        {
          index: true,
          element: <Navigate to="home" replace />,
        },
        {
          path: "home",
          Component: CarpenterHome,
        },
        {
          path: "request",
          Component: CarpenterRequest,
        },
        {
          path: "notifications",
          Component: CarpenterNotification,
        },
      ],
    },
  ],
}
