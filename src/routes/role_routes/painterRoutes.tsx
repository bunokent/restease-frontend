import { Navigate, type RouteObject, type LoaderFunctionArgs } from "react-router-dom"
import RoleGuard from "@/routes/RoleGuard.tsx"
import { LoadingAnimation } from "@/components/LoadingAnimation.tsx"
import PainterHome from "@/pages/roles/painter/Home.tsx"
import PainterRequest from "@/pages/roles/painter/Request.tsx"
import ErrorBoundary from "@/pages/errors/ErrorBoundary";
import EmployeeLayout from "@/layouts/EmployeeLayout";
import PainterSettings from "@/pages/roles/painter/Settings.tsx";
import PainterAnnouncement from "@/pages/roles/painter/Announcement.tsx";
import PainterJobs from "@/pages/roles/painter/Jobs.tsx"
import PainterHistory from "@/pages/roles/painter/History.tsx"
import PainterNotification from "@/pages/roles/painter/Notification.tsx"
import PainterProfile from "@/pages/roles/painter/Profile.tsx"
import {
  fetchPainterDashboard,
  fetchPainterHistory,
} from "@/services/manufacturing.service.ts"

const painterHomeLoader = async ({ request }: LoaderFunctionArgs) => {
  const url = new URL(request.url)
  const from = url.searchParams.get("from") ?? undefined
  const to = url.searchParams.get("to") ?? undefined
  try {
    return await fetchPainterDashboard({ from, to })
  } catch (error) {
    console.error("Failed to load painter dashboard:", error)
    return []
  }
}

const painterJobsLoader = async () => {
  try {
    return await fetchPainterDashboard()
  } catch (error) {
    console.error("Failed to load painter jobs:", error)
    return []
  }
}

const painterHistoryLoader = async ({ request }: LoaderFunctionArgs) => {
  const url = new URL(request.url)
  const from = url.searchParams.get("from") ?? undefined
  const to = url.searchParams.get("to") ?? undefined
  try {
    return await fetchPainterHistory({ from, to })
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
        { index: true, element: <Navigate to="home" replace /> },
        { path: "home", Component: PainterHome, loader: painterHomeLoader },
        { path: "request", Component: PainterRequest },
        { path: "job-orders", Component: PainterJobs, loader: painterJobsLoader },
        { path: "history", Component: PainterHistory, loader: painterHistoryLoader },
        { path: "settings", Component: PainterSettings },
        { path: "profile", Component: PainterProfile },
        { path: "notifications", Component: PainterNotification },
        { path: "announcement", Component: PainterAnnouncement },
      ],
    },
  ],
}