import { Navigate, type RouteObject } from "react-router-dom"
import RoleGuard from "@/routes/RoleGuard.tsx"
import PermissionRoute from "@/routes/PermissionRoute.tsx"
import { PropertyCustodianPermission } from "@/constants/Permissions.ts"
import { LoadingAnimation } from "@/components/LoadingAnimation.tsx"
import PCLayout from "@/layouts/PCLayout.tsx"
import Dashboard from "@/pages/roles/pc/Dashboard.tsx"
import PCRequest from "@/pages/roles/pc/Request.tsx"
import PCNotificationsIndex from "@/pages/roles/pc/notifications/Index.tsx"
import SupplierIndex, {
  suppliersLoader,
} from "@/pages/roles/pc/supplier/Index.tsx"
import SupplierItemIndex, {
  supplierItemsLoader,
} from "@/pages/roles/pc/supplier/items/Index.tsx"
import SupplierItemUpdate from "@/pages/roles/pc/supplier/items/Update.tsx"
import PurchaseRequestIndex, {
  purchaseRequestsLoader,
} from "@/pages/roles/pc/purchase_requests/Index.tsx"
import PurchaseRequestDetail, {
  purchaseRequestLoader,
} from "@/pages/roles/pc/purchase_requests/Details.tsx"
import PurchaseOrderIndex, {
  poIndexLoader,
} from "@/pages/roles/pc/purchase_orders/Index.tsx"
import PurchaseOrderUpdate, {
  updatePurchaseOrderLoader,
} from "@/pages/roles/pc/purchase_orders/Update.tsx"
import PurchaseOrderDetail, {
  PODetailLoader,
} from "@/pages/roles/pc/purchase_orders/Details.tsx"
import ItemsInventoryIndex, {
  inventoryItemsLoader,
} from "@/pages/roles/pc/inventory/items/Index.tsx"
import ItemsInventoryDetails, {
  inventoryItemLoader,
} from "@/pages/roles/pc/inventory/items/Details"
import BulkCreate, {
  bulkCreateLoader,
} from "@/pages/roles/pc/purchase_orders/BulkCreate"
import DeliveryIndex, {
  deliveryIndexLoader,
} from "@/pages/roles/pc/deliveries/Index"
import CasketsInventoryIndex, {
  casketsInventoryLoader,
} from "@/pages/roles/pc/inventory/caskets/Index"
import AnnouncementsIndex from "@/pages/roles/pc/announcements/Index"
import ConvertToPO, {
  convertToPOLoader,
} from "@/pages/roles/pc/purchase_requests/ConvertToPO"
import CreatePOIndex, {
  createPOLoader,
} from "@/pages/roles/pc/purchase_orders/Create"
import Restock, {
  restockLoader,
} from "@/pages/roles/pc/inventory/items/Restock"
import DeliveryDetails, {
  deliveryDetailsLoader,
} from "@/pages/roles/pc/deliveries/Details"
import CasketsInventoryDetails, {
  inventoryCasketLoader,
} from "@/pages/roles/pc/inventory/caskets/Details"
import RestockCasket, {
  casketRestockLoader,
} from "@/pages/roles/pc/inventory/caskets/Restock"
import ReturnSlipIndex, {
  returnSlipIndexLoader,
} from "@/pages/roles/pc/returns/Index"
import ReturnSlipDetails, {
  returnSlipDetailsLoader,
} from "@/pages/roles/pc/returns/Details"
import PurchasePaymentsIndex, {
  purchasePaymentsLoader,
} from "@/pages/roles/pc/purchase_payments/Index"
import PaymentBatchDetailsPage, {
  paymentBatchDetailsLoader,
} from "@/pages/roles/pc/purchase_payments/Details"
import PCCashReturnsIndex from "@/pages/roles/pc/cash_returns/Index"

import TransportListPage from "@/pages/roles/pc/transports/Index"
import TransportDetailsPage from "@/pages/roles/pc/transports/Details"
import WakeScheduleIndex from "@/pages/roles/admin/wake/Index.tsx"
import WakeScheduleDetail from "@/pages/roles/admin/wake/Detail.tsx"
import DispatchRequestsIndex from "@/pages/roles/pc/dispatch-requests/Index.tsx"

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
          path: "request",
          Component: PCRequest,
        },
        {
          path: "notifications",
          Component: PCNotificationsIndex,
        },
        {
          path: "suppliers",
          element: <PermissionRoute permission={PropertyCustodianPermission.CAN_MANAGE_SUPPLIERS} />,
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
              path: ":id/items/update",
              Component: SupplierItemUpdate,
              loader: supplierItemsLoader,
            },
          ],
        },
        {
          path: "purchase-requests",
          element: <PermissionRoute permission={PropertyCustodianPermission.CAN_REVIEW_REQUEST} />,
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
              Component: ConvertToPO,
              loader: convertToPOLoader,
            },
          ],
        },
        {
          path: "transports",
          element: <PermissionRoute permission={PropertyCustodianPermission.CAN_MANAGE_TRANSPORTS} />,
          children: [
            {
              index: true,
              Component: TransportListPage,
            },
            {
              path: ":id",
              Component: TransportDetailsPage,
            },
          ],
        },
        {
          path: "purchase-orders",
          element: <PermissionRoute permission={PropertyCustodianPermission.CAN_REVIEW_PURCHASE_ORDERS} />,
          children: [
            {
              index: true,
              Component: PurchaseOrderIndex,
              loader: poIndexLoader,
            },
            {
              path: "create",
              Component: CreatePOIndex,
              loader: createPOLoader,
            },
            {
              path: "bulk-create",
              Component: BulkCreate,
              loader: bulkCreateLoader,
            },
            {
              path: ":id",
              Component: PurchaseOrderDetail,
              loader: PODetailLoader,
            },
            {
              path: ":id/update",
              Component: PurchaseOrderUpdate,
              loader: updatePurchaseOrderLoader,
            },
          ],
        },
        {
          path: "purchase-payments",
          element: <PermissionRoute permission={PropertyCustodianPermission.CAN_MANAGE_PURCHASE_PAYMENTS} />,
          children: [
            {
              index: true,
              Component: PurchasePaymentsIndex,
              loader: purchasePaymentsLoader,
            },
            {
              path: "payment-batches/:id",
              Component: PaymentBatchDetailsPage,
              loader: paymentBatchDetailsLoader,
            },
          ],
        },
        {
          path: "cash-returns",
          element: (
            <PermissionRoute
              permission={PropertyCustodianPermission.CAN_MANAGE_CASH_RETURNS}
            />
          ),
          children: [{ index: true, Component: PCCashReturnsIndex }],
        },
        {
          path: "inventory",
          element: <PermissionRoute permission={PropertyCustodianPermission.CAN_MANAGE_ITEM_INVENTORY} />,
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
                  path: "restock",
                  Component: Restock,
                  loader: restockLoader,
                },
                {
                  path: ":id",
                  Component: ItemsInventoryDetails,
                  loader: inventoryItemLoader,
                },
              ],
            },
            {
              path: "caskets",
              element: <PermissionRoute permission={PropertyCustodianPermission.CAN_MANAGE_CASKET_INVENTORY} />,
              children: [
                {
                  index: true,
                  Component: CasketsInventoryIndex,
                  loader: casketsInventoryLoader,
                },
                {
                  path: "restock",
                  Component: RestockCasket,
                  loader: casketRestockLoader,
                },
                {
                  path: ":id",
                  Component: CasketsInventoryDetails,
                  loader: inventoryCasketLoader,
                },
              ],
            },
          ],
        },
        {
          path: "deliveries",
          element: <PermissionRoute permission={PropertyCustodianPermission.CAN_MANAGE_DELIVERIES} />,
          children: [
            {
              index: true,
              Component: DeliveryIndex,
              loader: deliveryIndexLoader,
            },
            {
              path: ":id",
              Component: DeliveryDetails,
              loader: deliveryDetailsLoader,
            },
          ],
        },
        {
          path: "wake-schedule",
          element: (
            <PermissionRoute permission={PropertyCustodianPermission.CAN_VIEW_WAKE_SCHEDULE} />
          ),
          children: [
            {
              index: true,
              Component: WakeScheduleIndex,
            },
            {
              path: ":id",
              Component: WakeScheduleDetail,
            },
          ],
        },
        {
          path: "dispatch-requests",
          Component: DispatchRequestsIndex,
        },
        {
          path: "returns",
          element: <PermissionRoute permission={PropertyCustodianPermission.CAN_MANAGE_RETURNS} />,
          children: [
            {
              index: true,
              Component: ReturnSlipIndex,
              loader: returnSlipIndexLoader,
            },
            {
              path: ":id",
              Component: ReturnSlipDetails,
              loader: returnSlipDetailsLoader,
            },
          ],
        },
        {
          path: "announcements",
          element: <PermissionRoute permission={PropertyCustodianPermission.CAN_VIEW_ANNOUNCEMENTS} />,
          children: [
            {
              index: true,
              Component: AnnouncementsIndex,
            },
          ],
        },
      ],
    },
  ],
}
