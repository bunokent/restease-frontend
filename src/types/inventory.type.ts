import type {
  Delivery,
  Item,
  ItemDetail,
  PurchaseOrder,
  Request,
  ReturnSlip,
} from "@/types/purchasing.type.ts"
import type { ManufacturedCasket } from "@/types/manufacturing.type.ts"
import type { Pagination } from "./shared.types"

export interface CreateItemRequest {
  items: {
    item_id: Item["id"] | null
    item_name: Item["name"]
    item_type?: string | null
    description: ItemDetail["description"]
    rop: ItemDetail["rop"] | null
    item_unit: Item["unit"]
    is_wake_item?: boolean
    casket_id?: number | null
    image?: File | null
  }[]
}

export interface UpdateItemRequest {
  item_detail_id: ItemDetail["id"] | null
  name: Item["name"]
  description: ItemDetail["description"]
  type: Item["type"] | null
  rop: ItemDetail["rop"] | null
  unit: Item["unit"]
  is_wake_item?: boolean
}

export interface AdjustItemInventoryRequest {
  item_detail_id: ItemDetail["id"] | null
  quantity_change: ItemInventoryLog["quantity_change"] | null
  note: ItemInventoryLog["note"] | null
}

export interface AdjustCasketInventoryRequest {
  casket_id: Casket["id"] | null
  quantity_change: CasketInventoryLog["quantity_change"] | null
  note: CasketInventoryLog["note"] | null
}

export interface ItemInventoryLog {
  id: number
  item_detail_id: ItemDetail["id"]
  purchase_order_id: PurchaseOrder["id"] | null
  return_slip_id: ReturnSlip["id"] | null
  delivery_id: Delivery["id"]
  request_id: string

  type: string
  quantity_change: number
  note: string
  created_at: string

  request: Request
  delivery: Delivery
  purchase_order?: PurchaseOrder
  return_slip?: ReturnSlip
}

export interface ItemDetailPagination extends Pagination {
  data: ItemDetail[]
  stats?: {
    out: number
    low: number
    healthy: number
  }
}

export interface CasketInventoryLogPagination extends Pagination {
  data: CasketInventoryLog[]
}

export interface ItemInventoryLogPagination extends Pagination {
  data: ItemInventoryLog[]
}

export interface CasketInventoryLog {
  id: number
  casket_id: Casket["id"]
  return_slip_id?: ReturnSlip["id"] | null
  delivery_id?: Delivery["id"] | null
  manufactured_casket_id?: number | null
  type: string
  quantity_change: number
  note: string
  created_at: string
  casket?: Casket
  delivery?: Delivery
  return_slip?: ReturnSlip
  manufactured_casket?: ManufacturedCasket | null
}

export interface Casket {
  id: number
  type: string
  color: string
  size: string
  price: number
  mfg_point: number
  is_purchasable: boolean
  stock: number
  created_at: string
  updated_at: string | null
  casket_inventory_logs?: CasketInventoryLogPagination | CasketInventoryLog[]
  item_detail?: ItemDetail
  image_path?: string | null 
  image_paths?: string[] | null
}

export interface CasketPagination extends Pagination {
  data: Casket[]
  stats: {
    low: number
    out: number
    healthy: number
    restockable: number
  }
}
