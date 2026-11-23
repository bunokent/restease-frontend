import { Navigate, type RouteObject } from "react-router-dom"
import RoleGuard from "@/routes/RoleGuard.tsx"
import { LoadingAnimation } from "@/components/LoadingAnimation.tsx"
import FrontdeskLayout from "@/layouts/FrontdeskLayout.tsx"
import FrontdeskHome from "@/pages/roles/frontdesk/Home.tsx"
import FrontdeskRequest from "@/pages/roles/frontdesk/Request.tsx"
import ErrorBoundary from "@/pages/errors/ErrorBoundary.tsx"
import FrontdeskNotification from "@/pages/roles/frontdesk/Notification"

import ClientIndex, {
  clientsLoader,
} from "@/pages/roles/admin/plan/client/Index.tsx"
import ClientView, {
  clientViewLoader,
} from "@/pages/roles/admin/plan/client/View"
import ClientCreate from "@/pages/roles/admin/plan/client/Create"
import PreRegistrationReviewIndex from "@/pages/roles/admin/plan/pre_registration/Index"

// Frontdesk manages the same service package catalog the admin uses
// (shared pages, role-aware internal links).
import ServicePackageIndex from "@/pages/roles/admin/plan/service_package/index"
import ServicePackageShow from "@/pages/roles/admin/plan/service_package/show"
import ServicePackageEdit from "@/pages/roles/admin/plan/service_package/edit"

import CaseIndex from "@/pages/roles/frontdesk/case/Index.tsx"
import CaseCreate, {
  caseCreateLoader,
} from "@/pages/roles/admin/case/Create.tsx"
import CaseDetailPage from "@/pages/roles/frontdesk/case/Details.tsx"
import { funeralCasesLoader } from "@/pages/roles/admin/case/Index.tsx"
import { caseDetailLoader } from "@/components/case/FuneralCaseDetails.tsx"
import BodyRetrievalIndex, {
  bodyRetrievalLoader,
} from "@/pages/roles/admin/body_retrieval/Index.tsx"
import EmbalmerAssignmentIndex, {
  embalmerAssignmentLoader,
} from "@/pages/roles/admin/embalmer_assignment/Index.tsx"
import PermissionRoute from "@/routes/PermissionRoute.tsx"
import { FrontdeskPermission } from "@/constants/Permissions"
import FrontdeskAnnouncements from "@/pages/roles/frontdesk/announcements/Index"
import WakeScheduleIndex from "@/pages/roles/admin/wake/Index.tsx"
import WakeScheduleDetail from "@/pages/roles/admin/wake/Detail.tsx"
import ChapelIndex from "@/pages/roles/admin/chapel/Index"
import ChapelSchedules from "@/pages/roles/admin/chapel/Schedules"
import VehicleIndex from "@/pages/roles/admin/vehicles/Index.tsx"

export const frontdeskRoutes: RouteObject = {
  element: <RoleGuard allowedRole={["frontdesk"]} />,
  hydrateFallbackElement: <LoadingAnimation />,
  children: [
    {
      element: <FrontdeskLayout />,
      path: "frontdesk",
      errorElement: <ErrorBoundary />,
      children: [
        {
          index: true,
          element: <Navigate to="dashboard" replace />,
        },
        {
          path: "dashboard",
          Component: FrontdeskHome,
        },
        {
          path: "request",
          Component: FrontdeskRequest,
        },
        {
          path: "clients",
          children: [
            {
              index: true,
              Component: ClientIndex,
              loader: clientsLoader,
            },
            {
              path: "create",
              element: <ClientCreate />,
            },
            {
              path: ":id",
              Component: ClientView,
              loader: clientViewLoader,
            },
          ],
        },
        {
          path: "pre-registrations",
          element: <PreRegistrationReviewIndex applicantType="visitor" />,
        },
        {
          path: "pre-orders",
          element: <PreRegistrationReviewIndex applicantType="client" />,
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
          path: "chapels",
          // element: (
          //   <PermissionRoute
          //     // permission={FrontdeskPermission.CAN_MANAGE_CASES}
          //   />
          // ),
          children: [
            {
              index: true,
              Component: ChapelIndex,
            },
            {
              path: ":id/schedules",
              Component: ChapelSchedules,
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
            },
            {
              path: "new",
              Component: CaseCreate,
              loader: caseCreateLoader,
            },
            {
              path: ":id",
              element: <CaseDetailPage />,
              loader: caseDetailLoader,
            },
          ],
        },
        {
          path: "body-retrievals",
          children: [
            {
              index: true,
              Component: BodyRetrievalIndex,
              loader: bodyRetrievalLoader,
            },
          ],
        },
        {
          path: "embalmer-assignment",
          children: [
            {
              index: true,
              Component: EmbalmerAssignmentIndex,
              loader: embalmerAssignmentLoader,
            },
          ],
        },
        {
          path: "wake-schedule",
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
          path: "vehicles",
          children: [
            {
              index: true,
              Component: VehicleIndex,
            },
          ],
        },
        {
          path: "announcements",
          element: (
            <PermissionRoute
              permission={FrontdeskPermission.CAN_MANAGE_ANNOUNCEMENTS}
            />
          ),
          children: [
            {
              index: true,
              Component: FrontdeskAnnouncements,
            },
          ],
        },
        {
          path: "notifications",
          element: <FrontdeskNotification />,
        },
      ],
    },
  ],
}
