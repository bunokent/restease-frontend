import { Navigate, type RouteObject } from "react-router-dom"

import RoleGuard from "@/routes/RoleGuard"
import { LoadingAnimation } from "@/components/LoadingAnimation"

import EmployeeLayout from "@/layouts/EmployeeLayout"
import CarpenterHome from "@/pages/roles/carpenter/Home"
import CarpenterRequest from "@/pages/roles/carpenter/Request"
import ErrorBoundary from "@/pages/errors/ErrorBoundary"
import CarpenterNotification from "@/pages/roles/carpenter/Notification"

// ✅ Manufacturing additions
import CarpenterJobs from "@/pages/roles/carpenter/Jobs"
import CarpenterHistory from "@/pages/roles/carpenter/History"
import {
  fetchCarpenterDashboard,
  fetchCarpenterHistory,
} from "@/services/manufacturing.service"


const carpenterHomeLoader = async () => {
  try {
    return await fetchCarpenterDashboard()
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

const carpenterHistoryLoader = async () => {
  try {
    return await fetchCarpenterHistory()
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
        {
          index: true,
          element: <Navigate to="home" replace />,
        },
        {
          path: "home",
          Component: CarpenterHome,
          loader: carpenterHomeLoader,
        },
        {
          path: "request",
          Component: CarpenterRequest,
        },
        {
          path: "notifications",
          Component: CarpenterNotification,
        },
       
        {
          path: "job-orders",
          Component: CarpenterJobs,
          loader: carpenterJobsLoader,
        },
        {
          path: "history",
          Component: CarpenterHistory,
          loader: carpenterHistoryLoader,
        },
      ],
    },
  ],
}