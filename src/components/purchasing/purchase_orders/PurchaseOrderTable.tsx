import type { PurchaseOrder } from "@/types/purchasing.type"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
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

export function PurchaseOrderTable({
  purchaseOrders,
}: PurchaseOrderCardListProps) {
  const [PO, setPO] = useState<PurchaseOrder[]>(purchaseOrders)
  const [deletePO, setDeletePO] = useState<PurchaseOrder | null>(null)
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

  async function handleDelete() {
    if (!deletePO) return

    try {
      const response = await destroyPO(deletePO.id)

      toast.success(response.message)

      setPO((prev) => prev.filter((p) => p.id !== deletePO.id))
      setDeletePO(null)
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
    <>
      <div className="overflow-hidden rounded-xl border bg-card shadow-sm">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/40 hover:bg-muted/40">
              <TableHead className="h-12 pl-6 font-semibold">
                PO Number
              </TableHead>

              <TableHead className="h-12 text-center font-semibold">
                Requests
              </TableHead>

              <TableHead className="h-12 text-center font-semibold">
                Items
              </TableHead>

              <TableHead className="h-12 font-semibold">Supplier</TableHead>

              <TableHead className="h-12 text-right font-semibold">
                Total
              </TableHead>

              <TableHead className="h-12 text-center font-semibold">
                Status
              </TableHead>

              <TableHead className="h-12 pr-6 text-right font-semibold">
                Actions
              </TableHead>
            </TableRow>
          </TableHeader>

          <TableBody>
            {PO.map((order) => {
              const total = parseFloat(order.total) || 0

              const supplierDisplay =
                order.supplier?.name ??
                `Supplier #${order.supplier_id?.slice(0, 8) ?? "N/A"}`

              const status = order.status?.toLowerCase() || "draft"
              const statusBadgeVariant = statusVariant[status] || "outline"

              const totalItems = order.purchase_items?.length ?? 0

              // Deduplicate request numbers using a Set
              const requestNumberSet = new Set<string>()

              order.purchase_items?.forEach((purchaseItem) => {
                purchaseItem.request_items?.forEach((ri) => {
                  if (ri.request?.request_number) {
                    requestNumberSet.add(ri.request.request_number)
                  }
                })
              })

              const uniqueRequestNumbers = Array.from(requestNumberSet)

              return (
                <TableRow
                  key={order.id}
                  className="transition-colors hover:bg-muted/30"
                >
                  <TableCell className="py-4 pl-6">
                    <div className="font-medium">
                      {order.po_number || `PO #${order.id.slice(0, 8)}`}
                    </div>
                  </TableCell>

                  <TableCell className="py-4 text-center">
                    <span className="font-medium">
                      {uniqueRequestNumbers.length}
                    </span>
                  </TableCell>

                  <TableCell className="py-4 text-center">
                    <span className="font-medium">{totalItems}</span>
                  </TableCell>

                  <TableCell className="py-4">
                    <span className="font-medium">{supplierDisplay}</span>
                  </TableCell>

                  <TableCell className="py-4 text-right">
                    <span className="font-semibold text-primary">
                      ₱
                      {total.toLocaleString("en-PH", {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}
                    </span>
                  </TableCell>

                  <TableCell className="py-4 text-center">
                    <Badge variant={statusBadgeVariant} className="capitalize">
                      {status}
                    </Badge>
                  </TableCell>

                  <TableCell className="py-4 pr-6">
                    {user?.active_role === "admin" ? (
                      order.status === "pending" ? (
                        <div className="flex justify-end">
                          <Link to={order.id + "/review"}>
                            <Button size="sm" className="cursor-pointer">
                              <ClipboardPen className="mr-2 h-4 w-4" />
                              Review
                            </Button>
                          </Link>
                        </div>
                      ) : (
                        <div className="flex justify-end">
                          <Link to={order.id} className="cursor-pointer">
                            <Button
                              variant="ghost"
                              size="sm"
                              className="cursor-pointer"
                            >
                              <Eye className="mr-1 h-4 w-4" />
                              View
                            </Button>
                          </Link>
                        </div>
                      )
                    ) : (
                      <div className="flex items-center justify-end gap-1">
                        <Link to={order.id}>
                          <Button variant="ghost" size="sm">
                            <Eye className="mr-1 h-4 w-4" />
                            View
                          </Button>
                        </Link>

                        {order.status === "pending" && (
                          <>
                            <Link to={order.id + "/update"}>
                              <Button
                                variant="ghost"
                                size="sm"
                                className="cursor-pointer"
                              >
                                <Pencil className="mr-1 h-4 w-4" />
                                Edit
                              </Button>
                            </Link>

                            <Button
                              variant="ghost"
                              size="sm"
                              className="cursor-pointer text-destructive hover:bg-destructive/10 hover:text-destructive/80"
                              onClick={() => setDeletePO(order)}
                            >
                              <Trash2 className="mr-1 h-4 w-4" />
                              Delete
                            </Button>
                          </>
                        )}
                      </div>
                    )}
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      </div>

      {/* Delete Confirmation */}
      <AlertDialog
        open={!!deletePO}
        onOpenChange={(open) => {
          if (!open) {
            setDeletePO(null)
          }
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Purchase Order?</AlertDialogTitle>

            <AlertDialogDescription>
              Are you sure you want to delete this purchase order? This action
              cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>

          {deletePO && (
            <div className="rounded-lg border bg-muted/30 p-4">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-muted-foreground">PO Number</p>
                  <p className="mt-1 font-semibold">
                    {deletePO.po_number || `PO #${deletePO.id.slice(0, 8)}`}
                  </p>
                </div>

                <div>
                  <p className="text-muted-foreground">Supplier</p>
                  <p className="mt-1 font-semibold">
                    {deletePO.supplier?.name ??
                      `Supplier #${deletePO.supplier_id?.slice(0, 8) ?? "N/A"}`}
                  </p>
                </div>

                <div>
                  <p className="text-muted-foreground">Requests</p>
                  <p className="mt-1 font-semibold">
                    {(() => {
                      const requestNumberSet = new Set<string>()

                      deletePO.purchase_items?.forEach((purchaseItem) => {
                        purchaseItem.request_items?.forEach((ri) => {
                          if (ri.request?.request_number) {
                            requestNumberSet.add(ri.request.request_number)
                          }
                        })
                      })

                      return requestNumberSet.size
                    })()}
                  </p>
                </div>

                <div>
                  <p className="text-muted-foreground">Items</p>
                  <p className="mt-1 font-semibold">
                    {deletePO.purchase_items?.length ?? 0}
                  </p>
                </div>

                <div>
                  <p className="text-muted-foreground">Total Amount</p>
                  <p className="mt-1 font-semibold text-primary">
                    ₱{(parseFloat(deletePO.total) || 0).toFixed(2)}
                  </p>
                </div>

                <div>
                  <p className="text-muted-foreground">Status</p>
                  <Badge
                    variant={
                      statusVariant[deletePO.status?.toLowerCase()] || "outline"
                    }
                    className="mt-1 capitalize"
                  >
                    {deletePO.status?.toLowerCase() || "draft"}
                  </Badge>
                </div>
              </div>
            </div>
          )}

          <AlertDialogFooter>
            <AlertDialogCancel className="cursor-pointer">
              Cancel
            </AlertDialogCancel>

            <AlertDialogAction
              onClick={handleDelete}
              className="text-destructive-foreground cursor-pointer bg-destructive hover:bg-destructive/90"
            >
              <Trash2 className="mr-2 h-4 w-4" />
              Delete Purchase Order
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
