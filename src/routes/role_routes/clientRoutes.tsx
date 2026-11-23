import { type RouteObject } from "react-router-dom";
import RoleGuard from "@/routes/RoleGuard.tsx";
import { LoadingAnimation } from "@/components/LoadingAnimation.tsx";
import ClientLayout from "@/layouts/ClientLayout.tsx";
import ClientDashboard from "@/pages/client/Index.tsx";
import ClientPackages from "@/pages/client/Packages.tsx";
import ClientInvoices from "@/pages/client/Invoices.tsx";
import ClientSettings from "@/pages/client/Settings.tsx"
import ClientPreOrders from "@/pages/client/PreOrders.tsx";

export const clientRoutes: RouteObject = {
  element: <RoleGuard allowedRole={["client"]} />,
  hydrateFallbackElement: <LoadingAnimation />,
  children: [
    {
      path: "/client",
      element: <ClientLayout />,
      children: [
        {
          index: true,
          Component: ClientDashboard,
        },
        {
          path: "packages",
          Component: ClientPackages,
        },
        {
          path: "invoices",
          Component: ClientInvoices,
        },
        {
          path: "pre-orders",
          Component: ClientPreOrders,
        },
        {
          path: "settings",
          Component: ClientSettings,
        },
      ],
    },
  ],
};
