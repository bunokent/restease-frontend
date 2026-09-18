import { Navigate, type RouteObject } from "react-router-dom"
import RoleGuard from "@/routes/RoleGuard.tsx"
import { LoadingAnimation } from "@/components/LoadingAnimation.tsx"
import PainterHome from "@/pages/roles/painter/Home.tsx"
import PainterRequest from "@/pages/roles/painter/Request.tsx"
import ErrorBoundary from "@/pages/errors/ErrorBoundary";
import EmployeeLayout from "@/layouts/EmployeeLayout";
import PainterSettings from "@/pages/roles/painter/Settings.tsx";

// ✅ ADDED IMPORTS
import PainterJobs from "@/pages/roles/painter/Jobs.tsx"
import PainterHistory from "@/pages/roles/painter/History.tsx"
import {
  fetchPainterDashboard,
  fetchPainterHistory,
} from "@/services/manufacturing.service.ts"

// ✅ ADDED LOADERS
const painterJobsLoader = async () => {
  try {
    return await fetchPainterDashboard()
  } catch (error) {
    console.error("Failed to load painter jobs:", error)
    return []
  }
}

const painterHistoryLoader = async () => {
  try {
    return await fetchPainterHistory()
  } catch (error) {
    console.error("Failed to load painter history:", error)
    return []
  }
}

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
        // ✅ ADDED ROUTE
        {
          path: "job-orders",
          Component: PainterJobs,
          loader: painterJobsLoader,
        },
        // ✅ ADDED ROUTE
        {
          path: "history",
          Component: PainterHistory,
          loader: painterHistoryLoader,
        },
        {
          path: "settings",
          Component: PainterSettings,
        },
      ],
    },
  ],
};