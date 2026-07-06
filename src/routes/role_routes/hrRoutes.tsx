import { Navigate, type RouteObject } from "react-router-dom"
import RoleGuard from "@/routes/RoleGuard.tsx"
import { LoadingAnimation } from "@/components/LoadingAnimation.tsx"
import HRHome from "@/pages/roles/hr/Dashboard.tsx"
import HRLayout from "@/layouts/HRLayout.tsx"
import Employees from "@/pages/roles/hr/Employees.tsx"
import {
  employeeLoader,
  employeesLoader,
  rolePermissionsLoader,
} from "@/routes/loader/hris.loader.ts"
import EmployeeDetails from "@/pages/roles/hr/EmployeeDetails.tsx"
import EmployeeCreate from "@/pages/roles/hr/EmployeeCreate.tsx"
import RolePermissions from "@/pages/roles/hr/RolePermissions.tsx"
import Payroll from "@/pages/roles/hr/Payroll.tsx"
import EmployeeEdit from "@/pages/roles/hr/EmployeeEdit.tsx"

export const hrRoutes: RouteObject = {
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
              path: ":id/edit",
              Component: EmployeeEdit,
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
}