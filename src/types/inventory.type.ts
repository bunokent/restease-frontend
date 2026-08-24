import type {
  Item,
  ItemDetail,
  PurchaseOrder,
  Request,
} from "@/types/purchasing.type.ts"

export interface CreateItemRequest {
  item_id: Item["id"] | null
  item_name: Item["name"] | null
  description: ItemDetail["description"]
  item_type: Item["type"]
  item_unit: Item["unit"]
}

export interface UpdateItemInventoryRequest {
  item_detail_id: ItemDetail["id"] | null
  quantity_change: ItemInventoryLog["quantity_change"] | null
  note: string | null
}

export interface ItemInventoryLog {
  id: number
  item_detail_id: ItemDetail["id"]
  type: string
  quantity_change: number
  note?: string
  created_at: string
  purchase_order_id?: string
  request_id: string

  purchase_order: PurchaseOrder
  request: Request
}

export interface ItemDetailPagination extends Pagination {
  data: ItemDetail[]
}

export interface Pagination {
  current_page: number
  first_page_url: string
  from: number
  last_page: number
  last_page_url: string
  links: PaginationLink[]
  next_page_url: string
  path: string
  per_page: number
  prev_page_url: never
  to: number
  total: number
}

export interface PaginationLink {
  url?: string
  label: string
  page?: number
  active: boolean
}
