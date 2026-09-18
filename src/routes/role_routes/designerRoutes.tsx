import { Navigate, type RouteObject } from "react-router-dom"
import RoleGuard from "@/routes/RoleGuard.tsx"
import { LoadingAnimation } from "@/components/LoadingAnimation.tsx"
import DesignerHome from "@/pages/roles/designer/Home.tsx"
import DesignerRequest from "@/pages/roles/designer/Request.tsx"
import ErrorBoundary from "@/pages/errors/ErrorBoundary";
import EmployeeLayout from "@/layouts/EmployeeLayout";
import DesignerSettings from "@/pages/roles/designer/Settings.tsx";

// ✅ ADDED IMPORTS
import DesignerJobs from "@/pages/roles/designer/Jobs.tsx"
import DesignerHistory from "@/pages/roles/designer/History.tsx"
import {
  fetchDesignerDashboard,
  fetchDesignerHistory,
} from "@/services/manufacturing.service.ts"

// ✅ ADDED LOADERS
const designerJobsLoader = async () => {
  try {
    return await fetchDesignerDashboard()
  } catch (error) {
    console.error("Failed to load designer jobs:", error)
    return []
  }
}

const designerHistoryLoader = async () => {
  try {
    return await fetchDesignerHistory()
  } catch (error) {
    console.error("Failed to load designer history:", error)
    return []
  }
}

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
          // ✅ ADDED ROUTE
          {
            path: "job-orders",
            Component: DesignerJobs,
            loader: designerJobsLoader,
          },
          // ✅ ADDED ROUTE
          {
            path: "history",
            Component: DesignerHistory,
            loader: designerHistoryLoader,
          },
          {
            path: "settings",
            Component: DesignerSettings,
          },
        ],
      },
  ],
};