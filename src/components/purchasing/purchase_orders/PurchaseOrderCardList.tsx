import type { PurchaseOrder, PurchaseItem } from "@/types/purchasing.type"
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { Eye, Pencil, Trash2 } from "lucide-react"
import { Link } from "react-router-dom"

interface PurchaseOrderCardListProps {
  purchaseOrders: PurchaseOrder[]
  onView?: (order: PurchaseOrder) => void
  onEdit?: (order: PurchaseOrder) => void
  onDelete?: (order: PurchaseOrder) => void
  onCreate?: () => void
  className?: string
}

const statusVariant: Record<
  string,
  "default" | "secondary" | "destructive" | "outline"
> = {
  pending: "secondary",
  approved: "default",
  rejected: "destructive",
  cancelled: "outline",
  draft: "outline",
}

export function PurchaseOrderCardList({
  purchaseOrders,
  onView,
  onEdit,
  onDelete,
  onCreate,
  className,
}: PurchaseOrderCardListProps) {
  // Empty state
  if (!purchaseOrders || purchaseOrders.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border border-dashed bg-muted/30 px-6 py-20 text-center">
        <p className="text-muted-foreground">No purchase orders found.</p>
        {onCreate && (
          <Button onClick={onCreate} className="mt-4">
            Create your first order
          </Button>
        )}
      </div>
    )
  }

  return (
    <div
      className={cn(
        "grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3",
        className
      )}
    >
      {purchaseOrders.map((order) => {
        // ── Safe data parsing ──
        const total = parseFloat(order.total) || 0

        const supplierDisplay =
          order.supplier?.name ??
          `Supplier #${order.supplier_id?.slice(0, 8) ?? "N/A"}`

        const dueDate = order.due_date
          ? new Date(order.due_date).toLocaleDateString("en-US", {
              year: "numeric",
              month: "short",
              day: "numeric",
            })
          : "N/A"

        const status = order.status?.toLowerCase() || "draft"
        const statusBadgeVariant = statusVariant[status] || "outline"

        const totalItems = order.purchase_items?.length ?? 0

        const previewItems = order.purchase_items?.slice(0, 3) ?? []
        const remainingCount =
          (order.purchase_items?.length ?? 0) - previewItems.length

        const getRequestNumbers = (purchaseItem: PurchaseItem) => {
          if (
            !purchaseItem.request_items ||
            purchaseItem.request_items.length === 0
          ) {
            return null
          }
          const uniqueRequests = new Map<string | number, string>()
          purchaseItem.request_items.forEach((ri) => {
            if (ri.request?.request_number) {
              uniqueRequests.set(ri.request.id, ri.request.request_number)
            }
          })
          return Array.from(uniqueRequests.values())
        }

        return (
          <Card
            key={order.id}
            className="flex flex-col transition-all hover:-translate-y-1 hover:shadow-md"
          >
            <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-2">
              <div className="min-w-0 flex-1">
                <CardTitle className="truncate text-lg font-semibold">
                  {order.po_number || `PO #${order.id.slice(0, 8)}`}
                </CardTitle>
                <p className="truncate text-sm text-muted-foreground">
                  {supplierDisplay}
                </p>
              </div>
              <Badge
                variant={statusBadgeVariant}
                className="whitespace-nowrap capitalize"
              >
                {status}
              </Badge>
            </CardHeader>

            <CardContent className="flex-1 space-y-3 pb-2">
              <div className="flex items-baseline justify-between">
                <span className="text-sm text-muted-foreground">
                  Total Amount
                </span>
                <span className="text-xl font-bold text-primary">
                  ${total.toFixed(2)}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 text-sm">
                <div>
                  <p className="text-muted-foreground">Total Items</p>
                  <p className="font-medium">{totalItems}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Due Date</p>
                  <p className="font-medium">{dueDate}</p>
                </div>
              </div>

              {previewItems.length > 0 && (
                <div className="mt-2 border-t pt-2">
                  <div className="flex flex-wrap gap-1">
                    {previewItems.map((purchaseItem) => {
                      const requestNumbers = getRequestNumbers(purchaseItem)
                      if (requestNumbers && requestNumbers.length > 0) {
                        return requestNumbers.map((reqNum) => (
                          <span
                            key={reqNum}
                            className="inline-block rounded border bg-muted/50 px-2 py-0.5 text-xs text-muted-foreground"
                          >
                            {reqNum}
                          </span>
                        ))
                      }
                      return (
                        <span
                          key={purchaseItem.id}
                          className="inline-block rounded border bg-muted/50 px-2 py-0.5 text-xs text-muted-foreground"
                        >
                          No request
                        </span>
                      )
                    })}
                    {remainingCount > 0 && (
                      <span className="inline-block px-2 py-0.5 text-xs text-muted-foreground">
                        +{remainingCount} more
                      </span>
                    )}
                  </div>
                </div>
              )}
            </CardContent>

            <CardFooter className="border-t bg-muted/20 px-5 py-3">
              <div className="flex w-full items-center justify-end gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => onView?.(order)}
                >
                  <Eye className="mr-1 h-4 w-4" />
                  View
                </Button>
                <Link to={order.id + "/update"}>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => onEdit?.(order)}
                  >
                    <Pencil className="mr-1 h-4 w-4" />
                    Edit
                  </Button>
                </Link>
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-destructive hover:bg-destructive/10 hover:text-destructive/80"
                  onClick={() => onDelete?.(order)}
                >
                  <Trash2 className="mr-1 h-4 w-4" />
                  Delete
                </Button>
              </div>
            </CardFooter>
          </Card>
        )
      })}
    </div>
  )
}
