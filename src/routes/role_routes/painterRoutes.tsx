import { Navigate, type RouteObject } from "react-router-dom"
import RoleGuard from "@/routes/RoleGuard.tsx"
import { LoadingAnimation } from "@/components/LoadingAnimation.tsx"
import PainterHome from "@/pages/roles/painter/Home.tsx"
import PainterRequest from "@/pages/roles/painter/Request.tsx"
import ErrorBoundary from "@/pages/errors/ErrorBoundary";
import EmployeeLayout from "@/layouts/EmployeeLayout";

export const painterRoutes: RouteObject = {
  element: <RoleGuard allowedRole={["painter"]} />,
  hydrateFallbackElement: <LoadingAnimation />,
  children: [
    {
      path: "painter",
      element: <EmployeeLayout />,
      errorElement: <ErrorBoundary />,
      children: [
        {
          index: true,
          element: <Navigate to="home" replace />,
        },
        {
          path: "home",
          Component: PainterHome,
        },
        {
          path: "request",
          Component: PainterRequest,
        },
      ],
    },
  ],
};