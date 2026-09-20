import type {
  Item,
  ItemDetail,
  PurchaseOrder,
  Request,
} from "@/types/purchasing.type.ts"
import type { Pagination } from "./shared.types"

export interface CreateItemRequest {
  items: {
    item_id: Item["id"] | null
    item_name: Item["name"]
    description: ItemDetail["description"]
    item_type: Item["type"] | null
    rop: ItemDetail["rop"] | null
    item_unit: Item["unit"]
  }[]
}

export interface UpdateItemRequest {
  item_detail_id: ItemDetail["id"] | null
  name: Item["name"]
  description: ItemDetail["description"]
  type: Item["type"] | null
  rop: ItemDetail["rop"] | null
  unit: Item["unit"]
}

export interface AdjustItemInventoryRequest {
  item_detail_id: ItemDetail["id"] | null
  quantity_change: ItemInventoryLog["quantity_change"] | null
  note: ItemInventoryLog["note"] | null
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
  stats?: {
    out: number
    low: number
    healthy: number
  }
}
