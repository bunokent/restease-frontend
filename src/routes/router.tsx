import { createBrowserRouter, Navigate } from "react-router-dom"
import ProtectedRoute from "@/routes/ProtectedRoute.tsx"
import Index from "@/pages/Index.tsx"
import Login from "@/pages/auth/Login.tsx"
import GuestRoute from "@/routes/GuestRoute.tsx"
import NotFound from "@/pages/errors/NotFound.tsx"
import { LoadingAnimation } from "@/components/LoadingAnimation.tsx"
import Setup from "@/pages/auth/Setup.tsx"
import TokenGuard from "@/routes/TokenGuard.tsx"
import ForgotPassword from "@/pages/auth/ForgotPassword.tsx"
import ResetPassword from "@/pages/auth/ResetPassword.tsx"
import { hrRoutes } from "@/routes/role_routes/hrRoutes.tsx"
import { adminRoutes } from "@/routes/role_routes/adminRoutes.tsx"
import { frontdeskRoutes } from "@/routes/role_routes/frontdeskRoutes.tsx"
import { pcRoutes } from "@/routes/role_routes/pcRoutes.tsx"
import { driverRoutes } from "@/routes/role_routes/driverRoutes.tsx"
import { riderRoutes } from "@/routes/role_routes/riderRoutes.tsx"
import { carpenterRoutes } from "@/routes/role_routes/carpenterRoutes.tsx"
import { painterRoutes } from "@/routes/role_routes/painterRoutes.tsx"
import { designerRoutes } from "@/routes/role_routes/designerRoutes.tsx"
import { embalmerRoutes } from "@/routes/role_routes/embalmerRoutes.tsx"
import { clientRoutes } from "@/routes/role_routes/clientRoutes.tsx"
import AuthLayout from "@/layouts/AuthLayout"
import AnnouncementsPage from "@/pages/announcements/Index"
import ServicesPage from "@/pages/services/Index"
import ServicePackageDetails from "@/pages/services/Details"
import PreRegister from "@/pages/services/PreRegister"
import ClientPublicRedirect from "@/routes/ClientPublicRedirect.tsx"

export const router = createBrowserRouter([
  {
    element: <ClientPublicRedirect />,
    children: [
      {
        path: "/pre-register",
        Component: PreRegister,
        hydrateFallbackElement: <LoadingAnimation />,
      },
      {
        path: "/services/:id/pre-register",
        Component: PreRegister,
        hydrateFallbackElement: <LoadingAnimation />,
      },
      {
        path: "/",
        Component: Index,
      },
      {
        path: "/announcements",
        Component: AnnouncementsPage,
        hydrateFallbackElement: <LoadingAnimation />,
      },
      {
        path: "/services",
        Component: ServicesPage,
        hydrateFallbackElement: <LoadingAnimation />,
      },
      {
        path: "/services/:id",
        Component: ServicePackageDetails,
        hydrateFallbackElement: <LoadingAnimation />,
      },
    ],
  },
  {
    element: <ProtectedRoute />,
    hydrateFallbackElement: <LoadingAnimation />,
    children: [
      adminRoutes,
      hrRoutes,
      frontdeskRoutes,
      pcRoutes,
      driverRoutes,
      riderRoutes,
      carpenterRoutes,
      painterRoutes,
      designerRoutes,
      embalmerRoutes,
      clientRoutes,
    ],
  },
  {
    element: <GuestRoute />,
    hydrateFallbackElement: <LoadingAnimation />,
    children: [
      {
        element: <AuthLayout />,
        path: "auth",
        children: [
          {
            index: true,
            element: <Navigate to="login" />,
          },
          {
            path: "login",
            Component: Login,
          },
          {
            path: "forgot-password",
            Component: ForgotPassword,
          },
          {
            element: <TokenGuard />,
            children: [
              {
                path: "setup",
                Component: Setup,
              },
              {
                path: "reset-password",
                Component: ResetPassword,
              },
            ],
          },
        ],
      },
    ],
  },

  {
    path: "*",
    Component: NotFound,
  },
])
