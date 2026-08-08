/**
 *  =============== REQUESTS =======================
 */
import type { Employee } from "@/types/hris.type.ts"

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
    mode_of_payment: string
    due_date: string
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
  supplier_item?: SupplierItem

  // relationship count
  total_items?: number
}

export interface Item {
  id: string
  name: string
  type: "consumable" | "fixed"
  unit: string
  created_at: string

  details?: ItemDetail[]
}

export interface ItemDetail {
  id: number
  item_id: string
  description: string

  item?: Item
  suppliers?: Supplier[]
  supplier_item?: SupplierItem
}

export interface SupplierItem {
  id: string
  supplier_id: Supplier["id"]
  item_detail_id: ItemDetail["id"]
  price: string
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
  total_request_items?: number
}

export interface RequestItem {
  id: number
  request_id: string
  item_detail_id: number
  quantity: string
  status: string
  reason: string
  needed_at: string
  created_at: string

  // relationship
  item_detail?: ItemDetail
  request?: Request
}

export interface PurchaseOrder {
  id: string
  supplier_id: Supplier["id"]
  approved_by: Employee["id"]
  po_number: string
  sub_total: number
  total: number
  tax_percentage: number
  tax_amount: number
  mode_of_payment: string
  status: string
  remarks: string
  denial_reason: string
  due_date: string
  po_date: string
  created_at: string
}

export interface PurchaseItem {
  id: number
  purchase_order_id: PurchaseOrder["id"]
  request_item_id: RequestItem["id"]
  quantity: number
  unit_price: number
  total: number
  created_at: string
}
