import { Navigate, type RouteObject, type LoaderFunctionArgs } from "react-router-dom"
import RoleGuard from "@/routes/RoleGuard.tsx"
import { LoadingAnimation } from "@/components/LoadingAnimation.tsx"
import DesignerHome from "@/pages/roles/designer/Home.tsx"
import DesignerRequest from "@/pages/roles/designer/Request.tsx"
import ErrorBoundary from "@/pages/errors/ErrorBoundary";
import EmployeeLayout from "@/layouts/EmployeeLayout";
import DesignerSettings from "@/pages/roles/designer/Settings.tsx";
import DesignerAnnouncement from "@/pages/roles/designer/Announcement.tsx";
import DesignerJobs from "@/pages/roles/designer/Jobs.tsx"
import DesignerHistory from "@/pages/roles/designer/History.tsx"
import DesignerNotification from "@/pages/roles/designer/Notification.tsx"
import DesignerProfile from "@/pages/roles/designer/Profile.tsx"
import {
  fetchDesignerDashboard,
  fetchDesignerHistory,
} from "@/services/manufacturing.service.ts"

const designerHomeLoader = async ({ request }: LoaderFunctionArgs) => {
  const url = new URL(request.url)
  const from = url.searchParams.get("from") ?? undefined
  const to = url.searchParams.get("to") ?? undefined
  try {
    return await fetchDesignerDashboard({ from, to })
  } catch (error) {
    console.error("Failed to load designer dashboard:", error)
    return []
  }
}

const designerJobsLoader = async () => {
  try {
    return await fetchDesignerDashboard()
  } catch (error) {
    console.error("Failed to load designer jobs:", error)
    return []
  }
}

const designerHistoryLoader = async ({ request }: LoaderFunctionArgs) => {
  const url = new URL(request.url)
  const from = url.searchParams.get("from") ?? undefined
  const to = url.searchParams.get("to") ?? undefined
  try {
    return await fetchDesignerHistory({ from, to })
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
        { index: true, element: <Navigate to="home" replace /> },
        { path: "home", Component: DesignerHome, loader: designerHomeLoader },
        { path: "request", Component: DesignerRequest },
        { path: "job-orders", Component: DesignerJobs, loader: designerJobsLoader },
        { path: "history", Component: DesignerHistory, loader: designerHistoryLoader },
        { path: "settings", Component: DesignerSettings },
        { path: "profile", Component: DesignerProfile },
        { path: "notifications", Component: DesignerNotification },
        { path: "announcement", Component: DesignerAnnouncement },
      ],
    },
  ],
}