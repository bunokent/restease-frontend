import { Navigate, type RouteObject } from "react-router-dom"

import RoleGuard from "@/routes/RoleGuard"

import { LoadingAnimation } from "@/components/LoadingAnimation"

import RiderLayout from "@/layouts/RiderLayout"

import RiderHome from "@/pages/roles/rider/Home"
import RiderSettings from "@/pages/roles/rider/Settings"
// import RiderHistory from "@/pages/roles/rider/History"

import ErrorBoundary from "@/pages/errors/ErrorBoundary"

// import {
//   fetchRiderDashboard,
//   fetchRiderHistory,
// } from "@/services/rider.service"

// const riderHomeLoader = async () => {
//   try {
//     return await fetchRiderDashboard()
//   } catch (error) {
//     console.error("Failed to load dashboard:", error)
//     return []
//   }
// }

const riderHistoryLoader = async () => {
  // try {
  //   return await fetchRiderHistory()
  // } catch (error) {
  //   console.error("Failed to load history:", error)
  //   return []
  // }
  return []
}

export const riderRoutes: RouteObject = {
  element: <RoleGuard allowedRole={["rider"]} />,
  hydrateFallbackElement: <LoadingAnimation />,
  children: [
    {
      path: "rider",
      element: <RiderLayout />,
      errorElement: <ErrorBoundary />,
      children: [
        {
          index: true,
          element: <Navigate to="home" replace />,
        },

        {
          path: "home",
          Component: RiderHome,
        },
        {
          path: "settings",
          Component: RiderSettings,
        },
        // {
        //   path: "history",
        //   Component: RiderHistory,
        //   loader: riderHistoryLoader,
        // },
      ],
    },
  ],
}
