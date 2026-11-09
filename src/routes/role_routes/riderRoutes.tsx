import { Navigate, type RouteObject } from "react-router-dom"
import RoleGuard from "@/routes/RoleGuard"
import { LoadingAnimation } from "@/components/LoadingAnimation"
import RiderLayout from "@/layouts/RiderLayout"
import RiderHome from "@/pages/roles/rider/Home"
import RiderNotifications from "@/pages/roles/rider/Notifications"
import RiderSettings from "@/pages/roles/rider/Settings"
import RiderHistory from "@/pages/roles/rider/History"
import RiderTrip from "@/pages/roles/rider/Trip"
import RiderRequest from "@/pages/roles/rider/Request" 
import RiderAnnouncement from "@/pages/roles/rider/Announcement"
import RiderProfile from "@/pages/roles/rider/Profile"
import ErrorBoundary from "@/pages/errors/ErrorBoundary"

export const riderRoutes: RouteObject = {
  element: <RoleGuard allowedRole={["rider"]} />,
  hydrateFallbackElement: <LoadingAnimation />,
  children: [
    {
      path: "rider",
      element: <RiderLayout />,
      errorElement: <ErrorBoundary />,
      children: [
        { index: true, element: <Navigate to="home" replace /> },
        { path: "home", Component: RiderHome },
        { path: "trip", Component: RiderTrip }, 
        { path: "request", Component: RiderRequest },
        { path: "announcement", Component: RiderAnnouncement }, 
        { path: "notifications", Component: RiderNotifications },
        { path: "history", Component: RiderHistory },
        { path: "settings", Component: RiderSettings },
        { path: "profile", Component: RiderProfile },
      ],
    },
  ],
}