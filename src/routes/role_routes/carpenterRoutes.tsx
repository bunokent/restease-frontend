import { Navigate, type RouteObject, type LoaderFunctionArgs } from "react-router-dom"

import RoleGuard from "@/routes/RoleGuard"
import { LoadingAnimation } from "@/components/LoadingAnimation"

import CarpenterNotification from "@/pages/roles/carpenter/Notification.tsx"
import EmployeeLayout from "@/layouts/EmployeeLayout"
import CarpenterHome from "@/pages/roles/carpenter/Home"
import CarpenterRequest from "@/pages/roles/carpenter/Request"
import ErrorBoundary from "@/pages/errors/ErrorBoundary"
import CarpenterSettings from "@/pages/roles/carpenter/Settings.tsx"
import CarpenterAnnouncement from "@/pages/roles/carpenter/Announcement.tsx"
import CarpenterProfile from "@/pages/roles/carpenter/Profile.tsx"

import CarpenterJobs from "@/pages/roles/carpenter/Jobs"
import CarpenterHistory from "@/pages/roles/carpenter/History"
import {
  fetchCarpenterDashboard,
  fetchCarpenterHistory,
} from "@/services/manufacturing.service"

const carpenterHomeLoader = async ({ request }: LoaderFunctionArgs) => {
  const url = new URL(request.url)
  const from = url.searchParams.get("from") ?? undefined
  const to = url.searchParams.get("to") ?? undefined
  try {
    return await fetchCarpenterDashboard({ from, to })
  } catch (error) {
    console.error("Failed to load dashboard:", error)
    return []
  }
}

const carpenterJobsLoader = async () => {
  try {
    return await fetchCarpenterDashboard()
  } catch (error) {
    console.error("Failed to load jobs:", error)
    return []
  }
}

const carpenterHistoryLoader = async ({ request }: LoaderFunctionArgs) => {
  const url = new URL(request.url)
  const from = url.searchParams.get("from") ?? undefined
  const to = url.searchParams.get("to") ?? undefined
  try {
    return await fetchCarpenterHistory({ from, to })
  } catch (error) {
    console.error("Failed to load history:", error)
    return []
  }
}

export const carpenterRoutes: RouteObject = {
  element: <RoleGuard allowedRole={["carpenter"]} />,
  hydrateFallbackElement: <LoadingAnimation />,
  children: [
    {
      path: "carpenter",
      element: <EmployeeLayout />,
      errorElement: <ErrorBoundary />,
      children: [
        { index: true, element: <Navigate to="home" replace /> },
        { path: "home", Component: CarpenterHome, loader: carpenterHomeLoader },
        { path: "request", Component: CarpenterRequest },
        { path: "job-orders", Component: CarpenterJobs, loader: carpenterJobsLoader },
        { path: "history", Component: CarpenterHistory, loader: carpenterHistoryLoader },
        { path: "settings", Component: CarpenterSettings },
        { path: "profile", Component: CarpenterProfile },
        { path: "notifications", Component: CarpenterNotification },
        { path: "announcement", Component: CarpenterAnnouncement },
      ],
    },
  ],
}