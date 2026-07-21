import { Navigate, type RouteObject } from "react-router-dom"
import RoleGuard from "@/routes/RoleGuard.tsx"
import { LoadingAnimation } from "@/components/LoadingAnimation.tsx"
import PCLayout from "@/layouts/PCLayout.tsx"
import Dashboard from "@/pages/roles/pc/Dashboard.tsx"
import SupplierIndex, {
  SuppliersLoader,
} from "@/pages/roles/pc/supplier/Index.tsx"

export const pcRoutes: RouteObject = {
  element: <RoleGuard allowedRole={["property_custodian"]} />,
  hydrateFallbackElement: <LoadingAnimation />,
  children: [
    {
      path: "pc",
      element: <PCLayout />,
      children: [
        {
          index: true,
          element: <Navigate to={"dashboard"} replace={true} />,
        },
        {
          path: "dashboard",
          Component: Dashboard,
        },
        {
          path: "suppliers",
          Component: SupplierIndex,
          loader: SuppliersLoader,
        },
      ],
    },
  ],
}
