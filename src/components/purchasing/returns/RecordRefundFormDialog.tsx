import { useEffect, useMemo, useState } from "react"
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Checkbox } from "@/components/ui/checkbox"
import { Badge } from "@/components/ui/badge"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  isOutsideDeliveryWindowDateInput,
  oneDayAgoLocalDateInput,
  todayLocalDateInput,
  toLocalDateInput,
} from "@/lib/datetime"
import {
  Building2,
  CheckCheck,
  FileText,
  Loader2,
  Package,
  Receipt,
  RotateCcw,
  Upload,
  Wallet,
  X,
} from "lucide-react"
import { toast } from "sonner"
import type { AxiosError } from "axios"
import { useRevalidator } from "react-router-dom"
import type {
  CreateRefundRequest,
  ReturnItem,
  ReturnSlip,
  UpdateRefundRequest,
} from "@/types/purchasing.type"
import {
  createReturnSlipRefund,
  fetchReturnSlip,
  updateReturnSlipRefund,
} from "@/services/purchasing.service"

interface Props {
  returnSlipID: ReturnSlip["id"]
  open: boolean
  onOpenChange: (open: boolean) => void
  preselectItemID?: string | null
}

interface RefundLine {
  returnItemID: string
  include: boolean
  refundedAmount: string
}

const isRefundResolution = (item: ReturnItem) =>
  (item.resolution ?? "").toLowerCase() === "refund"

const isRefunded = (item: ReturnItem) =>
  !!item.refunded_at ||
  (item.resolution_status ?? "").toLowerCase() === "resolved"

export function RecordRefundFormDialog({
  returnSlipID,
  open,
  onOpenChange,
  preselectItemID = null,
}: Props) {
  const [slip, setSlip] = useState<ReturnSlip | null>(null)
  const [lines, setLines] = useState<RefundLine[]>([])
  const [receiptNumber, setReceiptNumber] = useState("")
  const [receiptFile, setReceiptFile] = useState<File | null>(null)
  const [refundedAt, setRefundedAt] = useState("")
  const [errors, setErrors] = useState<Record<string, string[]> | null>(null)
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const revalidator = useRevalidator()

  useEffect(() => {
    if (!open) return

    let cancelled = false

    async function getSlip() {
      setLoading(true)
      setSlip(null)
      setLines([])
      setReceiptNumber("")
      setReceiptFile(null)
      setRefundedAt("")
      setErrors(null)

      try {
        const response = await fetchReturnSlip(returnSlipID)
        if (cancelled) return

        const loaded = response.data as ReturnSlip
        const candidates = (loaded.return_items ?? [])
          .filter((item) => {
            if (!isRefundResolution(item)) return false
            if (preselectItemID && item.id === preselectItemID) return true
            return !isRefunded(item)
          })
          .map((item) => ({
            returnItemID: item.id,
            include: preselectItemID
              ? item.id === preselectItemID
              : true,
            refundedAmount:
              preselectItemID === item.id && item.refunded_amount != null
                ? String(item.refunded_amount)
                : "",
          }))

        const preselected =
          preselectItemID
            ? loaded.return_items?.find((i) => i.id === preselectItemID)
            : null

        setSlip(loaded)
        setLines(candidates)
        if (preselected?.receipt_number) {
          setReceiptNumber(preselected.receipt_number)
        }
        if (preselected?.refunded_at) {
          setRefundedAt(toLocalDateInput(preselected.refunded_at))
        }
      } catch (error) {
        if (cancelled) return
        console.error(error)
        toast.error("Unable to load this return slip.")
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    getSlip()

    return () => {
      cancelled = true
    }
  }, [open, returnSlipID, preselectItemID])

  const candidates = useMemo(() => {
    const selected = new Set(
      lines.filter((line) => line.include).map((line) => line.returnItemID)
    )
    return (slip?.return_items ?? []).filter(
      (item) => {
        if (!isRefundResolution(item)) return false
        if (preselectItemID && item.id === preselectItemID) return true
        return !isRefunded(item)
      }
    ).map((item) => ({
      item,
      include: selected.has(item.id),
    }))
  }, [slip, lines, preselectItemID])

  const allSelected = candidates.length > 0 && candidates.every((c) => c.include)
  const selectedCount = candidates.filter((c) => c.include).length
  const totalAmount = candidates
    .filter((c) => c.include)
    .reduce(
      (sum, c) =>
        sum + (Number.parseFloat(lines.find((l) => l.returnItemID === c.item.id)?.refundedAmount ?? "0") || 0),
      0
    )

  const preselectedItem = preselectItemID
    ? candidates.find((c) => c.item.id === preselectItemID)?.item
    : null
  const editing = !!preselectedItem && isRefunded(preselectedItem)

  const updateLine = (returnItemID: string, patch: Partial<RefundLine>) =>
    setLines((previous) =>
      previous.map((line) =>
        line.returnItemID === returnItemID ? { ...line, ...patch } : line
      )
    )

  const formatCurrency = (value: number) =>
    new Intl.NumberFormat("en-PH", {
      style: "currency",
      currency: "PHP",
    }).format(value)

  const submit = async () => {
    if (!slip) return

    const selected = lines.filter((line) => line.include)
    const localErrors: Record<string, string[]> = {}

    if (!receiptNumber.trim()) {
      localErrors.receipt_number = ["Reference number is required."]
    }

    if (!editing && !receiptFile) {
      localErrors.receipt_file = ["A refund receipt upload is required."]
    }

    if (!selected.length) {
      localErrors.refund_items = ["Select at least one item to refund."]
    }

    if (refundedAt && isOutsideDeliveryWindowDateInput(refundedAt)) {
      localErrors.refunded_at = ["The refund date must be yesterday or today."]
    }

    selected.forEach((line) => {
      const amount = Number(line.refundedAmount)
      if (!line.refundedAmount || Number.isNaN(amount) || amount <= 0) {
        localErrors[`refund_items.${line.returnItemID}.refunded_amount`] = [
          "Enter a valid refund amount.",
        ]
      }
    })

    if (Object.keys(localErrors).length) {
      setErrors(localErrors)
      return
    }

    const payload: CreateRefundRequest | UpdateRefundRequest = {
      receipt_number: receiptNumber.trim(),
      receipt_file: receiptFile,
      refunded_at: refundedAt || null,
      refund_items: selected.map((line) => ({
        return_item_id: line.returnItemID,
        refunded_amount: Number(line.refundedAmount),
      })),
    }

    setSaving(true)
    try {
      const response = editing
        ? await updateReturnSlipRefund(slip.id, payload)
        : await createReturnSlipRefund(slip.id, payload)
      toast.success(response?.message ?? "Refund recorded successfully.")
      revalidator.revalidate()
      onOpenChange(false)
    } catch (error) {
      const axiosError = error as AxiosError<{
        errors?: Record<string, string[]>
        message?: string
      }>
      if (axiosError.response?.status === 422)
        setErrors(axiosError.response.data?.errors ?? null)
      else
        toast.error(
          axiosError.response?.data?.message ?? "Unable to record the refund."
        )
    } finally {
      setSaving(false)
    }
  }

  const lineError = (returnItemID: string) =>
    errors?.[`refund_items.${returnItemID}.refunded_amount`]?.[0]

  const canRender = !!slip && !loading

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[90vh] flex-col gap-0 overflow-hidden p-0 sm:max-w-3xl">
        {/* ─── Header ─── */}
        <DialogHeader className="relative shrink-0 border-b bg-gradient-to-b from-muted/60 to-muted/20 px-6 py-5 text-left">
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-emerald-600/10">
              <Wallet className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
            </div>
            <div className="min-w-0">
              <DialogTitle>{editing ? "Edit Refund" : "Record Refund"}</DialogTitle>
              <DialogDescription className="mt-1">
                {slip?.return_number ?? "Return Slip"} ·{" "}
                {slip?.delivery?.delivery_number ?? "Delivery"}
              </DialogDescription>
            </div>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <div className="flex items-center gap-3 rounded-md border bg-background/70 px-3 py-2">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-primary/10">
                <Building2 className="h-4 w-4 text-primary" />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] font-medium tracking-wider text-muted-foreground uppercase">
                  Supplier
                </p>
                <p className="truncate text-sm font-semibold">
                  {slip?.delivery?.purchase_order?.supplier?.name ?? "—"}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 rounded-md border bg-background/70 px-3 py-2">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-emerald-600/10">
                <Receipt className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] font-medium tracking-wider text-muted-foreground uppercase">
                  Reference Number
                </p>
                <Input
                  value={receiptNumber}
                  onChange={(event) => {
                    setErrors(null)
                    setReceiptNumber(event.target.value)
                  }}
                  placeholder="e.g. OR-2026-0001"
                  aria-invalid={!!errors?.receipt_number}
                  className="mt-0.5 h-8 font-mono text-sm"
                />
                {errors?.receipt_number && (
                  <p className="mt-1 text-xs text-destructive">
                    {errors.receipt_number[0]}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Refund receipt upload */}
          <div className="mt-3 space-y-1.5">
            <p className="text-[10px] font-medium tracking-wider text-muted-foreground uppercase">
              Refund Receipt{" "}
              {!editing && <span className="text-destructive">*</span>}
              {editing && (
                <span className="ml-1 font-normal normal-case">
                  (optional — keep the current one if none is chosen)
                </span>
              )}
            </p>
            <div className="rounded-xl border border-dashed p-3">
              {receiptFile ? (
                <div className="flex items-center justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-2">
                    <FileText className="h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">
                        {receiptFile.name}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {(receiptFile.size / 1024).toFixed(1)} KB
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setReceiptFile(null)}
                    className="rounded-full p-1.5 text-muted-foreground hover:bg-muted"
                    aria-label="Remove receipt"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <label className="flex cursor-pointer items-center justify-center gap-2 text-sm text-muted-foreground">
                  <Upload className="h-4 w-4" />
                  <span>
                    Click to upload refund receipt (PDF, JPG, PNG, WEBP · max 5
                    MB)
                  </span>
                  <input
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png,.webp"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0]
                      if (file) {
                        setErrors(null)
                        setReceiptFile(file)
                      }
                      e.target.value = ""
                    }}
                  />
                </label>
              )}
            </div>
            {errors?.receipt_file && (
              <p className="text-xs text-destructive">
                {errors.receipt_file[0]}
              </p>
            )}
          </div>

          {/* Refund date (optional) */}
          <div className="mt-3 space-y-1.5">
            <p className="text-[10px] font-medium tracking-wider text-muted-foreground uppercase">
              Refund Date{" "}
              <span className="ml-1 font-normal normal-case">(optional)</span>
            </p>
            <Input
              type="date"
              value={refundedAt}
              min={oneDayAgoLocalDateInput()}
              max={todayLocalDateInput()}
              onChange={(event) => {
                setErrors(null)
                setRefundedAt(event.target.value)
              }}
              aria-invalid={!!errors?.refunded_at}
              className="h-9"
            />
            {errors?.refunded_at && (
              <p className="text-xs text-destructive">
                {errors.refunded_at[0]}
              </p>
            )}
          </div>
        </DialogHeader>

        {/* ─── Body ─── */}
        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-6 py-5">
          {loading && (
            <div className="flex flex-col items-center justify-center gap-3 py-16 text-center">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
              <p className="text-sm text-muted-foreground">
                Loading return items…
              </p>
            </div>
          )}

          {!loading && !slip && (
            <div className="flex flex-col items-center justify-center gap-3 py-16 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted">
                <RotateCcw className="h-6 w-6 text-muted-foreground" />
              </div>
              <div className="space-y-1">
                <p className="text-sm font-semibold">
                  Unable to load return slip
                </p>
                <p className="max-w-sm text-xs text-muted-foreground">
                  Please close this dialog and try again.
                </p>
              </div>
            </div>
          )}

          {canRender && !candidates.length && (
            <div className="flex flex-col items-center justify-center gap-3 py-16 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-600/10">
                <CheckCheck className="h-6 w-6 text-emerald-600 dark:text-emerald-400" />
              </div>
              <div className="space-y-1">
                <p className="text-sm font-semibold">
                  {editing ? "No editable refund" : "No refundable items"}
                </p>
                <p className="max-w-sm text-xs text-muted-foreground">
                  {editing
                    ? "This item is not resolved for a refund."
                    : "All items on this return slip have already been refunded, or none are resolved for a refund."}
                </p>
              </div>
            </div>
          )}

          {canRender && candidates.length > 0 && (
            <div>
              <div className="mb-2 flex items-center justify-between">
                <p className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
                  Refundable Items
                </p>
                <div className="flex items-center gap-2">
                  <label
                    htmlFor="select-all-refund"
                    className="flex cursor-pointer items-center gap-1.5 text-xs font-medium text-muted-foreground"
                  >
                    <Checkbox
                      id="select-all-refund"
                      checked={allSelected}
                      onCheckedChange={(checked) =>
                        setLines((previous) =>
                          previous.map((line) => ({
                            ...line,
                            include: checked === true,
                          }))
                        )
                      }
                    />
                    Select all
                  </label>
                  <Badge
                    variant="secondary"
                    className="h-5 px-2 text-[10px] font-medium"
                  >
                    {selectedCount} selected
                  </Badge>
                </div>
              </div>

              <div className="overflow-x-auto rounded-xl border">
                <Table className="min-w-[640px]">
                  <TableHeader>
                    <TableRow className="bg-muted/40 hover:bg-muted/40">
                      <TableHead className="w-12" />
                      <TableHead>Item</TableHead>
                      <TableHead className="w-[90px] text-center">
                        Qty
                      </TableHead>
                      <TableHead className="w-[170px] text-right">
                        Refund Amount
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {candidates.map(({ item, include }) => {
                      const itemDetail =
                        item.delivery_item?.purchase_item?.item_detail
                      const name =
                        itemDetail?.item?.name ?? "Item"
                      const unit = itemDetail?.item?.unit
                      const amount = lines.find(
                        (line) => line.returnItemID === item.id
                      )?.refundedAmount
                      const amountError = lineError(item.id)

                      return (
                        <TableRow
                          key={item.id}
                          className="align-top"
                          data-state={include ? "selected" : undefined}
                        >
                          <TableCell className="py-3 text-center">
                            <Checkbox
                              checked={include}
                              onCheckedChange={(checked) =>
                                updateLine(item.id, {
                                  include: checked === true,
                                })
                              }
                            />
                          </TableCell>

                          <TableCell className="py-3">
                            <div className="flex items-start gap-2.5">
                              <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-muted">
                                <Package className="h-3.5 w-3.5 text-muted-foreground" />
                              </div>
                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <p className="text-sm leading-tight font-medium">
                                    {name}
                                  </p>
                                  {unit && (
                                    <Badge
                                      variant="secondary"
                                      className="h-5 px-1.5 text-[10px] font-medium"
                                    >
                                      {unit}
                                    </Badge>
                                  )}
                                </div>
                                <p className="mt-0.5 text-xs text-muted-foreground">
                                  {itemDetail?.description ?? "—"}
                                </p>
                              </div>
                            </div>
                          </TableCell>

                          <TableCell className="py-3 text-center font-mono text-sm text-muted-foreground tabular-nums">
                            {Number(item.quantity ?? 0)}
                          </TableCell>

                          <TableCell className="py-3">
                            <Input
                              type="number"
                              min={0}
                              step="0.01"
                              disabled={!include}
                              value={amount ?? ""}
                              onChange={(event) => {
                                setErrors(null)
                                updateLine(item.id, {
                                  refundedAmount: event.target.value,
                                })
                              }}
                              placeholder="0.00"
                              aria-invalid={!!amountError}
                              className="text-right font-mono"
                            />
                            {amountError && (
                              <p className="mt-1 text-xs text-destructive">
                                {amountError}
                              </p>
                            )}
                          </TableCell>
                        </TableRow>
                      )
                    })}
                  </TableBody>
                </Table>
              </div>

              {errors?.refund_items && (
                <div className="mt-3 rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2">
                  <p className="text-xs text-destructive">
                    {errors.refund_items[0]}
                  </p>
                </div>
              )}

              <div className="mt-4 flex items-center justify-between rounded-lg border bg-emerald-600/5 px-4 py-3">
                <div className="flex items-center gap-2">
                  <Wallet className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                  <span className="text-sm text-muted-foreground">
                    Total refund for {selectedCount}{" "}
                    {selectedCount === 1 ? "item" : "items"}
                  </span>
                </div>
                <p className="font-mono text-lg font-semibold text-emerald-700 tabular-nums dark:text-emerald-400">
                  {formatCurrency(totalAmount)}
                </p>
              </div>
            </div>
          )}
        </div>

        {/* ─── Footer ─── */}
        <DialogFooter className="shrink-0 border-t bg-muted/30 px-6 py-4">
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={saving}
          >
            Cancel
          </Button>
          <Button
            onClick={submit}
            disabled={saving || loading || !canRender || selectedCount === 0}
            className="gap-2 bg-emerald-600 text-white hover:bg-emerald-700"
          >
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            <Wallet className="h-4 w-4" />
            {saving
              ? "Saving..."
              : editing
                ? "Save Changes"
                : "Record Refund"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export default RecordRefundFormDialog