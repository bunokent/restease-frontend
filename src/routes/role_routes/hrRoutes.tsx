import { Navigate, type RouteObject } from "react-router-dom"
import RoleGuard from "@/routes/RoleGuard.tsx"
import { LoadingAnimation } from "@/components/LoadingAnimation.tsx"
import HRHome from "@/pages/roles/hr/Dashboard.tsx"
import HRLayout from "@/layouts/HRLayout.tsx"
import EmpIndex, { empIndexLoader } from "@/pages/roles/hr/employees/Index.tsx"
import EmpDetails, {
  empDetailsLoader,
} from "@/pages/roles/hr/employees/Details.tsx"
import EmpEdit, { empEditLoader } from "@/pages/roles/hr/employees/Edit.tsx"
import EmpCreate, {
  rolePermissionsLoader,
} from "@/pages/roles/hr/employees/Create.tsx"
import RolesIndex, {
  employeesRolesLoader,
} from "@/pages/roles/hr/roles/Index.tsx"
import RolesEdit, { empRolesEditLoader } from "@/pages/roles/hr/roles/Edit.tsx"
import Payroll from "@/pages/roles/hr/Payroll.tsx"
import ErrorBoundary from "@/pages/errors/ErrorBoundary.tsx"

export const hrRoutes: RouteObject = {
  element: <RoleGuard allowedRole={["hr_personnel"]} />,
  hydrateFallbackElement: <LoadingAnimation />,
  children: [
    {
      element: <HRLayout />,
      path: "hr",
      errorElement: <ErrorBoundary />,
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
              Component: EmpIndex,
              loader: empIndexLoader,
            },
            {
              path: ":id",
              Component: EmpDetails,
              loader: empDetailsLoader,
            },
            {
              path: ":id/edit",
              Component: EmpEdit,
              loader: empEditLoader,
            },
            {
              path: "create",
              Component: EmpCreate,
              loader: rolePermissionsLoader,
            },
          ],
        },
        {
          path: "roles",
          children: [
            {
              index: true,
              Component: RolesIndex,
              loader: employeesRolesLoader,
            },
            {
              path: ":id/edit",
              Component: RolesEdit,
              loader: empRolesEditLoader,
            },
          ],
        },
        {
          path: "payroll",
          Component: Payroll,
        },
      ],
    },
  ],
}
