import RoleGuard from "@/routes/RoleGuard.tsx"
import PermissionRoute from "@/routes/PermissionRoute.tsx"
import { AdminPermission } from "@/constants/Permissions.ts"
import { LoadingAnimation } from "@/components/LoadingAnimation.tsx"
import Home from "@/pages/roles/admin/Home.tsx"
import AdminNotificationsIndex from "@/pages/roles/admin/notifications/Index.tsx"
import CompanyAssignment from "@/pages/roles/admin/company/Index.tsx"
import { companyAssignmentLoader } from "@/pages/roles/admin/company/Index.tsx"
import {
  Navigate,
  type LoaderFunctionArgs,
  type RouteObject,
} from "react-router-dom"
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
import PurchasePaymentsIndex, {
  purchasePaymentsLoader,
} from "@/pages/roles/pc/purchase_payments/Index"
import PaymentBatchDetailsPage, {
  paymentBatchDetailsLoader,
} from "@/pages/roles/pc/purchase_payments/Details"
import DeliveryIndex, {
  deliveryIndexLoader,
} from "@/pages/roles/pc/deliveries/Index"
import DeliveryDetails, {
  deliveryDetailsLoader,
} from "@/pages/roles/pc/deliveries/Details"
import ClientIndex from "@/pages/roles/admin/plan/client/Index"
// Admin reuses the PC/HR pages directly (no redundant re-export files).
import ItemsInventoryIndex, {
  inventoryItemsLoader,
} from "@/pages/roles/pc/inventory/items/Index"
import ItemsInventoryDetails, {
  inventoryItemLoader,
} from "@/pages/roles/pc/inventory/items/Details"

import CasketsInventoryIndex, {
  casketsInventoryLoader,
} from "@/pages/roles/pc/inventory/caskets/Index"
import CasketsInventoryDetails, {
  inventoryCasketLoader,
} from "@/pages/roles/pc/inventory/caskets/Details"

import { clientsLoader } from "@/pages/roles/admin/plan/client/Index"
import ClientView, { clientViewLoader } from "@/pages/roles/admin/plan/client/View"
import ClientCreate from "@/pages/roles/admin/plan/client/Create"
import PreRegistrationReviewIndex from "@/pages/roles/admin/plan/pre_registration/Index"
import InclusionsIndex from "@/pages/roles/admin/plan/inclusion/Index"
import ServicePackageIndex from "@/pages/roles/admin/plan/service_package/index"
import ServicePackageShow from "@/pages/roles/admin/plan/service_package/show"
import ServicePackageEdit from "@/pages/roles/admin/plan/service_package/edit"
import AnnouncementsIndex from "@/pages/roles/admin/announcement/Index"
import AdminSystemSettingsIndex from "@/pages/roles/admin/settings/Index"

// ✅ EMPLOYEE & ROLES IMPORTS
import EmpIndex, {
  empIndexLoader,
} from "@/pages/roles/hr/employees/Index.tsx"
import EmpDetails, {
  empDetailsLoader,
} from "@/pages/roles/hr/employees/Details.tsx"
import RolesIndex, {
  employeesRolesLoader,
} from "@/pages/roles/hr/roles/Index.tsx"
import PayRatesIndex, {
  payRatesLoader,
} from "@/pages/roles/admin/pay_rates/Index.tsx"
// Admin shares the HR task-based payroll pages (role-aware links keep the
// navigation under /admin).
import PayrollPeriods, {
  payrollPeriodsLoader,
} from "@/pages/roles/hr/payroll_periods/Index.tsx"
import PayrollPeriodDetails, {
  payrollPeriodDetailsLoader,
} from "@/pages/roles/hr/payroll_periods/Details.tsx"
import PayslipDetails, {
  payslipDetailsLoader,
} from "@/pages/roles/hr/payslip_history/Details.tsx"
import PayslipHistory, {
  payslipHistoryLoader,
} from "@/pages/roles/hr/payslip_history/Index.tsx"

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
import CaseDetailPage from "@/pages/roles/admin/case/Details.tsx"
import { caseDetailLoader } from "@/components/case/FuneralCaseDetails.tsx"
import CaseCreate, {
  caseCreateLoader,
} from "@/pages/roles/admin/case/Create.tsx"
import WakeScheduleIndex from "@/pages/roles/admin/wake/Index.tsx"
import WakeScheduleDetail from "@/pages/roles/admin/wake/Detail.tsx"
import ChapelIndex from "@/pages/roles/admin/chapel/Index.tsx"
import VehicleIndex from "@/pages/roles/admin/vehicles/Index.tsx"
import ChapelSchedules from "@/pages/roles/admin/chapel/Schedules.tsx"
import DamageLossReport from "@/pages/roles/admin/wake/DamageLoss.tsx"
import DispatchRequestsIndex from "@/pages/roles/pc/dispatch-requests/Index.tsx"
import BodyRetrievalIndex, {
  bodyRetrievalLoader,
} from "@/pages/roles/admin/body_retrieval/Index.tsx"
import EmbalmerAssignmentIndex, {
  embalmerAssignmentLoader,
} from "@/pages/roles/admin/embalmer_assignment/Index.tsx"
import { PODetailLoader } from "@/pages/roles/pc/purchase_orders/Details"
import CashRequestsIndex from "@/pages/roles/admin/requisition/cash_requests/Index.tsx"
import AdminCashReturnsIndex from "@/pages/roles/admin/requisition/cash_returns/Index.tsx"
import ReturnSlipIndex, {
  returnSlipIndexLoader,
} from "@/pages/roles/pc/returns/Index"
import ReturnSlipDetails, {
  returnSlipDetailsLoader,
} from "@/pages/roles/pc/returns/Details"
import CashRequestProcess, {
  cashRequestProcessLoader,
} from "@/pages/roles/admin/requisition/cash_requests/Process.tsx"
import JobRequestsIndex from "@/pages/roles/admin/requisition/job_requests/Index.tsx"
import JobRequestDetails, {
  jobRequestLoader,
} from "@/pages/roles/admin/requisition/job_requests/Details.tsx"
import AdminJobRequestCreate from "@/pages/roles/admin/requisition/job_requests/Create.tsx"
import CremationRecordsIndex from "@/pages/roles/admin/cremation/Index.tsx"
import CremationRecordDetails, {
  cremationRecordLoader,
} from "@/pages/roles/admin/cremation/Details.tsx"
import {
  CasketDetails,
  casketDetailsLoader,
} from "@/components/manufacturing/caskets/CasketDetails"

const manufacturingIndexLoader = async () => {
  const results = await Promise.allSettled([
    fetchCaskets({ all: true }),
    fetchJobOrders({ all: true }),
    fetchWorkersByRole("carpenter"),
    fetchWorkersByRole("painter"),
    fetchWorkersByRole("designer"),
  ])

  const getValue = <T,>(result: PromiseSettledResult<T>, fallback: T): T => {
    if (result.status === "fulfilled") return result.value
    console.error("Loader failed:", result.reason)
    return fallback
  }

  return {
    caskets: getValue(results[0], []),
    jobOrders: getValue(results[1], []),
    carpenters: getValue(results[2], []),
    painters: getValue(results[3], []),
    designers: getValue(results[4], []),
  }
}

const manufacturingDetailsLoader = async ({ params }: LoaderFunctionArgs) => {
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
          path: "notifications",
          Component: AdminNotificationsIndex,
        },
        {
          path: "employees",
          element: (
            <PermissionRoute
              permission={AdminPermission.CAN_MANAGE_EMPLOYEES}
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
            <PermissionRoute permission={AdminPermission.CAN_MANAGE_ROLES} />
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
          path: "pay-rates",
          element: (
            <PermissionRoute
              permission={AdminPermission.CAN_MANAGE_PAY_RATES}
            />
          ),
          children: [
            {
              index: true,
              Component: PayRatesIndex,
              loader: payRatesLoader,
            },
          ],
        },
        {
          path: "payroll",
          element: (
            <PermissionRoute permission={AdminPermission.CAN_MANAGE_PAYROLL} />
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
          path: "suppliers",
          element: (
            <PermissionRoute
              permission={AdminPermission.CAN_MANAGE_SUPPLIERS}
            />
          ),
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
          element: (
            <PermissionRoute
              permission={AdminPermission.CAN_REVIEW_PURCHASE_ORDERS}
            />
          ),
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
          path: "purchase-payments",
          element: (
            <PermissionRoute
              permission={AdminPermission.CAN_MANAGE_PURCHASE_PAYMENTS}
            />
          ),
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
          // Administrators review deliveries read-only.
          path: "deliveries",
          element: (
            <PermissionRoute
              permission={AdminPermission.CAN_VIEW_DELIVERIES}
            />
          ),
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
          path: "inventory",
          element: (
            <PermissionRoute
              permission={AdminPermission.CAN_MANAGE_INVENTORY}
            />
          ),
          children: [
            {
              index: true,
              element: <Navigate to={"items"} replace={true} />,
            },
            {
              path: "items",
              element: (
                <PermissionRoute
                  permission={AdminPermission.CAN_MANAGE_ITEM_INVENTORY}
                />
              ),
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
            {
              path: "caskets",
              element: (
                <PermissionRoute
                  permission={AdminPermission.CAN_MANAGE_CASKET_INVENTORY}
                />
              ),
              children: [
                {
                  index: true,
                  Component: CasketsInventoryIndex,
                  loader: casketsInventoryLoader,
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
          path: "clients",
          element: (
            <PermissionRoute permission={AdminPermission.CAN_MANAGE_CLIENTS} />
          ),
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
          element: (
            <PermissionRoute permission={AdminPermission.CAN_MANAGE_CLIENTS} />
          ),
          children: [
            {
              index: true,
              element: <PreRegistrationReviewIndex applicantType="visitor" />,
            },
          ],
        },
        {
          path: "pre-orders",
          element: (
            <PermissionRoute permission={AdminPermission.CAN_MANAGE_CLIENTS} />
          ),
          children: [
            {
              index: true,
              element: <PreRegistrationReviewIndex applicantType="client" />,
            },
          ],
        },
        {
          path: "announcements",
          element: (
            <PermissionRoute
              permission={AdminPermission.CAN_MANAGE_ANNOUNCEMENTS}
            />
          ),
          children: [
            {
              index: true,
              Component: AnnouncementsIndex,
            },
          ],
        },
        {
          path: "system-settings",
          element: (
            <PermissionRoute
              permission={AdminPermission.CAN_MANAGE_CASES}
            />
          ),
          children: [
            {
              index: true,
              Component: AdminSystemSettingsIndex,
            },
          ],
        },
        {
          path: "service-packages",
          element: (
            <PermissionRoute
              permission={AdminPermission.CAN_MANAGE_SERVICE_PACKAGES}
            />
          ),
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
          element: (
            <PermissionRoute
              permission={AdminPermission.CAN_MANAGE_INCLUSIONS}
            />
          ),
          children: [
            {
              index: true,
              Component: InclusionsIndex,
            },
          ],
        },
        {
          path: "caskets",
          element: (
            <PermissionRoute
              permission={AdminPermission.CAN_MANAGE_MANUFACTURING}
            />
          ),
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
            {
              path: "view/:id",
              element: <CasketDetails />,
              loader: casketDetailsLoader,
            },
            {
              path: "job-orders/:id",
              Component: ManufacturingDetails,
              loader: manufacturingDetailsLoader,
            },
          ],
        },
        {
          path: "cases",
          element: (
            <PermissionRoute permission={AdminPermission.CAN_MANAGE_CASES} />
          ),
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
          path: "chapels",
          element: (
            <PermissionRoute permission={AdminPermission.CAN_MANAGE_CASES} />
          ),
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
          path: "wake-schedule",
          element: (
            <PermissionRoute permission={AdminPermission.CAN_MANAGE_CASES} />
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
          path: "vehicles",
          element: (
            <PermissionRoute permission={AdminPermission.CAN_MANAGE_CASES} />
          ),
          children: [
            {
              index: true,
              Component: VehicleIndex,
            },
          ],
        },
        {
          path: "damage-loss",
          element: (
            <PermissionRoute permission={AdminPermission.CAN_MANAGE_CASES} />
          ),
          children: [
            {
              index: true,
              Component: DamageLossReport,
            },
          ],
        },
        {
          path: "dispatch-requests",
          Component: DispatchRequestsIndex,
        },
        {
          path: "body-retrievals",
          element: (
            <PermissionRoute permission={AdminPermission.CAN_MANAGE_CASES} />
          ),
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
          element: (
            <PermissionRoute permission={AdminPermission.CAN_MANAGE_ASSIGNMENT} />
          ),
          children: [
            {
              index: true,
              Component: EmbalmerAssignmentIndex,
              loader: embalmerAssignmentLoader,
            },
          ],
        },
        {
          path: "company",
          element: (
            <PermissionRoute permission={AdminPermission.CAN_MANAGE_CASES} />
          ),
          children: [
            {
              index: true,
              Component: CompanyAssignment,
              loader: companyAssignmentLoader,
            },
          ],
        },
        {
          path: "cash-requests",
          Component: CashRequestsIndex,
        },
        {
          path: "cash-requests/:kind/:id",
          Component: CashRequestProcess,
          loader: cashRequestProcessLoader,
        },
        {
          path: "cash-returns",
          element: (
            <PermissionRoute
              permission={AdminPermission.CAN_MANAGE_CASH_RETURNS}
            />
          ),
          children: [{ index: true, Component: AdminCashReturnsIndex }],
        },
        {
          // Administrators review returns read-only.
          path: "returns",
          element: (
            <PermissionRoute permission={AdminPermission.CAN_VIEW_RETURNS} />
          ),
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
          path: "job-requests",
          Component: JobRequestsIndex,
        },
        {
          // Admins create requests with the same form employees use.
          path: "job-requests/new",
          Component: AdminJobRequestCreate,
        },
        {
          path: "job-requests/:id",
          Component: JobRequestDetails,
          loader: jobRequestLoader,
        },
        {
          // Cremation records are job requests with the "Cremation" job type,
          // processed through the standard job request workflow.
          path: "cremation-records",
          element: (
            <PermissionRoute permission={AdminPermission.CAN_MANAGE_CASES} />
          ),
          children: [
            {
              index: true,
              Component: CremationRecordsIndex,
            },
            {
              path: ":id",
              Component: CremationRecordDetails,
              loader: cremationRecordLoader,
            },
          ],
        },
      ],
    },
  ],
}
