import { Navigate, type RouteObject } from "react-router-dom"
import RoleGuard from "@/routes/RoleGuard.tsx"
import { LoadingAnimation } from "@/components/LoadingAnimation.tsx"
import PCLayout from "@/layouts/PCLayout.tsx"
import Dashboard from "@/pages/roles/pc/Dashboard.tsx"
import SupplierIndex, {
  suppliersLoader,
} from "@/pages/roles/pc/supplier/Index.tsx"
import SupplierItemIndex, {
  supplierItemsLoader,
} from "@/pages/roles/pc/supplier/items/Index.tsx"
import SupplierItemUpdate from "@/pages/roles/pc/supplier/items/Update.tsx"
import SupplierItemCreate, {
  itemsLoader,
} from "@/pages/roles/pc/supplier/items/Create.tsx"
import PurchaseRequestIndex, {
  purchaseRequestsLoader,
} from "@/pages/roles/pc/purchase_requests/Index.tsx"
import PurchaseRequestDetail, {
  purchaseRequestLoader,
} from "@/pages/roles/pc/purchase_requests/Details.tsx"
import PurchaseOrderIndex, {
  poIndexLoader,
} from "@/pages/roles/pc/purchase_orders/Index.tsx"
import ConvertToPo, {
  convertToPoLoader,
} from "@/pages/roles/pc/purchase_requests/ConvertToPo.tsx"
import PurchaseOrderUpdate, {
  updatePurchaseOrderLoader,
} from "@/pages/roles/pc/purchase_orders/Update.tsx"
import PurchaseOrderDetail from "@/pages/roles/pc/purchase_orders/Details.tsx"
import ItemsInventoryIndex, {
  inventoryItemsLoader,
} from "@/pages/roles/pc/inventory/Index.tsx"
import ItemsInventoryDetails, {
  inventoryItemLoader,
} from "@/pages/roles/pc/inventory/Details"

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
              loader: suppliersLoader,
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
            },
          ],
        },
        {
          path: "purchase-requests",
          children: [
            {
              index: true,
              Component: PurchaseRequestIndex,
              loader: purchaseRequestsLoader,
            },
            {
              path: ":id",
              Component: PurchaseRequestDetail,
              loader: purchaseRequestLoader,
            },
            {
              path: "convert-to-po",
              Component: ConvertToPo,
              loader: convertToPoLoader,
            },
          ],
        },
        {
          path: "purchase-orders",
          children: [
            {
              index: true,
              Component: PurchaseOrderIndex,
              loader: poIndexLoader,
            },
            {
              path: ":id",
              Component: PurchaseOrderDetail,
              loader: updatePurchaseOrderLoader,
            },
            {
              path: ":id/update",
              Component: PurchaseOrderUpdate,
              loader: updatePurchaseOrderLoader,
            },
          ],
        },
        {
          path: "inventory",
          children: [
            {
              index: true,
              element: <Navigate to={"items"} replace={true} />,
            },
            {
              path: "items",
              children: [
                {
                  index: true,
                  Component: ItemsInventoryIndex,
                  loader: inventoryItemsLoader,
                },
                {
                  path: ":id",
                  Component: ItemsInventoryDetails,
                  loader: inventoryItemLoader,
                },
              ],
            },
          ],
        },
      ],
    },
  ],
}
