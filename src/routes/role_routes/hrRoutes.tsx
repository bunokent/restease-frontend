import { Navigate, type RouteObject } from "react-router-dom"
import RoleGuard from "@/routes/RoleGuard.tsx"
import PermissionRoute from "@/routes/PermissionRoute.tsx"
import { HRPersonnelPermission } from "@/constants/Permissions.ts"
import { LoadingAnimation } from "@/components/LoadingAnimation.tsx"
import HRDashboard, { hrDashboardLoader } from "@/pages/roles/hr/Dashboard"
import HRLayout from "@/layouts/HRLayout.tsx"
import EmpIndex, { empIndexLoader } from "@/pages/roles/hr/employees/Index.tsx"
import HRNotification from "@/pages/roles/hr/Notification"
import EmpDetails, {
  empDetailsLoader,
} from "@/pages/roles/hr/employees/Details.tsx"
import RolesIndex, {
  employeesRolesLoader,
} from "@/pages/roles/hr/roles/Index.tsx"
import PayrollPeriods, {
  payrollPeriodsLoader,
} from "@/pages/roles/hr/Payroll.tsx"
import PayrollPeriodDetails, {
  payrollPeriodDetailsLoader,
} from "@/pages/roles/hr/PayrollPeriodDetails.tsx"
import PayRates, { payRatesLoader } from "@/pages/roles/hr/PayRates.tsx"
import PayslipDetails, {
  payslipDetailsLoader,
} from "@/pages/roles/hr/PayslipDetails.tsx"
import PayslipHistory, {
  payslipHistoryLoader,
} from "@/pages/roles/hr/PayslipHistory.tsx"
import HRCashAdvanceIndex from "@/pages/roles/hr/cash_advance/Index.tsx"
import HRCashAdvanceDetails, {
  cashAdvanceDetailsLoader,
} from "@/pages/roles/hr/cash_advance/Details.tsx"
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
          Component: HRDashboard,
          loader: hrDashboardLoader,
        },
        { 
          path: "notifications", 
          element: <HRNotification /> 
        },
        {
          path: "employees",
          element: (
            <PermissionRoute
              permission={HRPersonnelPermission.CAN_MANAGE_EMPLOYEES}
            />
          ),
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
          ],
        },
        {
          path: "roles",
          element: (
            <PermissionRoute
              permission={HRPersonnelPermission.CAN_MANAGE_ROLES}
            />
          ),
          children: [
            {
              index: true,
              Component: RolesIndex,
              loader: employeesRolesLoader,
            },
          ],
        },
        {
          path: "paylips",
          element: (
            <PermissionRoute
              permission={HRPersonnelPermission.CAN_MANAGE_PAYROLL}
            />
          ),
          Component: PayslipHistory,
          loader: payslipHistoryLoader,
        },
        {
          path: "payslips/:id",
          element: (
            <PermissionRoute
              permission={HRPersonnelPermission.CAN_MANAGE_PAYROLL}
            />
          ),
          Component: PayslipDetails,
          loader: payslipDetailsLoader,
        },
        {
          path: "payroll",
          element: (
            <PermissionRoute
              permission={HRPersonnelPermission.CAN_MANAGE_PAYROLL}
            />
          ),
          children: [
            {
              index: true,
              Component: PayrollPeriods,
              loader: payrollPeriodsLoader,
            },
            {
              path: "history",
              Component: PayslipHistory,
              loader: payslipHistoryLoader,
            },
            {
              path: ":id",
              Component: PayrollPeriodDetails,
              loader: payrollPeriodDetailsLoader,
            },
            {
              path: "payslip/:id",
              Component: PayslipDetails,
              loader: payslipDetailsLoader,
            },
          ],
        },
        {
          path: "pay-rates",
          element: (
            <PermissionRoute
              permission={HRPersonnelPermission.CAN_MANAGE_PAY_RATES}
            />
          ),
          children: [
            {
              index: true,
              Component: PayRates,
              loader: payRatesLoader,
            },
          ],
        },
        {
          path: "cash-requests",
          element: <Navigate to="/hr/cash_advance" replace />,
        },
        {
          path: "cash-advance",
          element: <Navigate to="/hr/cash_advance" replace />,
        },
        {
          path: "cash-advance/:id",
          element: <Navigate to="/hr/cash_advance" replace />,
        },
        {
          path: "cash_advance",
          Component: HRCashAdvanceIndex,
        },
        {
          path: "cash_advance/:id",
          Component: HRCashAdvanceDetails,
          loader: cashAdvanceDetailsLoader,
        },
      ],
    },
  ],
}
