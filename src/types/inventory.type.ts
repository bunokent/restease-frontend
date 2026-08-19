import type { Item, ItemDetail } from "@/types/purchasing.type.ts"

export interface CreateItemRequest {
  item_id: Item["id"] | null
  item_name: Item["name"] | null
  description: ItemDetail["description"]
  item_type: Item["type"]
  item_unit: Item["unit"]
}

export interface UpdateItemRequest {
  item_detail_id: ItemDetail["id"]
  quantity_change: ItemInventoryLogs["quantity_change"]
  type: string
  note: string | null
}

export interface ItemInventoryLogs {
  id: number
  item_detail_id: ItemDetail["id"]
  type: string
  quantity_change: number
  note?: string
}
