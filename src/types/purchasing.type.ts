/**
 *  =============== REQUESTS =======================
 */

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
  total_items: number
}

export interface Item {
  id: string
  name: string
  type: "consumable" | "fixed"
  unit: string
  created_at: string
}

export interface ItemDetail {
  id: string
  item_id: string
  description: string
  item?: Item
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
  item_detail: ItemDetail
}
