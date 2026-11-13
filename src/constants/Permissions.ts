export const RequisitionPermission = {
  CAN_REQUEST_ITEM: "can.request.item",
  CAN_REQUEST_JOB: "can.request.job",
  CAN_REQUEST_DISBURSEMENT: "can.request.disbursement",
  CAN_REQUEST_REIMBURSEMENT: "can.request.reimbursement",
  CAN_REQUEST_CASH_ADVANCE: "can.request.cash.advance",
} as const

/**
 * Every permission that unlocks a tab in the requisition Request Portal.
 * A role only needs one of these to open the portal; each tab is gated by
 * its own permission.
 */
export const REQUEST_PERMISSIONS = [
  RequisitionPermission.CAN_REQUEST_ITEM,
  RequisitionPermission.CAN_REQUEST_JOB,
  RequisitionPermission.CAN_REQUEST_DISBURSEMENT,
  RequisitionPermission.CAN_REQUEST_REIMBURSEMENT,
  RequisitionPermission.CAN_REQUEST_CASH_ADVANCE,
] as const

export const AdminPermission = {
  CAN_MANAGE_EMPLOYEES: "can.manage.employees",
  CAN_MANAGE_ROLES: "can.manage.roles",
  CAN_MANAGE_SUPPLIERS: "can.manage.suppliers",
  CAN_REVIEW_PURCHASE_ORDERS: "can.review.purchase.orders",
  CAN_MANAGE_INVENTORY: "can.manage.inventory",
  CAN_MANAGE_ITEM_INVENTORY: "can.manage.item.inventory",
  CAN_MANAGE_CASKET_INVENTORY: "can.manage.casket.inventory",
  CAN_MANAGE_MANUFACTURING: "can.manage.manufacturing",
  CAN_MANAGE_CLIENTS: "can.manage.clients",
  CAN_MANAGE_SERVICE_PACKAGES: "can.manage.service.packages",
  CAN_MANAGE_INCLUSIONS: "can.manage.inclusions",
  CAN_MANAGE_CASES: "can.manage.cases",
  CAN_MANAGE_PURCHASE_PAYMENTS: "can.manage.purchase.payments",
  CAN_VIEW_DELIVERIES: "can.view.deliveries",
  CAN_VIEW_RETURNS: "can.view.returns",
  CAN_MANAGE_CASH_RETURNS: "can.manage.cash.returns",
  CAN_MANAGE_ANNOUNCEMENTS: "can.manage.announcements",
  CAN_MANAGE_PAY_RATES: "can.manage.pay.rates",
  CAN_MANAGE_PAYROLL: "can.manage.payroll",
  CAN_MANAGE_ASSIGNMENT: "can.manage.assignment",
} as const

export const PropertyCustodianPermission = {
  CAN_MANAGE_SUPPLIERS: "can.manage.suppliers",
  CAN_REVIEW_REQUEST: "can.review.request",
  CAN_MANAGE_TRANSPORTS: "can.manage.transports",
  CAN_REVIEW_PURCHASE_ORDERS: "can.review.purchase.orders",
  CAN_MANAGE_ITEM_INVENTORY: "can.manage.item.inventory",
  CAN_MANAGE_CASKET_INVENTORY: "can.manage.casket.inventory",
  CAN_MANAGE_DELIVERIES: "can.manage.deliveries",
  CAN_MANAGE_RETURNS: "can.manage.returns",
  CAN_MANAGE_PURCHASE_PAYMENTS: "can.manage.purchase.payments",
  CAN_MANAGE_CASH_RETURNS: "can.manage.cash.returns",
  CAN_VIEW_WAKE_SCHEDULE: "can.view.wake.schedule",
  CAN_VIEW_ANNOUNCEMENTS: "can.view.announcements",
  CAN_REQUEST_JOB: RequisitionPermission.CAN_REQUEST_JOB,
  CAN_REQUEST_DISBURSEMENT: RequisitionPermission.CAN_REQUEST_DISBURSEMENT,
  CAN_REQUEST_REIMBURSEMENT: RequisitionPermission.CAN_REQUEST_REIMBURSEMENT,
  CAN_REQUEST_CASH_ADVANCE: RequisitionPermission.CAN_REQUEST_CASH_ADVANCE,
} as const

export const FrontdeskPermission = {
  CAN_MANAGE_CLIENTS: "can.manage.clients",
  CAN_MANAGE_CASES: "can.manage.cases",
  CAN_MANAGE_ANNOUNCEMENTS: "can.manage.announcements",
  CAN_MANAGE_ASSIGNMENT: "can.manage.assignment",
  CAN_REQUEST_ITEM: RequisitionPermission.CAN_REQUEST_ITEM,
  CAN_REQUEST_JOB: RequisitionPermission.CAN_REQUEST_JOB,
  CAN_REQUEST_DISBURSEMENT: RequisitionPermission.CAN_REQUEST_DISBURSEMENT,
  CAN_REQUEST_REIMBURSEMENT: RequisitionPermission.CAN_REQUEST_REIMBURSEMENT,
  CAN_REQUEST_CASH_ADVANCE: RequisitionPermission.CAN_REQUEST_CASH_ADVANCE,
} as const

export const HRPersonnelPermission = {
  CAN_MANAGE_EMPLOYEES: "can.manage.employees",
  CAN_MANAGE_ROLES: "can.manage.roles",
  CAN_MANAGE_PAYROLL: "can.manage.payroll",
  CAN_MANAGE_CASH_RETURNS: "can.manage.cash.returns",
  CAN_REQUEST_ITEM: RequisitionPermission.CAN_REQUEST_ITEM,
  CAN_REQUEST_JOB: RequisitionPermission.CAN_REQUEST_JOB,
  CAN_REQUEST_DISBURSEMENT: RequisitionPermission.CAN_REQUEST_DISBURSEMENT,
  CAN_REQUEST_REIMBURSEMENT: RequisitionPermission.CAN_REQUEST_REIMBURSEMENT,
  CAN_REQUEST_CASH_ADVANCE: RequisitionPermission.CAN_REQUEST_CASH_ADVANCE,
} as const

export const CarpenterPermission = {
  CAN_VIEW_JOBS: "can.view.jobs",
  CAN_REQUEST_ITEM: RequisitionPermission.CAN_REQUEST_ITEM,
  CAN_REQUEST_JOB: RequisitionPermission.CAN_REQUEST_JOB,
  CAN_REQUEST_DISBURSEMENT: RequisitionPermission.CAN_REQUEST_DISBURSEMENT,
  CAN_REQUEST_REIMBURSEMENT: RequisitionPermission.CAN_REQUEST_REIMBURSEMENT,
  CAN_REQUEST_CASH_ADVANCE: RequisitionPermission.CAN_REQUEST_CASH_ADVANCE,
  CAN_VIEW_HISTORY: "can.view.history",
  CAN_MANAGE_SETTINGS: "can.manage.settings",
} as const

export const DesignerPermission = {
  CAN_VIEW_JOBS: "can.view.jobs",
  CAN_REQUEST_ITEM: RequisitionPermission.CAN_REQUEST_ITEM,
  CAN_REQUEST_JOB: RequisitionPermission.CAN_REQUEST_JOB,
  CAN_REQUEST_DISBURSEMENT: RequisitionPermission.CAN_REQUEST_DISBURSEMENT,
  CAN_REQUEST_REIMBURSEMENT: RequisitionPermission.CAN_REQUEST_REIMBURSEMENT,
  CAN_REQUEST_CASH_ADVANCE: RequisitionPermission.CAN_REQUEST_CASH_ADVANCE,
  CAN_VIEW_HISTORY: "can.view.history",
  CAN_MANAGE_SETTINGS: "can.manage.settings",
} as const

export const EmbalmerPermission = {
  CAN_REQUEST_ITEM: RequisitionPermission.CAN_REQUEST_ITEM,
  CAN_REQUEST_JOB: RequisitionPermission.CAN_REQUEST_JOB,
  CAN_REQUEST_DISBURSEMENT: RequisitionPermission.CAN_REQUEST_DISBURSEMENT,
  CAN_REQUEST_REIMBURSEMENT: RequisitionPermission.CAN_REQUEST_REIMBURSEMENT,
  CAN_REQUEST_CASH_ADVANCE: RequisitionPermission.CAN_REQUEST_CASH_ADVANCE,
  CAN_VIEW_HISTORY: "can.view.history",
  CAN_MANAGE_SETTINGS: "can.manage.settings",
  CAN_VIEW_ASSIGNED_DECEASED: "can.view.assigned.deceased",
} as const

export const PainterPermission = {
  CAN_VIEW_JOBS: "can.view.jobs",
  CAN_REQUEST_ITEM: RequisitionPermission.CAN_REQUEST_ITEM,
  CAN_REQUEST_JOB: RequisitionPermission.CAN_REQUEST_JOB,
  CAN_REQUEST_DISBURSEMENT: RequisitionPermission.CAN_REQUEST_DISBURSEMENT,
  CAN_REQUEST_REIMBURSEMENT: RequisitionPermission.CAN_REQUEST_REIMBURSEMENT,
  CAN_REQUEST_CASH_ADVANCE: RequisitionPermission.CAN_REQUEST_CASH_ADVANCE,
  CAN_VIEW_HISTORY: "can.view.history",
  CAN_MANAGE_SETTINGS: "can.manage.settings",
} as const

export const DriverPermission = {
  CAN_VIEW_TRIPS: "can.view.trips",
  CAN_REQUEST_ITEM: RequisitionPermission.CAN_REQUEST_ITEM,
  CAN_REQUEST_JOB: RequisitionPermission.CAN_REQUEST_JOB,
  CAN_REQUEST_DISBURSEMENT: RequisitionPermission.CAN_REQUEST_DISBURSEMENT,
  CAN_REQUEST_REIMBURSEMENT: RequisitionPermission.CAN_REQUEST_REIMBURSEMENT,
  CAN_REQUEST_CASH_ADVANCE: RequisitionPermission.CAN_REQUEST_CASH_ADVANCE,
  CAN_MANAGE_SETTINGS: "can.manage.settings",
} as const

export const RiderPermission = {
  CAN_VIEW_HISTORY: "can.view.history",
  CAN_REQUEST_ITEM: RequisitionPermission.CAN_REQUEST_ITEM,
  CAN_REQUEST_JOB: RequisitionPermission.CAN_REQUEST_JOB,
  CAN_REQUEST_DISBURSEMENT: RequisitionPermission.CAN_REQUEST_DISBURSEMENT,
  CAN_REQUEST_REIMBURSEMENT: RequisitionPermission.CAN_REQUEST_REIMBURSEMENT,
  CAN_REQUEST_CASH_ADVANCE: RequisitionPermission.CAN_REQUEST_CASH_ADVANCE,
  CAN_MANAGE_SETTINGS: "can.manage.settings",
} as const

export const ClientPermission = {
  CAN_VIEW_PORTAL: "can.view.portal",
} as const
