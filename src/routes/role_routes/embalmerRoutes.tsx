import { type RouteObject } from "react-router-dom"
import RoleGuard from "@/routes/RoleGuard.tsx"
import { LoadingAnimation } from "@/components/LoadingAnimation.tsx"
import EmbalmerLayout from "@/layouts/EmbalmerLayout.tsx"
import EmbalmerHome from "@/pages/roles/embalmer/Home.tsx"
import EmbalmerRequest from "@/pages/roles/embalmer/Request.tsx"
import EmbalmerNotifications from "@/pages/roles/embalmer/Notifications.tsx"
import EmbalmerSettings from "@/pages/roles/embalmer/Settings.tsx"
import EmbalmerProfile from "@/pages/roles/embalmer/Profile.tsx"
import AssignedDeceased from "@/pages/roles/embalmer/AssignedDeceased.tsx"
import { assignedDeceasedLoader } from "@/pages/roles/embalmer/AssignedDeceased.tsx"

export const embalmerRoutes: RouteObject = {
  element: <RoleGuard allowedRole={["embalmer"]} />,
  hydrateFallbackElement: <LoadingAnimation />,
  children: [
    {
      path: "/embalmer",
      element: <EmbalmerLayout />,
      children: [
        {
          index: true,
          Component: EmbalmerHome,
        },
        {
          path: "request",
          Component: EmbalmerRequest,
        },
        {
          path: "notifications",
          Component: EmbalmerNotifications,
        },
        {
          path: "settings",
          Component: EmbalmerSettings,
        },
        {
          path: "profile",
          Component: EmbalmerProfile,
        },
        {
          path: "assigned-deceased",
          Component: AssignedDeceased,
          loader: assignedDeceasedLoader,
        },
      ],
    },
  ],
}
