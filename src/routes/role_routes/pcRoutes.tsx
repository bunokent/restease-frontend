import { Navigate, type RouteObject } from "react-router-dom"
import RoleGuard from "@/routes/RoleGuard.tsx"
import { LoadingAnimation } from "@/components/LoadingAnimation.tsx"
import PCLayout from "@/layouts/PCLayout.tsx"
import Dashboard from "@/pages/roles/pc/Dashboard.tsx"
import SupplierIndex, {
  SuppliersLoader,
} from "@/pages/roles/pc/supplier/Index.tsx"
import SupplierItemIndex, {
  supplierItemsLoader,
} from "@/pages/roles/pc/supplier/items/Index.tsx"
import SupplierItemUpdate from "@/pages/roles/pc/supplier/items/Update.tsx"
import SupplierItemCreate, {
  itemsLoader,
} from "@/pages/roles/pc/supplier/items/Create.tsx"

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
          children: [
            {
              index: true,
              Component: SupplierIndex,
              loader: SuppliersLoader,
            },
            {
              path: ":id/items",
              Component: SupplierItemIndex,
              loader: supplierItemsLoader,
            },
            {
              path: ":id/items/create",
              Component: SupplierItemCreate,
              loader: itemsLoader,
            },
            {
              path: ":id/items/update",
              Component: SupplierItemUpdate,
              loader: supplierItemsLoader,
            }
          ],
        },
      ],
    },
  ],
}
