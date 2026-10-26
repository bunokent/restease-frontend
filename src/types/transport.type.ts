/* ─────────────────────────────────────────────
   Imports from existing request types
   ───────────────────────────────────────────── */

import type { Request } from "@/types/requisition.type.ts"
// ↑ adjust the path to wherever your existing types file lives

/* ─────────────────────────────────────────────
   Enums / unions
   ───────────────────────────────────────────── */

export type TransportStatus =
  | "pending"
  | "assigned"
  | "picked_up"
  | "in_transit"
  | "delivered"
  | "completed"
  | "failed"
  | "cancelled"

/* ─────────────────────────────────────────────
   Transport line items
   ───────────────────────────────────────────── */

export interface TransportDelivery {
  id: number
  transport_id: number
  request_item_id: number
  item_id: string | null
  item_detail_id: string | null
  item_name: string
  item_unit: string | null
  item_type: string | null
  item_description: string | null
  quantity: number
  quantity_received: number | null
  notes: string | null
  created_at?: string
  updated_at?: string
}

/* ─────────────────────────────────────────────
   Transport relations
   ───────────────────────────────────────────── */

export interface TransportRider {
  id: string
  name: string
  contact_number: string | null
}

export interface TransportDispatcher {
  id: string
  name: string
}

/* ─────────────────────────────────────────────
   Transport entity
   ───────────────────────────────────────────── */

export interface Transport {
  id: number
  transport_number: string
  status: TransportStatus

  scheduled_at: string | null
  picked_up_at: string | null
  delivered_at: string | null
  completed_at: string | null

  recipient_name: string
  recipient_phone: string | null
  delivery_address: string

  notes: string | null
  rider_notes: string | null
  failure_reason: string | null
  proof_of_delivery_path: string | null
  proof_of_delivery_url?: string | null
  received_by_name: string | null
  acknowledgement_receipt_path?: string | null
  acknowledgement_receipt_url?: string | null

  created_at: string
  updated_at: string

  // Relations (present when eager-loaded)
  rider?: TransportRider
  dispatcher?: TransportDispatcher
  request?: DispatchableRequest
  items?: TransportDelivery[]
}

/* ─────────────────────────────────────────────
   Request with dispatch fields
   ───────────────────────────────────────────── */
export interface DispatchItemOverride {
  request_item_id: number
  quantity: number
}

export interface StockCheckLine {
  request_item_id: number
  item_name: string
  item_unit: string | null
  quantity: number
  quantity_received: number
  requested: number
  in_stock: number
  dispatchable_qty: number
  can_dispatch: boolean
  fully_covered: boolean
  is_completed: boolean
}

export interface DispatchableEmployee {
  id: string
  user_id: string
  code: number
  f_name: string
  l_name: string
  m_name: string | null
  sex: string
  dob: string
  civil_status: string
  contact_number: string | null
  status: string
  employment_status: string
  address: string
}

/**
 * A request as returned by /transports/dispatch-board.
 * Extends the base Request with dispatch-specific fields.
 */
export interface DispatchableRequest extends Request {
  employee_id: string
  emp_role: string

  // Dispatch-specific
  dispatchable: boolean
  dispatch_reason: string | null
  stock_check: StockCheckLine[]

  // Relations
  employee?: DispatchableEmployee
  total_request_items?: number
}

/* ─────────────────────────────────────────────
   Rider option — shape from /transports/riders
   ───────────────────────────────────────────── */

export interface RiderOption {
  id: string
  name: string
  contact_number: string | null
  status: string
  active_trips_count: number
}

/* ─────────────────────────────────────────────
   Request payloads
   ───────────────────────────────────────────── */

export interface DispatchRequestPayload {
  rider_id: string
  scheduled_at: string // "YYYY-MM-DD HH:mm:ss"
  notes?: string | null
  items?: DispatchItemOverride[]
}

export interface HandOverPayload {
  received_by_name: string
  rider_notes?: string | null
  proof_of_delivery?: File | Blob | null
  receiver_photo?: File | Blob | null
}

export interface FailDeliveryPayload {
  failure_reason: string
}

/* ─────────────────────────────────────────────
   Filters
   ───────────────────────────────────────────── */

export interface TransportFilters {
  status?: TransportStatus
  rider_id?: string
  from_date?: string
  to_date?: string
  search?: string
  limit?: number
  page?: number
  sort_by?: "created_at" | "scheduled_at" | "delivered_at" | "completed_at"
  sort_order?: "asc" | "desc"
}

/* ─────────────────────────────────────────────
   Response wrappers (matching ApiController shape)
   ───────────────────────────────────────────── */

export interface TransportResponse {
  data: Transport
  message: string
}

// export interface TransportListResponse { commented for testing
//   data: Transport[]
//   message: string
// }

export interface TransportListResponse {
  data: {
    transports: Transport[]
    meta: TransportListMeta
  }
  message: string
}

export interface DispatchBoardResponse {
  data: DispatchableRequest[]
  message: string
}

export interface RiderListResponse {
  data: RiderOption[]
  message: string
}
/* ─────────────────────────────────────────────
   transport view types
   ───────────────────────────────────────────── */
export interface TransportListMeta {
  current_page: number
  last_page: number
  per_page: number
  total: number
  from: number | null
  to: number | null
}
