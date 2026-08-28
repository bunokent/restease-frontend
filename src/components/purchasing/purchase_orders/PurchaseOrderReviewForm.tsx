import { useState, useEffect, useMemo } from "react"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Checkbox } from "@/components/ui/checkbox"
import { Separator } from "@/components/ui/separator"
import {
  Trash2,
  Save,
  RefreshCw,
  XCircle,
  X,
  ChevronDown,
  ChevronUp,
  Lock,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { toast } from "sonner"
import type {
  PurchaseOrder,
  UpdatePurchaseOrderRequest,
} from "@/types/purchasing.type"
import { approvePO, declinePO, updatePO } from "@/services/purchasing.service"
import { Link, useNavigate, useParams } from "react-router-dom"
import type { AxiosError } from "axios"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Textarea } from "@/components/ui/textarea"

interface EditPurchaseOrderProps {
  purchaseOrder: PurchaseOrder
  className?: string
}

export function PurchaseOrderReviewForm({
  purchaseOrder,
  className,
}: EditPurchaseOrderProps) {
  const [PO, setPO] = useState<PurchaseOrder>(purchaseOrder)
  const [approvedData, setApprovedData] = useState<{ remarks: string | null }>({
    remarks: null,
  })
  const [declinedData, setDeclinedData] = useState<{ reason: string }>({
    reason: "",
  })
  const [openApproved, setOpenApproved] = useState<boolean>(false)
  const [openDeclined, setOpenDeclined] = useState<boolean>(false)

  const originalForm = useMemo<UpdatePurchaseOrderRequest>(() => {
    const items = (PO?.purchase_items ?? []).map((item) => ({
      id: item.id,
      request_item_ids: (item?.request_items ?? []).map((ri) => ri.id),
      item_detail_id: item.item_detail_id,
      quantity: Number(item?.quantity) || 0,
      unit_price: Number(item?.unit_price) || 0,
      total: Number(item?.total) || 0,
      rejected: false,
      rejected_reason: "",
    }))

    return {
      supplier_id: PO.supplier_id,
      sub_total: Number(PO.sub_total) || 0,
      total: Number(PO.total) || 0,
      tax_percentage: PO.tax_percentage || 0,
      tax_amount: Number(PO.tax_amount) || 0,
      mode_of_payment: PO.mode_of_payment || "",
      due_date: PO.due_date ? PO.due_date.split("T")[0] : "",
      purchase_items: items,
    }
  }, [PO])

  const [formData, setFormData] = useState<UpdatePurchaseOrderRequest>(
    () => originalForm
  )

  const [showAllRequestors, setShowAllRequestors] = useState(false)

  const hasChanges = useMemo(() => {
    const eps = 0.001

    const approxEqual = (a: number, b: number) => Math.abs(a - b) < eps

    if (!approxEqual(formData.sub_total, originalForm.sub_total)) return true
    if (!approxEqual(formData.total, originalForm.total)) return true
    if (!approxEqual(formData.tax_amount, originalForm.tax_amount)) return true
    if (!approxEqual(formData.tax_percentage, originalForm.tax_percentage))
      return true

    if (formData.supplier_id !== originalForm.supplier_id) return true
    if (formData.mode_of_payment !== originalForm.mode_of_payment) return true
    if (formData.due_date !== originalForm.due_date) return true

    if (formData.purchase_items.length !== originalForm.purchase_items.length)
      return true

    for (let i = 0; i < formData.purchase_items.length; i++) {
      const fItem = formData.purchase_items[i]
      const oItem = originalForm.purchase_items[i]

      if (fItem.id !== oItem.id) return true
      if (fItem.quantity !== oItem.quantity) return true
      if (fItem.item_detail_id !== oItem.item_detail_id) return true
      if (!approxEqual(fItem.unit_price, oItem.unit_price)) return true
      if (!approxEqual(fItem.total, oItem.total)) return true
      if (fItem.rejected !== oItem.rejected) return true
      if (fItem.rejected_reason !== oItem.rejected_reason) return true
      if (
        JSON.stringify(fItem.request_item_ids) !==
        JSON.stringify(oItem.request_item_ids)
      )
        return true
    }

    return false
  }, [formData, originalForm])

  useEffect(() => {
    const items = formData.purchase_items || []
    const subTotal = items.reduce(
      (sum, it) => sum + (it.rejected ? 0 : it.unit_price * it.quantity),
      0
    )
    const taxAmount = subTotal * (formData.tax_percentage / 100)
    const total = subTotal + taxAmount
    setFormData((prev) => ({
      ...prev,
      sub_total: subTotal,
      tax_amount: taxAmount,
      total,
    }))
  }, [formData.purchase_items, formData.tax_percentage])

  const updateHeader = (field: keyof UpdatePurchaseOrderRequest, value: any) =>
    setFormData((prev) => ({ ...prev, [field]: value }))

  const updateItem = (
    index: number,
    field: keyof UpdatePurchaseOrderRequest["purchase_items"][0],
    value: any
  ) => {
    setFormData((prev) => {
      const newItems = [...prev.purchase_items]
      newItems[index] = { ...newItems[index], [field]: value }
      return { ...prev, purchase_items: newItems }
    })
  }

  const removeItem = (id: number) => {
    if (formData.purchase_items.length === 1) {
      toast.error(
        "Cannot remove the only remaining item. The purchase order must have at least one item."
      )
      return
    }
    setFormData((prev) => ({
      ...prev,
      purchase_items: prev.purchase_items.filter((item) => item.id !== id),
    }))
    toast.info("Item removed from purchase order.")
  }

  const toggleReject = (index: number) => {
    const currentItem = formData.purchase_items[index]
    const isCurrentlyRejected = currentItem.rejected ?? false

    if (!isCurrentlyRejected && formData.purchase_items.length === 1) {
      toast.error(
        "Cannot reject the only remaining item. The purchase order must have at least one active item."
      )
      return
    }

    setFormData((prev) => {
      const newItems = [...prev.purchase_items]
      const current = newItems[index]
      const nowRejected = !current.rejected
      newItems[index] = {
        ...current,
        rejected: nowRejected,
        rejected_reason: nowRejected ? current.rejected_reason : "",
      }
      return { ...prev, purchase_items: newItems }
    })
  }

  const handleReset = () => {
    setFormData(originalForm)
    toast("Form reset to original values")
  }

  const formatCurrency = (v: number) =>
    new Intl.NumberFormat("en-PH", {
      style: "currency",
      currency: "PHP",
    }).format(v)

  const getInitials = (name: string) =>
    name
      .split(" ")
      .map((s) => s[0] || "")
      .slice(0, 2)
      .join("")
      .toUpperCase()

  const getAllRequestors = () => {
    const map = new Map<string, string>()
    purchaseOrder?.purchase_items?.forEach((pi) => {
      ;(pi.request_items || []).forEach((ri) => {
        const emp = ri.request?.employee
        if (emp && emp.id) {
          const name = [emp.f_name, emp.l_name].filter(Boolean).join(" ")
          map.set(emp.id, name)
        }
      })
    })
    return Array.from(map.values())
  }

  const requestors = getAllRequestors()
  const visibleRequestors = showAllRequestors
    ? requestors
    : requestors.slice(0, 3)
  const hasMoreRequestors = requestors.length > 3

  const isLastItem = formData.purchase_items.length === 1

  const params = useParams()
  const navigate = useNavigate()

  async function handleSubmit() {
    const invalidRejected = formData.purchase_items.some(
      (item) =>
        item.rejected &&
        (!item.rejected_reason || item.rejected_reason.trim() === "")
    )
    if (invalidRejected) {
      toast.error("Please provide a reason for all rejected items.")
      return
    }

    try {
      const response = await updatePO(params.id ?? "", formData)
      const apiPO: PurchaseOrder = response.data

      setPO(response.data)

      const newOriginalForm: UpdatePurchaseOrderRequest = {
        supplier_id: apiPO.supplier_id,
        sub_total: Number(apiPO.sub_total) || 0,
        total: Number(apiPO.total) || 0,
        tax_percentage: apiPO.tax_percentage || 0,
        tax_amount: Number(apiPO.tax_amount) || 0,
        mode_of_payment: apiPO.mode_of_payment || "",
        due_date: apiPO.due_date ? apiPO.due_date.split("T")[0] : "",
        purchase_items: (apiPO.purchase_items ?? []).map((item) => ({
          id: item.id,
          request_item_ids: (item?.request_items ?? []).map((ri) => ri.id),
          item_detail_id: item.item_detail_id,
          quantity: Number(item?.quantity) || 0,
          unit_price: Number(item?.unit_price) || 0,
          total: Number(item?.total) || 0,
          rejected: false,
          rejected_reason: "",
        })),
      }
      setFormData(newOriginalForm)

      toast.success(response.message)
    } catch (error) {
      const axiosError = error as AxiosError

      if (axiosError.response && axiosError.response.status >= 400) {
        toast.error(axiosError.response?.data?.message)
      }
    }
  }

  async function handleApprove() {
    try {
      const response = await approvePO(params.id ?? "", approvedData)

      toast.success(response.message)
      setOpenApproved(false)
      navigate("..", { replace: true, relative: "path" })
    } catch (error) {
      const axiosError = error as AxiosError

      if (axiosError.response) {
        if (axiosError.response?.status >= 400) {
          // eslint-disable-next-line @typescript-eslint/ban-ts-comment
          // @ts-expect-error
          toast.error(axiosError.response?.data?.message)
        }
      }
    }
  }

  async function handleDecline() {
    if (!declinedData.reason || declinedData.reason.trim() === "") {
      toast.error("Please provide a reason for declining.")
      return
    }

    try {
      const response = await declinePO(params.id ?? "", declinedData)

      toast.success(response.message)
      setOpenDeclined(false)
      navigate("..", { replace: true, relative: "path" })
    } catch (error) {
      const axiosError = error as AxiosError

      if (axiosError.response) {
        if (axiosError.response?.status >= 400) {
          // eslint-disable-next-line @typescript-eslint/ban-ts-comment
          // @ts-expect-error
          toast.error(axiosError.response?.data?.message)
        }
      }
    }
  }

  if (PO.status !== "pending") {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-gray-200 bg-gray-50/50 px-6 py-16 text-center dark:border-gray-700 dark:bg-gray-800/30">
        <div className="mb-5 rounded-full bg-blue-50 p-4 dark:bg-blue-900/20">
          <Lock
            className="h-12 w-12 text-blue-500 dark:text-blue-400"
            strokeWidth={1.5}
          />
        </div>
        <h3 className="mb-2 text-lg font-semibold text-gray-900 dark:text-white">
          Purchase Order Cannot Be Reviewed
        </h3>
        <p className="mb-6 text-sm text-gray-500 dark:text-gray-400">
          Only pending purchase orders can be reviewed. This order is currently{" "}
          <span className="font-medium capitalize">{purchaseOrder.status}</span>
          .
        </p>
        <Link to={".."} relative="path">
          <Button variant="outline" className="cursor-pointer">
            View Purchase Order
          </Button>
        </Link>
      </div>
    )
  }

  return (
    <div className={cn("space-y-6", className)}>
      {/* ─── Action Buttons ─── */}
      <div className="flex justify-end gap-4">
        <Button
          variant="outline"
          onClick={() => setOpenApproved(true)}
          disabled={hasChanges}
        >
          Approve
        </Button>
        <Button
          variant="destructive"
          onClick={() => setOpenDeclined(true)}
          disabled={hasChanges}
        >
          Decline
        </Button>
      </div>

      {/* ─── Approve Dialog ─── */}
      <Dialog open={openApproved} onOpenChange={setOpenApproved}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Approve Purchase Order</DialogTitle>
            <DialogDescription>
              Confirm approval of this purchase order. You may add optional
              remarks.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label htmlFor="approve-remarks">Remarks (Optional)</Label>
              <Textarea
                id="approve-remarks"
                placeholder="Add any remarks about this approval..."
                value={approvedData.remarks || ""}
                onChange={(e) =>
                  setApprovedData({ remarks: e.target.value || null })
                }
                rows={3}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpenApproved(false)}>
              Cancel
            </Button>
            <Button onClick={handleApprove}>Approve</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ─── Decline Dialog ─── */}
      <Dialog open={openDeclined} onOpenChange={setOpenDeclined}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Decline Purchase Order</DialogTitle>
            <DialogDescription>
              Confirm decline of this purchase order. Please provide a reason.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label htmlFor="decline-reason">
                Reason for Decline <span className="text-destructive">*</span>
              </Label>
              <Textarea
                id="decline-reason"
                placeholder="Please provide a reason for declining this purchase order..."
                value={declinedData.reason}
                onChange={(e) => setDeclinedData({ reason: e.target.value })}
                rows={3}
              />
              {!declinedData.reason && (
                <p className="text-sm text-destructive">Reason is required</p>
              )}
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpenDeclined(false)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleDecline}
              disabled={
                !declinedData.reason || declinedData.reason.trim() === ""
              }
            >
              Decline
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ─── Main Card ─── */}
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <CardTitle className="flex items-center gap-3 text-2xl">
                {purchaseOrder.po_number}
                <Badge variant="outline" className="capitalize">
                  {purchaseOrder.status}
                </Badge>
              </CardTitle>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                onClick={handleReset}
                disabled={!hasChanges}
              >
                <RefreshCw className="mr-2 h-4 w-4" />
                Reset
              </Button>
              <Button
                variant="default"
                onClick={handleSubmit}
                disabled={!hasChanges}
              >
                <Save className="mr-2 h-4 w-4" />
                Save
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {/* Supplier */}
            <div className="space-y-2">
              <Label className="text-xs font-medium text-muted-foreground">
                Supplier
              </Label>
              <div className="rounded-md border bg-muted/10 px-3 py-2">
                <div className="font-medium">
                  {purchaseOrder?.supplier?.name || "—"}
                </div>
                <div className="text-xs text-muted-foreground">
                  {purchaseOrder?.supplier?.contact_person || "—"} •{" "}
                  {purchaseOrder?.supplier?.contact_number || "—"}
                </div>
                <div className="mt-1 text-xs text-muted-foreground">
                  Created:{" "}
                  {purchaseOrder?.created_at
                    ? new Date(purchaseOrder.created_at).toLocaleDateString(
                        "en-US",
                        { year: "numeric", month: "short", day: "numeric" }
                      )
                    : "—"}
                </div>
              </div>
            </div>

            {/* Requestor */}
            <div className="space-y-2">
              <Label className="text-xs font-medium text-muted-foreground">
                Requestor
              </Label>
              <div className="rounded-md border bg-muted/10 px-3 py-2">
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
                          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-muted/50 text-[10px]">
                            {getInitials(r)}
                          </span>
                          <span className="wrap-break-word">{r}</span>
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
              </div>
            </div>

            {/* Tax & Payment */}
            <div className="space-y-2">
              <Label className="text-xs font-medium text-muted-foreground">
                Tax %
              </Label>
              <Input
                id="tax_percentage"
                type="number"
                step="0.01"
                min={0}
                max={100}
                value={formData.tax_percentage}
                onChange={(e) =>
                  updateHeader(
                    "tax_percentage",
                    parseFloat(e.target.value) || 0
                  )
                }
              />
              <Label className="text-xs font-medium text-muted-foreground">
                Payment Mode
              </Label>
              <Select
                value={
                  formData.mode_of_payment === "cod"
                    ? "COD"
                    : formData.mode_of_payment.charAt(0).toUpperCase() +
                      formData.mode_of_payment.slice(1).toLocaleLowerCase()
                }
                onValueChange={(val) => updateHeader("mode_of_payment", val)}
              >
                <SelectTrigger id="mode_of_payment" className="w-full">
                  <SelectValue placeholder="Select payment" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="cash">Cash</SelectItem>
                  <SelectItem value="credit">Credit</SelectItem>
                  <SelectItem value="cod">COD</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Due Date */}
            <div className="space-y-2">
              <Label className="text-xs font-medium text-muted-foreground">
                Due Date
              </Label>
              <Input
                id="due_date"
                type="date"
                value={formData.due_date}
                onChange={(e) => updateHeader("due_date", e.target.value)}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Items Table */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Purchase Items</CardTitle>
            <CardDescription>
              {formData.purchase_items.length} item
              {formData.purchase_items.length !== 1 ? "s" : ""} in this order
            </CardDescription>
          </div>
          <Badge variant="outline" className="text-sm">
            Total: {formatCurrency(formData.total)}
          </Badge>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader className="bg-muted/50">
                <TableRow>
                  <TableHead className="w-12.5">#</TableHead>
                  <TableHead>Item</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead className="w-25 text-right">Qty</TableHead>
                  <TableHead className="w-30 text-right">Unit Price</TableHead>
                  <TableHead className="w-30 text-right">Subtotal</TableHead>
                  <TableHead className="w-30 text-center">Reject</TableHead>
                  <TableHead className="w-12.5">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {formData.purchase_items.map((item, index) => {
                  const original = purchaseOrder?.purchase_items?.find(
                    (i) => i.id === item.id
                  )
                  const itemDetail = original?.item_detail
                  const isRejected = item.rejected ?? false
                  const subtotal = item.unit_price * item.quantity

                  const canReject = !isRejected && !(isLastItem && !isRejected)
                  const canDelete = !isLastItem

                  return (
                    <TableRow
                      key={item.id}
                      className={cn(
                        "transition-colors duration-150",
                        isRejected && "bg-red-50/60 dark:bg-red-950/20"
                      )}
                    >
                      <TableCell className="font-medium">{index + 1}</TableCell>

                      <TableCell>
                        <div className="font-medium">
                          {itemDetail?.item?.name || "—"}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {itemDetail?.item?.unit || ""}
                        </div>
                      </TableCell>

                      <TableCell className="max-w-xs wrap-break-word">
                        {itemDetail?.description || "—"}
                      </TableCell>

                      <TableCell className="text-right">
                        <Input
                          type="number"
                          step="0.01"
                          min={0}
                          value={item.quantity}
                          onChange={(e) =>
                            updateItem(
                              index,
                              "quantity",
                              parseFloat(e.target.value) || 0
                            )
                          }
                          disabled={isRejected}
                          className="w-full text-right"
                        />
                      </TableCell>

                      <TableCell className="text-right">
                        <Input
                          type="number"
                          step="0.01"
                          min={0}
                          value={item.unit_price}
                          onChange={(e) =>
                            updateItem(
                              index,
                              "unit_price",
                              parseFloat(e.target.value) || 0
                            )
                          }
                          disabled={isRejected}
                          className="w-full text-right"
                        />
                      </TableCell>

                      <TableCell className="text-right font-medium">
                        {isRejected ? (
                          <span className="text-muted-foreground line-through">
                            {formatCurrency(subtotal)}
                          </span>
                        ) : (
                          formatCurrency(subtotal)
                        )}
                      </TableCell>

                      <TableCell className="text-center">
                        <div className="flex flex-col items-center gap-1">
                          {!isRejected ? (
                            <Checkbox
                              disabled={!canReject}
                              onCheckedChange={() => toggleReject(index)}
                            />
                          ) : (
                            <Badge
                              variant="destructive"
                              className="text-[10px]"
                            >
                              Rejected
                            </Badge>
                          )}
                        </div>
                      </TableCell>

                      <TableCell>
                        {!isRejected ? (
                          <Button
                            variant="ghost"
                            size="icon"
                            className={cn(
                              "h-8 w-8",
                              canDelete
                                ? "text-muted-foreground hover:text-red-500"
                                : "cursor-not-allowed text-muted-foreground/30"
                            )}
                            onClick={() => canDelete && removeItem(item.id)}
                            disabled={!canDelete}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        ) : (
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-red-600"
                            onClick={() => toggleReject(index)}
                            title="Undo reject"
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  )
                })}
                {formData.purchase_items.length === 0 && (
                  <TableRow>
                    <TableCell
                      colSpan={8}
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
        <CardFooter className="flex flex-col items-end space-y-2 border-t pt-4">
          <div className="flex w-full max-w-xs flex-col space-y-1 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Subtotal</span>
              <span className="font-medium">
                {formatCurrency(formData.sub_total)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">
                Tax ({formData.tax_percentage}%)
              </span>
              <span className="font-medium">
                {formatCurrency(formData.tax_amount)}
              </span>
            </div>
            <Separator className="my-1" />
            <div className="flex justify-between text-base font-bold">
              <span>Total</span>
              <span>{formatCurrency(formData.total)}</span>
            </div>
          </div>
        </CardFooter>
      </Card>

      {formData.purchase_items.some((item) => item.rejected) && (
        <Card className="border-red-200 bg-red-50/50 dark:border-red-800 dark:bg-red-950/20">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-sm text-red-600 dark:text-red-400">
              <XCircle className="h-4 w-4" />
              Rejected Items
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {formData.purchase_items
              .filter((item) => item.rejected)
              .map((it) => {
                const idx = formData.purchase_items.findIndex(
                  (f) => f.id === it.id
                )
                const original = purchaseOrder?.purchase_items?.[idx]
                return (
                  <div
                    key={it.id}
                    className="flex flex-col gap-2 rounded-md border p-3"
                  >
                    <div className="flex items-center justify-between">
                      <div className="font-medium">
                        {original?.item_detail?.item?.name || `Item #${it.id}`}
                      </div>
                      <Badge variant="destructive" className="text-xs">
                        Rejected
                      </Badge>
                    </div>
                    <Input
                      placeholder="Reason for rejection"
                      value={it.rejected_reason || ""}
                      onChange={(e) =>
                        updateItem(idx, "rejected_reason", e.target.value)
                      }
                      className="w-full"
                    />
                  </div>
                )
              })}
          </CardContent>
        </Card>
      )}
    </div>
  )
}
