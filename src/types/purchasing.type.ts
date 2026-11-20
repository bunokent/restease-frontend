/**
 *  =============== REQUESTS =======================
 */
import type { Employee } from "@/types/hris.type.ts"
import type { Casket, ItemInventoryLog, ItemInventoryLogPagination } from "@/types/inventory.type.ts"
import type { JobOrderSummary } from "@/types/manufacturing.type.ts"
import type { CashDisbursementRequest } from "@/types/requisition.type.ts"
import type { Pagination } from "./shared.types"

export interface SupplierRequest {
  name: string
  email: string
  contact_person: string
  contact_number: string
  address: string
  since: number | undefined
  status?: string
}

export interface CreateSupplierItemRequest {
  items: {
    item_detail_id: ItemDetail["id"]
    price: number | undefined
  }[]
}

export interface UpdateSupplierItemRequest {
  supplier_item_id: SupplierItem["id"]
  price: number | undefined
}

export interface CreatePurchaseOrderRequest {
  purchase_orders: {
    sub_total: number
    supplier_id: Supplier["id"]
    total: number
    payment_method: PaymentMethod
    payment_terms: PaymentTerms
    needed_at: string | null
    shipping_charge: number
    tax_percentage: number
    tax_amount: number
    purchase_items: {
      request_item_ids: RequestItem["id"][]
      item_detail_id: ItemDetail["id"]
      quantity: number
      unit_price: number
      total: number
    }[]
  }[]
  rejected_items: {
    request_item_id: RequestItem["id"]
    reason: string
  }[]
}

export interface ConvertoToPORequest {
  purchase_orders: {
    id: PurchaseOrder["id"] | null
    sub_total: number
    supplier_id: Supplier["id"]
    status: "draft" | "pending"
    total: number
    payment_method: PaymentMethod
    payment_terms: PaymentTerms
    needed_at: string | null
    shipping_charge: number
    tax_percentage: number
    tax_amount: number
    purchase_items: {
      request_item_id: RequestItem["id"]
      item_detail_id: ItemDetail["id"]
      quantity: number
      unit_price: number
      total: number
    }[]
  }[]
  rejected_items: {
    request_item_id: RequestItem["id"]
    reason: string
  }[]
}

export interface CreatePORequest {
  purchase_orders: {
    id: PurchaseOrder["id"] | null
    supplier_id: Supplier["id"]
    status?: "draft" | "pending"
    payment_method: PaymentMethod
    payment_terms: PaymentTerms
    needed_at?: string | null
    shipping_charge?: number
    tax_percentage: number
    remarks?: string
    purchase_items: {
      item_detail_id: ItemDetail["id"]
      quantity: number
      unit_price: number
      total: number
    }[]
  }[]
}

export interface UpdatePurchaseOrderRequest {
  supplier_id: Supplier["id"]
  sub_total: number
  total: number
  tax_percentage: number
  tax_amount: number
  payment_method: PaymentMethod
  payment_terms: PaymentTerms
  needed_at?: string | null
  shipping_charge?: number | null

  purchase_items: {
    id: PurchaseItem["id"]
    item_detail_id: ItemDetail["id"]
    quantity: number
    unit_price: number
    total: number
    rejected?: boolean
    rejected_reason?: string | null
    request_items?: {
      id: RequestItem["id"]
      quantity: number
    }[]
  }[]
}

export type DeliverySource = "supplier" | "in_house"

/** Warranty period unit recorded per delivered line. */
export type WarrantyUnit = "days" | "weeks" | "months" | "years"

export interface CreateDeliveryRequest {
  purchase_order_id: string
  type?: "inbound" | "return"
  delivery_source?: DeliverySource
  employee_id?: string | null
  delivery_person?: string | null
  delivered_at: string
  delivery_number?: string | null
  delivery_items: {
    purchase_item_id: PurchaseItem["id"]
    quantity: number
    warranty: number
    warranty_unit: WarrantyUnit
  }[]
}

export interface CreateReturnDeliveryRequest {
  return_origin_id: string
  delivery_source?: DeliverySource
  employee_id?: string | null
  delivery_person?: string | null
  delivered_at: string
  delivery_number?: string | null
  delivery_items: {
    return_item_id: ReturnItem["id"]
    quantity: number
    warranty: number
    warranty_unit: WarrantyUnit
  }[]
}

export interface UpdateDeliveryRequest {
  delivery_source?: DeliverySource
  employee_id?: string | null
  delivery_person?: string | null
  delivered_at: string | null
  delivery_number?: string | null
  delivery_items: {
    purchase_item_id: PurchaseItem["id"]
    quantity: number
  }[]
}

export interface UpdateReturnDeliveryRequest {
  delivery_source?: DeliverySource
  employee_id?: string | null
  delivery_person?: string | null
  delivered_at: string | null
  delivery_number?: string | null
  delivery_items: {
    return_item_id: ReturnItem["id"]
    quantity: number
    warranty: number
    warranty_unit: WarrantyUnit
  }[]
}

export interface CreateReturnSlipRequest {
  delivery_id: string
  returned_at: string
  note?: string | null
  return_items: {
    delivery_item_id: string
    quantity: number
    reason: string
    resolution: string
  }[]
}

export interface UpdateReturnSlipRequest {
  returned_at: string
  note?: string | null
  return_items: {
    delivery_item_id: string
    quantity: number
    reason: string
    resolution: string
  }[]
}

export interface CreateRefundRequest {
  receipt_number: string
  /** Uploaded refund receipt — required when recording a refund. */
  receipt_file?: File | null
  /** Optional refund date (YYYY-MM-DD), within the yesterday-to-today window. */
  refunded_at?: string | null
  refund_items: {
    return_item_id: ReturnItem["id"]
    refunded_amount: number
  }[]
}

export interface UpdateRefundRequest {
  receipt_number: string
  /** Optional on edit — the existing receipt is kept when omitted. */
  receipt_file?: File | null
  /** Optional refund date (YYYY-MM-DD), within the yesterday-to-today window. */
  refunded_at?: string | null
  refund_items: {
    return_item_id: ReturnItem["id"]
    refunded_amount: number
  }[]
}

export interface CreatePaymentBatchRequest {
  supplier_id: Supplier["id"]
  start_date: string
  end_date: string
  /** Interest start date for the batch (YYYY-MM-DD). Optional. */
  interest_start_date?: string | null
  /** Per-month late-interest percentage charged on the outstanding balance. Optional. */
  late_rate_percent?: number | null
}

export interface UpdatePaymentBatchRequest {
  start_date: string
  end_date: string
}

/**
 *  =============== BASE TYPE =======================
 */
export interface Supplier {
  id: string
  name: string
  email: string
  contact_person: string
  contact_number: string
  address: string
  status: string
  since: number

  // relationships
  supplier_items?: SupplierItem[]
  item_details?: ItemDetail[]

  // pivot
  pivot?: SupplierItem

  // relationship count
  total_items?: number
  total_purchase_orders?: number
}

export interface Item {
  id: string
  name: string
  type: "standard" | "casket"
  unit: string
  is_wake_item: boolean
  created_at: string

  item_details?: ItemDetail[]
}

export interface ItemDetail {
  id: string
  item_id: string
  casket_id?: number | null
  item_number: string | null
  description: string
  image?: string | null
  image_url?: string | null
  stock: number
  rop: number

  item?: Item
  casket?: Casket
  suppliers?: Supplier[]
  pivot?: SupplierItem
  supplier_item?: SupplierItem | null
  item_inventory_logs?: ItemInventoryLogPagination | ItemInventoryLog[]
}

export interface SupplierItem {
  id: string
  supplier_id: Supplier["id"]
  item_detail_id: ItemDetail["id"]
  price: string
}

export interface SuplierItemPagination extends Pagination {
  data: ItemDetail[]
  supplier: Supplier
}

export interface Request {
  id: string
  employee_id: string
  request_number: string
  emp_role: string
  status: string
  created_at: string

  // relationships
  employee?: Employee
  request_items?: RequestItem[]

  // relationship count
  request_items_count?: number
  earliest_needed_at?: string | null
  dispatchable?: boolean
  dispatch_reason?: string | null
  stock_check?: {
    request_item_id: number
    item_name: string
    item_unit: string | null
    requested: number
    in_stock: number
    sufficient: boolean
  }[]
}

export interface RequestItem {
  id: number
  request_id: string
  item_detail_id: ItemDetail["id"]
  casket_request_id?: number | null
  quantity: string
  status: string
  reason: string
  declined_reason: string
  needed_at: string
  created_at: string
  image_path?: string | null
  image_url?: string | null

  // relationship
  item_detail?: ItemDetail
  request?: Request

  /** Compact job-order reference, present when the item is linked. */
  job_order?: JobOrderSummary | null

  // convert to po
  consumed_quantity?: number
  remaining_quantity?: number

  /** `purchase_request_items` pivot data when loaded through a purchase item. */
  pivot?: {
    quantity?: string | number
    quantity_received?: string | number
  }
}

export interface PaymentPurchase {
  id: string
  purchase_order_id?: string | null
  payment_batch_id?: string | null
  amount_paid: string | number
  tax_amount?: string | number | null
  shipping_cost?: string | number | null
  payment_method: string
  reference_number?: string | null
  receipt_number?: string | null
  receipt_file?: string | null
  receipt_file_name?: string | null
  receipt_url?: string | null
  bank_name?: string | null
  check_number?: string | null
  check_date?: string | null
  notes?: string | null
  paid_at?: string | null
  recorded_by?: Employee | null
  created_at: string
  /** Itemised lines — pay-on-purchase payments only. */
  lines?: PurchasePaymentLine[]
}

/** One itemised line of a pay-on-purchase payment. */
export interface PurchasePaymentLine {
  id: string
  payment_purchase_id: string
  purchase_item_id: number
  quantity: string | number
  unit_cost: string | number
  total: string | number
  purchase_item?: PurchaseItem
}

/** Form data for the record-payment dialog of a pay-on-purchase order. */
export interface PurchasePaymentFormItem {
  id: number
  name: string | null
  description: string | null
  unit: string | null
  quantity: number
  unit_price: number
  delivered_quantity: number
  paid_quantity: number
  /** Delivered minus already paid — the most that can still be recorded. */
  remaining_quantity: number
}

export interface PurchasePaymentForm {
  purchase_order: {
    id: string
    po_number: string
    payment_method: string
    payment_terms: string | null
    total: number
    /** The order's flat tax and shipping, shown for reference. */
    tax_amount: number
    /** The order's tax rate — applied to the paid subtotal, not the PO total. */
    tax_percentage: number
    shipping_charge: number
    remaining_balance: number
    /** Spendable balance of the order's disbursed cash disbursements. */
    available_balance: number
    /** Latest inbound delivery date — the payment date may not precede it. */
    delivery_date?: string | null
    supplier: { id: string; name: string } | null
  }
  items: PurchasePaymentFormItem[]
}

export interface RecordPurchaseOrderPaymentRequest {
  receipt_number: string
  receipt_file: File
  reference_number?: string | null
  notes?: string | null
  paid_at: string
  lines: {
    purchase_item_id: number
    quantity: number
    unit_cost: number
  }[]
}

export interface RecordPurchasePaymentRequest {
  amount_paid: number
  payment_method: "cash" | "cheque" | "check"
  reference_number?: string | null
  /** Receipt number backing the payment — required. */
  receipt_number: string
  /** Uploaded receipt file — required. */
  receipt_file: File
  bank_name?: string | null
  check_number?: string | null
  check_date?: string | null
  notes?: string | null
  paid_at: string
}

/** A net_15 invoice raised against a single delivery. */
export interface Invoice {
  id: string
  invoice_number: string
  delivery_id: Delivery["id"]
  purchase_order_id: PurchaseOrder["id"]
  recorded_by?: Employee | null
  invoice_file?: string | null
  invoice_file_url?: string | null
  invoice_file_name?: string | null
  sub_total: string | number
  tax_amount: string | number
  shipping_cost: string | number
  total: string | number
  remaining_balance: string | number
  /** The batch this invoice is grouped into, once it falls in a window. */
  payment_batch_id?: string | null
  /** pending -> ongoing -> paid */
  payment_status: "pending" | "ongoing" | "paid" | string
  paid_at?: string | null
  /** When the invoice was issued — mirrors its delivery's delivered_at. */
  issued_at: string

  delivery?: Delivery
  purchase_order?: PurchaseOrder
  payment_batch?: PaymentBatch | null
  updates?: InvoiceUpdate[]
  payments?: InvoicePayment[]
}

/** One read-only delivery line on the record-invoice form. */
export interface InvoiceFormItem {
  id: string
  purchase_item_id: number
  name: string | null
  description: string | null
  unit: string | null
  quantity: number
  unit_price: number
  total: number
}

/** Data for the record-invoice dialog of a net_15 delivery. */
export interface InvoiceForm {
  delivery: {
    id: string
    delivery_number: string | null
    delivered_at: string
    purchase_order: {
      id: string
      po_number: string
      tax_percentage: number
      payment_terms: string | null
    } | null
    supplier: { id: string; name: string } | null
  }
  items: InvoiceFormItem[]
  sub_total: number
}

export interface RecordInvoiceRequest {
  /** Supplier-issued invoice number — unique per supplier. */
  invoice_number: string
  /** Tax is computed server-side from the delivery subtotal and the PO rate. */
  shipping_cost: number
  /** The uploaded invoice copy — required. */
  invoice_file: File
}

/** What happened in an invoice's update trail. */
export type InvoiceUpdateAction = "recorded" | "updated"

/** A single field change recorded in the update trail. */
export interface InvoiceUpdateChange {
  field: string
  label: string
  from: string | null
  to: string | null
}

/** One entry of an invoice's update trail. */
export interface InvoiceUpdate {
  id: number
  action: InvoiceUpdateAction
  status: string | null
  changes: InvoiceUpdateChange[]
  note: string | null
  created_at: string
  edited_by?: Employee | null
}

/** A payment recorded against a net_15 invoice. */
export interface InvoicePayment {
  id: number
  invoice_id: string
  recorded_by?: Employee | null
  amount_paid: number
  reference_number?: string | null
  receipt_file?: string | null
  receipt_url?: string | null
  receipt_file_name?: string | null
  notes?: string | null
  paid_at: string
  created_at: string
}

/** Request for recording a payment against an invoice. */
export interface RecordInvoicePaymentRequest {
  amount_paid: number
  /** Receipt number or reference — required. */
  reference_number: string
  /** Uploaded receipt file — required. */
  receipt_file: File
  notes?: string | null
  paid_at: string
}

export interface PaymentBatch {
  id: string
  supplier_id: Supplier["id"]
  code: string
  start_date: string
  end_date: string
  total: string | number
  remaining_balance: string | number
  status: PaymentBatchStatus | string
  paid_at?: string | null
  created_at: string

  /** Interest terms for the whole batch. */
  interest_start_date?: string | null
  /** Per-month late-interest percentage charged on the outstanding balance. */
  late_rate_percent?: string | number | null
  late_interest_date?: string | null
  late_interest_amount?: string | number
  late_interest_applied_at?: string | null

  supplier?: Supplier
  /** The net_15 invoices grouped into this batch. */
  invoices?: Invoice[]
  payment_purchases?: PaymentPurchase[]
  invoices_count?: number
}



export interface PurchaseOrder {
  id: string
  supplier_id: Supplier["id"]
  approved_by?: Employee | null
  prepared_by: Employee
  declined_by?: Employee | null

  po_number: string
  sub_total: string
  total: string
  tax_percentage: number
  tax_amount: string
  shipping_charge: string
  payment_method: PaymentMethod | string
  payment_terms: PaymentTerms | string
  remaining_balance: string | number
  /** Spendable cash from the order's disbursed disbursements (payments queue). */
  available_balance?: string | number
  status: "draft" | "pending" | "approved" | "declined" | "completed" | "paid" | string
  remarks?: string
  declined_reason?: string
  /** Why the custodian cancelled the order (only when status is "cancelled"). */
  cancel_reason?: string
  needed_at: string | null
  approved_at: string | null
  completed_at: string | null
  po_date: string
  created_at: string

  supplier?: Supplier
  purchase_items?: PurchaseItem[]
  deliveries?: Delivery[]
  payment_purchases?: PaymentPurchase[]
  /** Net 15 invoices raised against this order's deliveries. */
  invoices?: Invoice[]
  updates?: PurchaseOrderUpdate[]
  /** Cash disbursement requests raised to pay for this order (paginated). */
  cash_disbursements?: CashDisbursementPagination
  /**
   * Total requested across the order's non-rejected disbursement requests.
   * When it reaches the order total the fallback request is hidden.
   */
  disbursed_total?: number | string

  purchase_items_count?: number
}

/** Paginated cash disbursement requests linked to a purchase order. */
export interface CashDisbursementPagination extends Pagination {
  data: CashDisbursementRequest[]
}

/** The manual fallback disbursement raised on an approved purchase order. */
export interface CreatePurchaseOrderDisbursementRequest {
  purpose: string
  requested_amount: number
  required_disbursement_date: string
  remarks?: string | null
}

/** What happened in a purchase order's update trail. */
export type PurchaseOrderUpdateAction = "updated"

/** A single field change recorded in the update trail. */
export interface PurchaseOrderUpdateChange {
  field: string
  label: string
  from: string | null
  to: string | null
}

/** One entry of a purchase order's update trail. */
export interface PurchaseOrderUpdate {
  id: number
  action: PurchaseOrderUpdateAction
  status: string | null
  changes: PurchaseOrderUpdateChange[]
  note: string | null
  created_at: string
  edited_by?: Employee | null
}

export interface PurchaseItem {
  id: number
  item_detail_id: ItemDetail["id"]
  quantity: string
  unit_price: string
  total: string
  status: string
  declined_reason?: string
  created_at: string

  item_detail?: ItemDetail
  request_items?: RequestItem[]
  delivery_items?: DeliveryItem[]
  remaining_quantity?: number
  /** Cumulative quantity received through inbound deliveries. */
  number_of_deliveries?: string | number
  /** How the line was closed: null (open), "complete" or "cancelled_remaining". */
  fulfillment_status?: string | null
}

export interface Delivery {
  id: string
  received_by: Employee["id"]
  purchase_order_id: PurchaseOrder["id"]
  return_origin_id?: ReturnSlip["id"] | null
  delivery_person: string | null
  delivery_number: string | null
  delivered_at: string
  type?: "inbound" | "return"
  delivery_source?: DeliverySource | string
  employee_id?: string | null

  employee?: Employee
  rider?: Employee | null
  purchase_order?: PurchaseOrder | null
  origin_return_slip?: ReturnSlip
  delivery_items?: DeliveryItem[]
  return_slips?: ReturnSlip[]
  /** The invoice raised for this delivery (net_15 orders). */
  invoice?: Invoice | null
}

export interface DeliveryItem {
  id: string
  delivery_id: Delivery["id"]
  purchase_item_id: PurchaseItem["id"]
  quantity: number
  quantity_returned: number
  /** Warranty period granted for this delivered line (with `warranty_unit`). */
  warranty?: number | null
  warranty_unit?: WarrantyUnit | null
  /** Computed server-side on the return-slip create index. */
  warranty_expires_at?: string | null

  purchase_item?: PurchaseItem
  delivery?: Delivery
  return_items?: ReturnItem[]
  replacement_returns?: ReturnItem[]

  // for my create return slip index
  remaining_quantity?: number
}

export interface ReturnItem {
  id: string
  delivery_item_id: DeliveryItem["id"]
  quantity: number
  resolution?: string
  receipt_number?: string
  receipt_file?: string | null
  receipt_url?: string | null
  receipt_file_name?: string | null
  refunded_amount?: number
  refunded_at?: string
  reason?: string
  returned_at: string
  resolution_status?: "processing" | "resolved" // processing|resolved
  return_slip_id?: string
  delivery_item?: DeliveryItem
  delivery_items?: DeliveryItem[]

  // for my return slip
  max_quantity?: number
}

export interface ReturnSlip {
  id: string
  delivery_id: Delivery["id"]
  prepared_by_id: Employee["id"]
  return_number: string
  note?: string | null
  returned_at: string
  delivery?: Delivery
  resulting_delivery?: Delivery
  return_items?: ReturnItem[]
  prepared_by: Employee

  return_items_count?: number
}

export interface ReturnSlipPagination extends Pagination {
  data: ReturnSlip[]
  stats?: {
    total: number
    this_month: number
    total_refunded_items: number
    total_replaced_items: number
  }
}

// paginations
export interface PurchaseRequest extends Request {
  earliest_needed_at: string
}

export interface PurchaseRequestPagination extends Pagination {
  data: PurchaseRequest[]
  stats?: {
    total: number
    pending: number
    approved: number
    completed: number
    this_month: number
  }
}

export interface PurchaseOrderPagination extends Pagination {
  data: PurchaseOrder[]
  stats?: {
    total: number
    pending: number
    approved: number
    completed: number
    this_month: number
  }
}

export interface SupplierPagination extends Pagination {
  data: Supplier[]
  stats: {
    total: number
    active: number
    inactive: number
    total_items: number
  }
}

export interface DeliveryPagination extends Pagination {
  data: Delivery[]
  stats?: {
    total: number
    this_month: number
    total_inbound: number
    total_replacement: number
  }
}

export interface PurchasePaymentPagination extends Pagination {
  data: PurchaseOrder[]
  stats?: {
    total: number
    pending: number
    ongoing: number
    paid: number
    total_remaining: number
  }
}

export interface PaymentBatchPagination extends Pagination {
  data: PaymentBatch[]
  stats?: {
    total: number
    pending: number
    partially_paid: number
    paid: number
    total_remaining: number
    unbatched_invoices: number
  }
}

/** Paginated net_15 invoices (unbatched list). */
export interface InvoicePagination extends Pagination {
  data: Invoice[]
}

// convert to po

export interface GroupedItem {
  itemId: string
  itemName: string
  unit: string
  originalQuantity: number
  totalQuantity: number
  requestNumbers: string[]
  requestItemIds: number[]
  originalItemDetailIds: string[]
  originalDescriptions: string[]
}

export interface MergedPurchaseLine {
  key: string
  itemId: string
  itemName: string
  description: string
  quantity: number
  unitPrice: number
  total: number
  requestItemIds: number[]
  requestNumbers: string[]
  itemDetailId: string
}

export interface SupplierGroup {
  supplier: Supplier
  items: MergedPurchaseLine[]
  subtotal: number
}

export interface DetailWithSuppliers extends Omit<ItemDetail, "suppliers"> {
  suppliers: { supplierId: string; price: number }[]
}

export interface ItemOption {
  id: string
  name: string
  unit: string
  details: DetailWithSuppliers[]
}

export interface ItemRow extends GroupedItem {
  index: number
  itemOptions: ItemOption[]
  selectedItem: string
  details: DetailWithSuppliers[]
  selectedDetail: string
  supplierOptions: { supplierId: string; price: number }[]
  selectedSupplier: string
  hasOriginalSupplier: boolean
}

export interface RejectedItem {
  supplierId: string
  reason: string
}

export type PoStatus = "draft" | "pending"
export type PaymentMethod = "cash" | "cheque"
export type PaymentTerms = "on_purchase" | "net_15"
export type PaymentBatchStatus = "pending" | "partially_paid" | "paid"

// Lightweight supplier option returned by GET /suppliers/names
export type SupplierOption = Pick<Supplier, "id" | "name" | "status">

export function formatNumber(
  value: number | string | null | undefined
): string {
  if (value === null || value === undefined || value === "") return "—"
  const num = Number(value)
  if (Number.isNaN(num)) return "—"
  return num.toString()
}
