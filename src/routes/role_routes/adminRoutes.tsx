import RoleGuard from "@/routes/RoleGuard.tsx"
import { LoadingAnimation } from "@/components/LoadingAnimation.tsx"
import Home from "@/pages/roles/admin/Home.tsx"
import { Navigate, type RouteObject } from "react-router-dom"
import AdminLayout from "@/layouts/AdminLayout.tsx"
import PurchaseRequestIndex from "@/pages/roles/admin/purchase_orders/Index.tsx"
import { poIndexLoader } from "@/pages/roles/pc/purchase_orders/Index.tsx"
import { updatePurchaseOrderLoader } from "@/pages/roles/pc/purchase_orders/Update.tsx"
import ReviewPO from "@/pages/roles/admin/purchase_orders/Review.tsx"
import PurchaseOrderDetail from "@/pages/roles/admin/purchase_orders/Details.tsx"
import SupplierIndex from "@/pages/roles/admin/supplier/Index.tsx"
import SupplierItemIndex from "@/pages/roles/admin/supplier/items/Index.tsx"
import { suppliersLoader } from "@/pages/roles/pc/supplier/Index.tsx"
import { supplierItemsLoader } from "@/pages/roles/pc/supplier/items/Index.tsx"
import SupplierItemUpdate from "@/pages/roles/admin/supplier/items/Update.tsx"
import ClientIndex from "@/pages/roles/admin/plan/client/Index"
import ItemsInventoryIndex from "@/pages/roles/admin/inventory/items/Index.tsx"
import ItemsInventoryDetails from "@/pages/roles/admin/inventory/items/Details"
import { inventoryItemsLoader } from "@/pages/roles/pc/inventory/items/Index"
import { inventoryItemLoader } from "@/pages/roles/pc/inventory/items/Details"

import { clientsLoader } from "@/pages/roles/admin/plan/client/Index"
import { clientPackagesLoader } from "@/pages/roles/admin/plan/client/client_packages/Index"
import ClientPackageIndex from "@/pages/roles/admin/plan/client/client_packages/Index"
import ClientCreate from "@/pages/roles/admin/plan/client/Create"
import InclusionsIndex from "@/pages/roles/admin/plan/inclusion/Index"
import ServicePackageIndex from "@/pages/roles/admin/plan/service_package/index"
import ServicePackageShow from "@/pages/roles/admin/plan/service_package/show"
import ServicePackageEdit from "@/pages/roles/admin/plan/service_package/edit"
import AnnouncementsIndex from "@/pages/roles/admin/announcement/Index"
// import AnnouncementCreate from "@/pages/roles/admin/announcement/Create"
// import AnnouncementEdit from "@/pages/roles/admin/announcement/Edit"
// import AnnouncementDetails from "@/pages/roles/admin/announcement/Details"

// ✅ MANUFACTURING IMPORTS
import ManufacturingIndex from "@/pages/roles/admin/manufacturing/Index.tsx"
import ManufacturingDetails from "@/pages/roles/admin/manufacturing/Details.tsx"
import {
  fetchCaskets,
  fetchJobOrders,
  fetchJobOrder,
  fetchWorkersByRole,
} from "@/services/manufacturing.service.ts"

import CaseIndex from "@/pages/roles/admin/case/Index.tsx"
import { funeralCasesLoader } from "@/pages/roles/admin/case/Index.tsx"
import { PODetailLoader } from "@/pages/roles/pc/purchase_orders/Details"

// ✅ MANUFACTURING LOADER
const manufacturingIndexLoader = async () => {
  const [caskets, jobOrders, carpenters, painters, designers] =
    await Promise.all([
      fetchCaskets(),
      fetchJobOrders(),
      fetchWorkersByRole("carpenter"),
      fetchWorkersByRole("painter"),
      fetchWorkersByRole("designer"),
    ])
  return { caskets, jobOrders, carpenters, painters, designers }
}

const manufacturingDetailsLoader = async ({ params }: any) => {
  return await fetchJobOrder(Number(params.id))
}

export const adminRoutes: RouteObject = {
  element: <RoleGuard allowedRole={["admin"]} />,
  hydrateFallbackElement: <LoadingAnimation />,
  children: [
    {
      element: <AdminLayout />,
      path: "/admin",
      children: [
        {
          index: true,
          element: <Navigate to="dashboard" />,
        },
        {
          path: "dashboard",
          Component: Home,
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
              path: ":id/items/update",
              Component: SupplierItemUpdate,
              loader: supplierItemsLoader,
            },
          ],
        },
        {
          path: "purchase-orders",
          children: [
            {
              index: true,
              Component: PurchaseRequestIndex,
              loader: poIndexLoader,
            },
            {
              path: ":id",
              Component: PurchaseOrderDetail,
              loader: PODetailLoader,
            },
            {
              path: ":id/review",
              Component: ReviewPO,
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
        {
          path: "clients",
          children: [
            {
              index: true,
              Component: ClientIndex,
              loader: clientsLoader,
              shouldRevalidate: ({
                currentUrl,
                nextUrl,
                defaultShouldRevalidate,
              }) => {
                if (currentUrl.pathname !== nextUrl.pathname) {
                  return defaultShouldRevalidate
                }
                return false
              },
            },
            {
              path: "create",
              element: <ClientCreate />,
            },
            {
              path: ":id/packages",
              Component: ClientPackageIndex,
              loader: clientPackagesLoader,
            },
          ],
        },
        {
          path: "announcements",
          children: [
            {
              index: true,
              Component: AnnouncementsIndex,
            },
          ],
        },
        {
          path: "service-packages",
          children: [
            {
              index: true,
              Component: ServicePackageIndex,
            },
            {
              path: ":id",
              Component: ServicePackageShow,
            },
            {
              path: ":id/edit",
              Component: ServicePackageEdit,
            },
          ],
        },
        {
          path: "inclusions",
          children: [
            {
              index: true,
              Component: InclusionsIndex,
            },
          ],
        },
        // ✅ MANUFACTURING ROUTES (NEW)
        {
          path: "manufacturing",
          children: [
            {
              index: true,
              Component: ManufacturingIndex,
              loader: manufacturingIndexLoader,
            },
            {
              path: ":id",
              Component: ManufacturingDetails,
              loader: manufacturingDetailsLoader,
            },
          ],
        },
        {
          path: "cases",
          children: [
            {
              index: true,
              Component: CaseIndex,
              loader: funeralCasesLoader,
              shouldRevalidate: ({
                currentUrl,
                nextUrl,
                defaultShouldRevalidate,
              }) => {
                if (currentUrl.pathname !== nextUrl.pathname) {
                  return defaultShouldRevalidate
                }
                return false
              },
            },
            {
              path: "new",
              Component: CaseIndex,
              loader: funeralCasesLoader,
            },
          ],
        },
      ],
    },
  ],
}
