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
import { ClipboardPen, Eye, Inbox, Pencil, Trash2 } from "lucide-react"
import { Link } from "react-router-dom"
import type { AxiosError } from "axios"
import { toast } from "sonner"
import { destroyPO } from "@/services/purchasing.service"
import { useState } from "react"
import { useAuth } from "@/contexts/AuthContext.tsx"

interface PurchaseOrderCardListProps {
  purchaseOrders: PurchaseOrder[]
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
}: PurchaseOrderCardListProps) {
  const [PO, setPO] = useState<PurchaseOrder[]>(purchaseOrders)
  const { user } = useAuth()

  if (!PO || PO.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-gray-200 bg-gray-50/50 px-6 py-16 text-center dark:border-gray-700 dark:bg-gray-800/30">
        <div className="mb-5 rounded-full bg-blue-50 p-4 dark:bg-blue-900/20">
          <Inbox
            className="h-12 w-12 text-blue-500 dark:text-blue-400"
            strokeWidth={1.5}
          />
        </div>
        <h3 className="mb-2 text-lg font-semibold text-gray-900 dark:text-white">
          No Purchase Requests Found
        </h3>

        <p className="mb-6 text-sm text-gray-500 dark:text-gray-400">
          Purchase Order is empty.
        </p>
      </div>
    )
  }
  return (
    <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
      {PO.map((order) => {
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

        async function handleDelete(id: string) {
          try {
            const response = await destroyPO(id)

            toast.success(response.message)
            setPO((prev) => [...prev.filter((p) => p.id !== id)])
          } catch (error) {
            const axiosError = error as AxiosError

            if (axiosError.response) {
              if (axiosError.response.status >= 400) {
                // eslint-disable-next-line @typescript-eslint/ban-ts-comment
                // @ts-expect-error
                toast.error(axiosError.response.data.message)
              }
            }
          }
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
              {user?.active_role === "admin" ? (
                <div>
                  <Link to={order.id + "/review"}>
                    <Button className="cursor-pointer">
                      <ClipboardPen />
                      Review
                    </Button>
                  </Link>
                </div>
              ) : (
                <div className="flex w-full items-center justify-end gap-2">
                  <Link to={order.id}>
                    <Button variant="ghost" size="sm">
                      <Eye className="mr-1 h-4 w-4" />
                      View
                    </Button>
                  </Link>
                  <Link to={order.id + "/update"}>
                    <Button variant="ghost" size="sm">
                      <Pencil className="mr-1 h-4 w-4" />
                      Edit
                    </Button>
                  </Link>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-destructive hover:bg-destructive/10 hover:text-destructive/80"
                    onClick={() => handleDelete(order.id)}
                  >
                    <Trash2 className="mr-1 h-4 w-4" />
                    Delete
                  </Button>
                </div>
              )}
            </CardFooter>
          </Card>
        )
      })}
    </div>
  )
}
