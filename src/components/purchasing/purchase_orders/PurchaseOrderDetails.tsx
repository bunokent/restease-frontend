import { useState } from "react"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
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
import { Separator } from "@/components/ui/separator"
import {
  ChevronDown,
  ChevronUp,
  Building2,
  Calendar,
  Package,
  Truck,
  User,
  CreditCard,
  DollarSign,
  FileText,
} from "lucide-react"
import { cn } from "@/lib/utils"
import type { PurchaseOrder, PurchaseItem } from "@/types/purchasing.type"

interface PurchaseOrderDetailsProps {
  purchaseOrder: PurchaseOrder
  onBack?: () => void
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

export function PurchaseOrderDetails({
  purchaseOrder,
  onBack,
  className,
}: PurchaseOrderDetailsProps) {
  const [showAllRequestors, setShowAllRequestors] = useState(false)

  if (!purchaseOrder) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <p className="text-muted-foreground">Purchase order not found.</p>
      </div>
    )
  }

  // ── Safe data parsing ──
  const total = parseFloat(purchaseOrder.total) || 0
  const subTotal = parseFloat(purchaseOrder.sub_total) || 0
  const taxAmount = parseFloat(purchaseOrder.tax_amount) || 0
  const taxPercentage = purchaseOrder.tax_percentage || 0

  const supplier = purchaseOrder.supplier
  const status = purchaseOrder.status?.toLowerCase() || "draft"
  const statusBadgeVariant = statusVariant[status] || "outline"

  const dueDate = purchaseOrder.due_date
    ? new Date(purchaseOrder.due_date).toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
      })
    : "N/A"

  const createdDate = purchaseOrder.created_at
    ? new Date(purchaseOrder.created_at).toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
      })
    : "N/A"

  const totalItems = purchaseOrder.purchase_items?.length ?? 0

  // ── Collect requestors (first + last name) ──
  const requestorsMap = new Map<string, string>()
  purchaseOrder.purchase_items?.forEach((pi) => {
    pi.request_items?.forEach((ri) => {
      const emp = ri.request?.employee
      if (emp && emp.id) {
        const name = [emp.f_name, emp.l_name].filter(Boolean).join(" ")
        requestorsMap.set(emp.id, name)
      }
    })
  })
  const requestors = Array.from(requestorsMap.values())
  const visibleRequestors = showAllRequestors
    ? requestors
    : requestors.slice(0, 3)
  const hasMoreRequestors = requestors.length > 3

  // ── Format currency ──
  const formatCurrency = (value: number) =>
    new Intl.NumberFormat("en-PH", {
      style: "currency",
      currency: "PHP",
    }).format(value)

  // ── Helper: get request numbers for a purchase item ──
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
    <div className={cn("space-y-6", className)}>
      {/* ─── Header Card ─── */}
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-3">
                <CardTitle className="text-2xl font-bold">
                  {purchaseOrder.po_number}
                </CardTitle>
                <Badge variant={statusBadgeVariant} className="capitalize">
                  {status}
                </Badge>
              </div>
              <CardDescription className="mt-1 flex flex-wrap items-center gap-4">
                <span className="flex items-center gap-1">
                  <Calendar className="h-4 w-4" />
                  Created: {createdDate}
                </span>
                {dueDate !== "N/A" && (
                  <span className="flex items-center gap-1">
                    <Calendar className="h-4 w-4" />
                    Due: {dueDate}
                  </span>
                )}
                <span className="flex items-center gap-1">
                  <Package className="h-4 w-4" />
                  {totalItems} item{totalItems !== 1 ? "s" : ""}
                </span>
              </CardDescription>
            </div>
            {onBack && (
              <Button variant="outline" onClick={onBack}>
                ← Back
              </Button>
            )}
          </div>
        </CardHeader>
      </Card>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        {/* ─── Supplier Card ─── */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-base">
              <Building2 className="h-4 w-4 text-muted-foreground" />
              Supplier
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="font-medium">{supplier?.name || "—"}</div>
            {supplier && (
              <>
                <div className="text-sm text-muted-foreground">
                  {supplier.contact_person || "—"} •{" "}
                  {supplier.contact_number || "—"}
                </div>
                <div className="truncate text-sm text-muted-foreground">
                  {supplier.address || "—"}
                </div>
                <div className="mt-2 text-xs text-muted-foreground">
                  Since {supplier.since || "—"}
                </div>
              </>
            )}
          </CardContent>
        </Card>

        {/* ─── Requestors Card ─── */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-base">
              <User className="h-4 w-4 text-muted-foreground" />
              Requestors
            </CardTitle>
          </CardHeader>
          <CardContent>
            {requestors.length === 0 ? (
              <div className="text-sm text-muted-foreground">—</div>
            ) : (
              <>
                <div className="flex flex-wrap items-center gap-2">
                  {visibleRequestors.map((r) => (
                    <span
                      key={r}
                      className="inline-flex items-center gap-2 rounded-full bg-muted/20 px-2 py-0.5 text-xs text-muted-foreground"
                    >
                      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-muted/50 text-[10px] font-medium">
                        {r
                          .split(" ")
                          .map((s) => s[0])
                          .slice(0, 2)
                          .join("")
                          .toUpperCase()}
                      </span>
                      <span className="break-words">{r}</span>
                    </span>
                  ))}
                  {!showAllRequestors && hasMoreRequestors && (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-6 px-2 text-xs font-medium"
                      onClick={() => setShowAllRequestors(true)}
                    >
                      +{requestors.length - 3} more
                      <ChevronDown className="ml-1 h-3 w-3" />
                    </Button>
                  )}
                  {showAllRequestors && hasMoreRequestors && (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-6 px-2 text-xs font-medium"
                      onClick={() => setShowAllRequestors(false)}
                    >
                      Show less
                      <ChevronUp className="ml-1 h-3 w-3" />
                    </Button>
                  )}
                </div>
                {showAllRequestors && requestors.length > 10 && (
                  <div className="mt-2 text-xs text-muted-foreground">
                    {requestors.length} total requestors
                  </div>
                )}
              </>
            )}
          </CardContent>
        </Card>

        {/* ─── Payment & Tax Card ─── */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-base">
              <CreditCard className="h-4 w-4 text-muted-foreground" />
              Payment & Tax
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <div className="flex justify-between">
              <span className="text-sm text-muted-foreground">Payment</span>
              <span className="font-medium capitalize">
                {purchaseOrder.mode_of_payment || "—"}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm text-muted-foreground">Tax Rate</span>
              <span className="font-medium">{taxPercentage}%</span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm text-muted-foreground">Tax Amount</span>
              <span className="font-medium">{formatCurrency(taxAmount)}</span>
            </div>
            {purchaseOrder.remarks && (
              <div className="mt-2 border-t pt-2">
                <span className="text-sm text-muted-foreground">Remarks</span>
                <p className="text-sm">{purchaseOrder.remarks}</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* ─── Items Table ─── */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5 text-muted-foreground" />
            Items
          </CardTitle>
          <CardDescription>
            {totalItems} item{totalItems !== 1 ? "s" : ""} in this order
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader className="bg-muted/50">
                <TableRow>
                  <TableHead className="w-[50px]">#</TableHead>
                  <TableHead>Item</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead className="text-right">Qty</TableHead>
                  <TableHead className="text-right">Unit Price</TableHead>
                  <TableHead className="text-right">Total</TableHead>
                  <TableHead>Requests</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {purchaseOrder.purchase_items?.map((item, index) => {
                  const itemDetail = item.item_detail
                  const quantity = parseFloat(item.quantity) || 0
                  const unitPrice = parseFloat(item.unit_price) || 0
                  const totalPrice = parseFloat(item.total) || 0

                  const requestNumbers = getRequestNumbers(item)

                  return (
                    <TableRow key={item.id}>
                      <TableCell className="font-medium">{index + 1}</TableCell>
                      <TableCell>
                        <div className="font-medium">
                          {itemDetail?.item?.name || "—"}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {itemDetail?.item?.unit || ""}
                        </div>
                      </TableCell>
                      <TableCell className="max-w-xs break-words">
                        {itemDetail?.description || "—"}
                      </TableCell>
                      <TableCell className="text-right">{quantity}</TableCell>
                      <TableCell className="text-right">
                        {formatCurrency(unitPrice)}
                      </TableCell>
                      <TableCell className="text-right font-medium">
                        {formatCurrency(totalPrice)}
                      </TableCell>
                      <TableCell>
                        {requestNumbers && requestNumbers.length > 0 ? (
                          <div className="flex flex-wrap gap-1">
                            {requestNumbers.map((reqNum) => (
                              <span
                                key={reqNum}
                                className="inline-block rounded border bg-muted/50 px-2 py-0.5 text-xs text-muted-foreground"
                              >
                                {reqNum}
                              </span>
                            ))}
                          </div>
                        ) : (
                          <span className="text-xs text-muted-foreground">
                            No request
                          </span>
                        )}
                      </TableCell>
                    </TableRow>
                  )
                })}
                {(!purchaseOrder.purchase_items ||
                  purchaseOrder.purchase_items.length === 0) && (
                  <TableRow>
                    <TableCell
                      colSpan={7}
                      className="py-8 text-center text-muted-foreground"
                    >
                      No items in this purchase order.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* ─── Totals Card ─── */}
      <Card className="border-primary/10">
        <CardContent className="py-4">
          <div className="flex flex-col items-end space-y-1 text-sm">
            <div className="flex w-full max-w-xs justify-between">
              <span className="text-muted-foreground">Subtotal</span>
              <span className="font-medium">{formatCurrency(subTotal)}</span>
            </div>
            <div className="flex w-full max-w-xs justify-between">
              <span className="text-muted-foreground">
                Tax ({taxPercentage}%)
              </span>
              <span className="font-medium">{formatCurrency(taxAmount)}</span>
            </div>
            <Separator className="my-1 w-full max-w-xs" />
            <div className="flex w-full max-w-xs justify-between text-base font-bold">
              <span>Total</span>
              <span>{formatCurrency(total)}</span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
