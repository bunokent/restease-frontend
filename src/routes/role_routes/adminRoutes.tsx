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
          element: <Navigate to="/admin" />,
        },
        {
          path: "dashboard",
          Component: Home,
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
              loader: updatePurchaseOrderLoader,
            },
            {
              path: ":id/review",
              Component: ReviewPO,
              loader: updatePurchaseOrderLoader,
            },
          ],
        },
      ],
    },
  ],
}
