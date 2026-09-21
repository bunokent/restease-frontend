import type {
  PurchaseOrder,
  PurchaseOrderPagination,
} from "@/types/purchasing.type"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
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
import {
  Ban,
  CalendarClock,
  ClipboardPen,
  Eye,
  Inbox,
  Pencil,
  Send,
  Truck,
} from "lucide-react"
import { Link } from "react-router-dom"
import type { AxiosError } from "axios"
import { toast } from "sonner"
import { destroyPO, markAsPending } from "@/services/purchasing.service"
import { useEffect, useState } from "react"
import { useAuth } from "@/contexts/AuthContext.tsx"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"

interface PurchaseOrderTableProps {
  purchaseOrders: PurchaseOrderPagination
  onPageChange?: (page: number) => void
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

const DESCRIPTION_BY_STATUS: Record<string, string> = {
  draft:
    "Draft purchase orders are still editable. Proceed a draft to submit it for approval, or void it to discard it.",
  pending:
    "Review pending purchase orders. Click Review on a row to approve or decline it.",
  approved:
    "These purchase orders have been approved. Open a row to view its details.",
  declined:
    "These purchase orders were declined. Open a row to view its details.",
  completed: "These purchase orders have been completed and delivered.",
  all: "All purchase orders across every status. Draft rows can be edited, voided, or proceeded for approval; pending rows can be reviewed.",
}

export function PurchaseOrderTable({
  purchaseOrders,
  onPageChange,
}: PurchaseOrderTableProps) {
  const [PO, setPO] = useState<PurchaseOrder[]>(purchaseOrders.data)
  const [voidPO, setVoidPO] = useState<PurchaseOrder | null>(null)
  const [proceedPO, setProceedPO] = useState<PurchaseOrder | null>(null)
  const { user } = useAuth()

  const activeStatus = (purchaseOrders as { status?: string }).status ?? "all"
  const description =
    DESCRIPTION_BY_STATUS[activeStatus] ?? DESCRIPTION_BY_STATUS.all

  // Keep local list in sync when the paginated payload changes
  useEffect(() => {
    setPO(purchaseOrders.data)
  }, [purchaseOrders.data])

  const formatDate = (dateString?: string) => {
    if (!dateString) return "—"
    const date = new Date(dateString)
    if (isNaN(date.getTime())) return "—"
    return date.toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    })
  }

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
          No Purchase Orders Found
        </h3>

        <p className="mb-6 text-sm text-gray-500 dark:text-gray-400">
          Purchase Order is empty.
        </p>
      </div>
    )
  }

  async function handleVoid() {
    if (!voidPO) return

    try {
      const response = await destroyPO(voidPO.id)

      toast.success(response.message)

      setPO((prev) => prev.filter((p) => p.id !== voidPO.id))
      setVoidPO(null)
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

  async function handleMarkAsPending() {
    if (!proceedPO) return

    try {
      const response = await markAsPending(proceedPO.id)

      toast.success(response?.message ?? "Purchase order marked as pending.")

      setPO((prev) => prev.filter((p) => p.id !== proceedPO.id))
      setProceedPO(null)
    } catch (error) {
      const axiosError = error as AxiosError<{ message?: string }>

      if (axiosError.response && axiosError.response.status >= 400) {
        toast.error(
          axiosError.response.data?.message ??
            "Failed to mark purchase order as pending."
        )
      } else {
        toast.error("Something went wrong. Please try again.")
      }
    }
  }

  return (
    <>
      <Card className="overflow-hidden">
        <CardHeader className="border-b px-6">
          <CardTitle className="text-base font-semibold">
            Purchase Orders
          </CardTitle>
          <CardDescription>{description}</CardDescription>
        </CardHeader>

        <CardContent className="p-0">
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

                <TableHead className="h-12 font-semibold">Due Date</TableHead>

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

                const isDraft = order.status === "draft"
                const isApproved = status === "approved"

                const createDeliveryButton = isApproved && (
                  <Link
                    to={`${order.id}/create-delivery`}
                    className="cursor-pointer"
                  >
                    <Button
                      size="sm"
                      className="cursor-pointer gap-1.5 bg-blue-600 shadow-sm transition-all hover:bg-blue-700 hover:shadow-md active:scale-[0.98]"
                    >
                      <Truck className="h-4 w-4" />
                      Create Delivery
                    </Button>
                  </Link>
                )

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

                    {/* Due Date */}
                    <TableCell className="py-4">
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <CalendarClock className="h-4 w-4 shrink-0" />
                        <span>{formatDate(order.due_date)}</span>
                      </div>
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
                      <Badge
                        variant={statusBadgeVariant}
                        className="capitalize"
                      >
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
                          <div className="flex items-center justify-end gap-1">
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

                            {createDeliveryButton}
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

                          {createDeliveryButton}

                          {isDraft && (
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
                                className="cursor-pointer text-emerald-600 hover:bg-emerald-50 hover:text-emerald-700 dark:text-emerald-400 dark:hover:bg-emerald-950/30 dark:hover:text-emerald-300"
                                onClick={() => setProceedPO(order)}
                              >
                                <Send className="mr-1 h-4 w-4" />
                                Proceed
                              </Button>

                              <Button
                                variant="ghost"
                                size="sm"
                                className="cursor-pointer text-destructive hover:bg-destructive/10 hover:text-destructive/80"
                                onClick={() => setVoidPO(order)}
                              >
                                <Ban className="mr-1 h-4 w-4" />
                                Void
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
        </CardContent>

        {/* Pagination footer */}
        <div className="flex items-center justify-between border-t px-6 py-3 text-sm">
          <span className="text-muted-foreground">
            Showing {purchaseOrders.from ?? 0}–{purchaseOrders.to ?? 0} of{" "}
            {purchaseOrders.total}
          </span>

          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              className="cursor-pointer"
              disabled={!purchaseOrders.prev_page_url}
              onClick={() => onPageChange?.(purchaseOrders.current_page - 1)}
            >
              Previous
            </Button>

            <span className="text-muted-foreground">
              Page {purchaseOrders.current_page} of {purchaseOrders.last_page}
            </span>

            <Button
              size="sm"
              variant="outline"
              className="cursor-pointer"
              disabled={!purchaseOrders.next_page_url}
              onClick={() => onPageChange?.(purchaseOrders.current_page + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      </Card>

      {/* Proceed Confirmation */}
      <AlertDialog
        open={!!proceedPO}
        onOpenChange={(open) => {
          if (!open) {
            setProceedPO(null)
          }
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Proceed for Approval?</AlertDialogTitle>

            <AlertDialogDescription>
              This purchase order will be marked as <strong>pending</strong> and
              submitted for approval. You won't be able to edit it while it's
              awaiting review.
            </AlertDialogDescription>
          </AlertDialogHeader>

          {proceedPO && (
            <div className="rounded-lg border bg-muted/30 p-4">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-muted-foreground">PO Number</p>
                  <p className="mt-1 font-semibold">
                    {proceedPO.po_number || `PO #${proceedPO.id.slice(0, 8)}`}
                  </p>
                </div>

                <div>
                  <p className="text-muted-foreground">Supplier</p>
                  <p className="mt-1 font-semibold">
                    {proceedPO.supplier?.name ??
                      `Supplier #${proceedPO.supplier_id?.slice(0, 8) ?? "N/A"}`}
                  </p>
                </div>

                <div>
                  <p className="text-muted-foreground">Due Date</p>
                  <p className="mt-1 font-semibold">
                    {formatDate(proceedPO.due_date)}
                  </p>
                </div>

                <div>
                  <p className="text-muted-foreground">Total Amount</p>
                  <p className="mt-1 font-semibold text-primary">
                    ₱{(parseFloat(proceedPO.total) || 0).toFixed(2)}
                  </p>
                </div>
              </div>
            </div>
          )}

          <AlertDialogFooter>
            <AlertDialogCancel className="cursor-pointer">
              Cancel
            </AlertDialogCancel>

            <AlertDialogAction
              onClick={handleMarkAsPending}
              className="cursor-pointer bg-emerald-600 text-white hover:bg-emerald-700"
            >
              <Send className="mr-2 h-4 w-4" />
              Proceed for Approval
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Void Confirmation */}
      <AlertDialog
        open={!!voidPO}
        onOpenChange={(open) => {
          if (!open) {
            setVoidPO(null)
          }
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Void Purchase Order?</AlertDialogTitle>

            <AlertDialogDescription>
              Are you sure you want to void this purchase order? This action
              cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>

          {voidPO && (
            <div className="rounded-lg border bg-muted/30 p-4">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-muted-foreground">PO Number</p>
                  <p className="mt-1 font-semibold">
                    {voidPO.po_number || `PO #${voidPO.id.slice(0, 8)}`}
                  </p>
                </div>

                <div>
                  <p className="text-muted-foreground">Supplier</p>
                  <p className="mt-1 font-semibold">
                    {voidPO.supplier?.name ??
                      `Supplier #${voidPO.supplier_id?.slice(0, 8) ?? "N/A"}`}
                  </p>
                </div>

                <div>
                  <p className="text-muted-foreground">Requests</p>
                  <p className="mt-1 font-semibold">
                    {(() => {
                      const requestNumberSet = new Set<string>()

                      voidPO.purchase_items?.forEach((purchaseItem) => {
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
                    {voidPO.purchase_items?.length ?? 0}
                  </p>
                </div>

                <div>
                  <p className="text-muted-foreground">Due Date</p>
                  <p className="mt-1 font-semibold">
                    {formatDate(voidPO.due_date)}
                  </p>
                </div>

                <div>
                  <p className="text-muted-foreground">Total Amount</p>
                  <p className="mt-1 font-semibold text-primary">
                    ₱{(parseFloat(voidPO.total) || 0).toFixed(2)}
                  </p>
                </div>

                <div>
                  <p className="text-muted-foreground">Status</p>
                  <Badge
                    variant={
                      statusVariant[voidPO.status?.toLowerCase()] || "outline"
                    }
                    className="mt-1 capitalize"
                  >
                    {voidPO.status?.toLowerCase() || "draft"}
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
              onClick={handleVoid}
              className="text-destructive-foreground cursor-pointer bg-destructive hover:bg-destructive/90"
            >
              <Ban className="mr-2 h-4 w-4" />
              Void Purchase Order
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
