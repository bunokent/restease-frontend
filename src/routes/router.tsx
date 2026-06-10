import { createBrowserRouter} from "react-router-dom"
import ProtectedRoute from "@/routes/ProtectedRoute.tsx"
import { Spinner } from "@/components/ui/spinner.tsx"
import RoleGuard from "@/routes/RoleGuard.tsx"
import AdminHome from "@/pages/roles/admin/Home.tsx"
import HRHome from "@/pages/roles/hr/Home.tsx"
import FrontdeskHome from "@/pages/roles/frontdesk/Home.tsx"
import PCHome from "@/pages/roles/pc/Home.tsx"
import DriverHome from "@/pages/roles/driver/Home.tsx"
import RiderHome from "@/pages/roles/rider/Home.tsx"
import CarpenterHome from "@/pages/roles/carpenter/Home.tsx"
import PainterHome from "@/pages/roles/painter/Home.tsx"
import DesignerHome from "@/pages/roles/designer/Home.tsx"
import Index from "@/pages/Index.tsx"
import Login, { loginLoader } from "@/pages/auth/Login.tsx"
import GuestRoute from "@/routes/GuestRoute.tsx"
import NotFound from "@/pages/errors/NotFound.tsx"


const loadingAnimation = <div className="min-h-screen flex justify-center items-center bg-white dark:bg-black">
  <Spinner />
  </div>

export const router = createBrowserRouter([
  {
    element: <ProtectedRoute />,
    hydrateFallbackElement: loadingAnimation,
    children: [
      {
        element: <RoleGuard allowedRole={["admin"]} />,
        hydrateFallbackElement: loadingAnimation,
        children: [
          {
            path: "/admin",
            Component: AdminHome,
          },
        ],
      },
      {
        element: <RoleGuard allowedRole={["hr_personnel"]} />,
        hydrateFallbackElement: loadingAnimation,
        children: [
          {
            path: "/hr",
            Component: HRHome,
          },
        ],
      },
      {
        element: <RoleGuard allowedRole={["frontdesk"]} />,
        hydrateFallbackElement: loadingAnimation,
        children: [
          {
            path: "/frontdesk",
            Component: FrontdeskHome,
          },
        ],
      },
      {
        element: <RoleGuard allowedRole={["property_custodian"]} />,
        hydrateFallbackElement: loadingAnimation,
        children: [
          {
            path: "/pc",
            Component: PCHome,
          },
        ],
      },
      {
        element: <RoleGuard allowedRole={["driver"]} />,
        hydrateFallbackElement: loadingAnimation,
        children: [
          {
            path: "/driver",
            Component: DriverHome,
          },
        ],
      },
      {
        element: <RoleGuard allowedRole={["rider"]} />,
        hydrateFallbackElement: loadingAnimation,
        children: [
          {
            path: "/rider",
            Component: RiderHome,
          },
        ],
      },
      {
        element: <RoleGuard allowedRole={["carpenter"]} />,
        hydrateFallbackElement: loadingAnimation,
        children: [
          {
            path: "/carpenter",
            Component: CarpenterHome,
          },
        ],
      },
      {
        element: <RoleGuard allowedRole={["painter"]} />,
        hydrateFallbackElement: loadingAnimation,
        children: [
          {
            path: "/painter",
            Component: PainterHome,
          },
        ],
      },
      {
        element: <RoleGuard allowedRole={["designer"]} />,
        hydrateFallbackElement: loadingAnimation,
        children: [
          {
            path: "/designer",
            Component: DesignerHome,
          },
        ],
      },
    ],
  },
  {
    element: <GuestRoute />,
    hydrateFallbackElement: loadingAnimation,
    children: [
      {
        path: "/",
        Component: Index,
      },
      {
        path: "/auth/login",
        Component: Login,
        hydrateFallbackElement: loadingAnimation,
        loader: loginLoader,
      },
    ],
  },
  {
    path: "*",
    Component: NotFound,
  },
])