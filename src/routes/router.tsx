import { createBrowserRouter, Navigate } from "react-router-dom"
import ProtectedRoute from "@/routes/ProtectedRoute.tsx"
import RoleGuard from "@/routes/RoleGuard.tsx"
import AdminHome from "@/pages/roles/admin/Home.tsx"
import HRHome from "@/pages/roles/hr/Dashboard.tsx"
import FrontdeskHome from "@/pages/roles/frontdesk/Home.tsx"
import PCHome from "@/pages/roles/pc/Home.tsx"
import DriverHome from "@/pages/roles/driver/Home.tsx"
import RiderHome from "@/pages/roles/rider/Home.tsx"
import CarpenterHome from "@/pages/roles/carpenter/Home.tsx"
import PainterHome from "@/pages/roles/painter/Home.tsx"
import DesignerHome from "@/pages/roles/designer/Home.tsx"
import Index from "@/pages/Index.tsx"
import Login from "@/pages/auth/Login.tsx"
import GuestRoute from "@/routes/GuestRoute.tsx"
import NotFound from "@/pages/errors/NotFound.tsx"
import HRLayout from "@/layouts/HRLayout.tsx"
import RolePermissions from "@/pages/roles/hr/RolePermissions.tsx"
import Payroll from "@/pages/roles/hr/Payroll.tsx"
import {
  employeeLoader,
  employeesLoader,
  rolePermissionsLoader,
} from "@/routes/loader/hris.loader.ts"
import Employees from "@/pages/roles/hr/Employees.tsx"
import EmployeeDetails from "@/pages/roles/hr/EmployeeDetails.tsx"
import EmployeeCreate from "@/pages/roles/hr/EmployeeCreate.tsx"
import { LoadingAnimation } from "@/components/LoadingAnimation.tsx"
import { loginLoader } from "@/routes/loader/auth.loader.ts"
import Setup from "@/pages/auth/Setup.tsx"
import TokenGuard from "@/routes/TokenGuard.tsx"
import ForgotPassword from "@/pages/auth/ForgotPassword.tsx"
import ResetPassword from "@/pages/auth/ResetPassword.tsx"


export const router = createBrowserRouter([
  {
    element: <ProtectedRoute />,
    hydrateFallbackElement: <LoadingAnimation />,
    children: [
      {
        element: <RoleGuard allowedRole={["admin"]} />,
        hydrateFallbackElement: <LoadingAnimation />,
        children: [
          {
            path: "/admin",
            Component: AdminHome,
          },
        ],
      },
      {
        element: <RoleGuard allowedRole={["hr_personnel"]} />,
        hydrateFallbackElement: <LoadingAnimation />,
        children: [
          {
            element: <HRLayout />,
            path: "hr",
            children: [
              {
                index: true,
                element: <Navigate to="dashboard" replace />,
              },
              {
                path: "dashboard",
                Component: HRHome,
              },
              {
                path: "employees",
                children: [
                  {
                    index: true,
                    Component: Employees,
                    loader: employeesLoader,
                  },
                  {
                    path: ":id",
                    Component: EmployeeDetails,
                    loader: employeeLoader,
                  },
                  {
                    path: "create",
                    Component: EmployeeCreate,
                    loader: rolePermissionsLoader,
                  },
                ],
              },
              {
                path: "role-permissions",
                Component: RolePermissions,
              },
              {
                path: "payroll",
                Component: Payroll,
              },
            ],
          },
        ],
      },
      {
        element: <RoleGuard allowedRole={["frontdesk"]} />,
        hydrateFallbackElement: <LoadingAnimation />,
        children: [
          {
            path: "/frontdesk",
            Component: FrontdeskHome,
          },
        ],
      },
      {
        element: <RoleGuard allowedRole={["property_custodian"]} />,
        hydrateFallbackElement: <LoadingAnimation />,
        children: [
          {
            path: "/pc",
            Component: PCHome,
          },
        ],
      },
      {
        element: <RoleGuard allowedRole={["driver"]} />,
        hydrateFallbackElement: <LoadingAnimation />,
        children: [
          {
            path: "/driver",
            Component: DriverHome,
          },
        ],
      },
      {
        element: <RoleGuard allowedRole={["rider"]} />,
        hydrateFallbackElement: <LoadingAnimation />,
        children: [
          {
            path: "/rider",
            Component: RiderHome,
          },
        ],
      },
      {
        element: <RoleGuard allowedRole={["carpenter"]} />,
        hydrateFallbackElement: <LoadingAnimation />,
        children: [
          {
            path: "/carpenter",
            Component: CarpenterHome,
          },
        ],
      },
      {
        element: <RoleGuard allowedRole={["painter"]} />,
        hydrateFallbackElement: <LoadingAnimation />,
        children: [
          {
            path: "/painter",
            Component: PainterHome,
          },
        ],
      },
      {
        element: <RoleGuard allowedRole={["designer"]} />,
        hydrateFallbackElement: <LoadingAnimation />,
        children: [
          {
            path: "/designer",
            Component: DesignerHome,
          },
        ],
      },
    ],
  },
  {
    element: <GuestRoute />,
    hydrateFallbackElement: <LoadingAnimation />,
    children: [
      {
        path: "/",
        Component: Index,
      },
      {
        path: "/auth/login",
        Component: Login,
        hydrateFallbackElement: <LoadingAnimation />,
        loader: loginLoader,
      },
      {
        path: "/auth/forgot-password",
        Component: ForgotPassword,
      },
    ],
  },
  {
    element: <TokenGuard />,
    children: [
      {
        path: "/auth/setup",
        Component: Setup,
      },
      {
        path: "/auth/reset-password",
        Component: ResetPassword,
      },
    ],
  },
  {
    path: "*",
    Component: NotFound,
  },
])