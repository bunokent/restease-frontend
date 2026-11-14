import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Button } from "@/components/ui/button"
import { Loader2, Package, RotateCcw, Save, Trash2 } from "lucide-react"
import { Input } from "@/components/ui/input.tsx"
import type { ItemDetail } from "@/types/purchasing.type.ts"
import { useState } from "react"
import type { CreateSupplierItemRequest } from "@/types/purchasing.type.ts"
import type { AxiosError } from "axios"
import { toast } from "sonner"
import { bulkUpdateSupplierItemPrice } from "@/services/purchasing.service.ts"
import { useParams } from "react-router-dom"

interface SupplierItemsTableProps {
  apiItems: ItemDetail[]
  onDelete?: (item: ItemDetail) => void
}

export function SupplierItemsTable({ apiItems }: SupplierItemsTableProps) {
  const [items, setItems] = useState<ItemDetail[]>(apiItems)
  const [itemsDisplay, setItemsDisplay] = useState<ItemDetail[]>(items)
  const oldData: CreateSupplierItemRequest = {
    items: items.map((item) => ({
      item_detail_id: item.id,
      price: parseFloat(item.pivot?.price ?? item.supplier_item?.price ?? "0"),
    })),
  }
  const [data, setData] = useState<CreateSupplierItemRequest>(oldData)
  const [loading, setLoading] = useState<boolean>(false)
  const params = useParams()

  function hasChanged(
    previousData: CreateSupplierItemRequest,
    newData: CreateSupplierItemRequest
  ) {
    if (previousData.items.length !== newData.items.length) return true

    return previousData.items.some(
      (item, index) =>
        item.item_detail_id !== newData.items[index].item_detail_id ||
        item.price !== newData.items[index].price
    )
  }

  function handleReset() {
    setData(oldData)
    setItemsDisplay(items)
  }

  async function saveChanges() {
    setLoading(true)
    try {
      const response = await bulkUpdateSupplierItemPrice(params.id ?? "", data)

      toast.success(response?.message)
      setItems(response?.data)
    } catch (error) {
      const axiosError = error as AxiosError

      if (axiosError.response) {
        if (axiosError.response.status >= 400) {
          // eslint-disable-next-line @typescript-eslint/ban-ts-comment
          // @ts-expect-error
          toast.error(axiosError.response.data.message)
        }
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="overflow-hidden rounded-xl border bg-background shadow-sm">
      <div className="border-b bg-muted/30 px-6 py-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold">Supplier Items</h3>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {items.length} items available
            </p>
          </div>
          <div className="flex gap-2">
            <Button
              className="flex w-35 cursor-pointer items-center gap-2 bg-green-700"
              onClick={handleReset}
              disabled={loading || !hasChanged(oldData, data)}
            >
              <RotateCcw />
              Reset Defaults
            </Button>
            <Button
              className="w-35 cursor-pointer"
              onClick={saveChanges}
              disabled={loading || !hasChanged(oldData, data)}
            >
              {loading ? (
                <span>
                  <Loader2 className="animate-spin" />
                </span>
              ) : (
                <span className="flex items-center gap-2">
                  <Save /> Save Changes
                </span>
              )}
            </Button>
          </div>
        </div>
      </div>

      <Table>
        <TableHeader>
          <TableRow className="bg-muted/30 hover:bg-muted/30">
            <TableHead className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
              Item Name
            </TableHead>
            <TableHead className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
              Description
            </TableHead>
            <TableHead className="text-right text-xs font-medium tracking-wider text-muted-foreground uppercase">
              Price
            </TableHead>
            <TableHead className="text-right text-xs font-medium tracking-wider text-muted-foreground uppercase">
              Actions
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {itemsDisplay.length === 0 ? (
            <TableRow>
              <TableCell colSpan={5} className="py-12 text-center">
                <div className="flex flex-col items-center gap-2">
                  <Package className="h-10 w-10 text-muted-foreground/50" />
                  <p className="text-sm text-muted-foreground">
                    No items found
                  </p>
                </div>
              </TableCell>
            </TableRow>
          ) : (
            itemsDisplay.map((item, index) => {
              return (
                <TableRow
                  key={item.id}
                  className="group transition-colors hover:bg-muted/30"
                >
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-muted">
                        <Package className="h-4 w-4 text-muted-foreground" />
                      </div>
                      <div>
                        <p className="text-sm font-medium">{item.item?.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {item.item?.unit}
                        </p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <p className="line-clamp-2 max-w-xs text-sm text-muted-foreground">
                      {item.description}
                    </p>
                  </TableCell>
                  <TableCell className="text-right">
                    <Input
                      onChange={(e) => {
                        const value = e.target.value // Capture the value first
                        setData((prev) => ({
                          items: prev.items.map((currentItem, i) => {
                            if (i === index) {
                              return {
                                ...currentItem,
                                price: value ? parseFloat(value) : 0,
                              }
                            }
                            return currentItem
                          }),
                        }))
                      }}
                      value={data.items[index].price}
                      min="0"
                      type="number"
                    />
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 cursor-pointer text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
                      onClick={() => {
                        setItemsDisplay((prev) =>
                          prev.filter(
                            (currentItem) => currentItem.id !== item.id
                          )
                        )
                        setData((prev) => ({
                          items: prev.items.filter(
                            (currentItem) =>
                              currentItem.item_detail_id !== item.id
                          ),
                        }))
                      }}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              )
            })
          )}
        </TableBody>
      </Table>
    </div>
  )
}
