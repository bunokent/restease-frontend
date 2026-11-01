import { useEffect, useMemo, useState } from "react"
import type { Dispatch, SetStateAction } from "react"
import type { AxiosError } from "axios"
import { toast } from "sonner"
import {
  AlertCircle,
  CalendarIcon,
  CheckCircle2,
  CreditCard,
  FileText,
  Info,
  Loader2,
  Package,
  PhilippinePeso,
  Receipt,
  Upload,
  Users,
  Wallet,
  X,
} from "lucide-react"

import { Badge } from "@/components/ui/badge.tsx"
import { Button } from "@/components/ui/button.tsx"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog.tsx"
import { Input } from "@/components/ui/input.tsx"
import { Label } from "@/components/ui/label.tsx"
import { Textarea } from "@/components/ui/textarea.tsx"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table.tsx"
import { Checkbox } from "@/components/ui/checkbox.tsx"

import {
  fetchPurchasePaymentForm,
  recordPurchaseOrderPayment,
} from "@/services/purchasing.service.ts"
import type {
  PurchasePaymentForm,
  PurchasePaymentFormItem,
} from "@/types/purchasing.type.ts"
import { cn } from "@/lib/utils"

interface Props {
  open: boolean
  setOpen: Dispatch<SetStateAction<boolean>>
  purchaseOrderId: string
  onSuccess?: () => void
}

const today = () => new Date().toISOString().split("T")[0]

const money = (value: number) =>
  new Intl.NumberFormat("en-PH", {
    style: "currency",
    currency: "PHP",
  }).format(Number.isFinite(value) ? value : 0)

const number = (value: string) => {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : 0
}

// Units counted in whole numbers — a fractional quantity is meaningless for
// these, so the input and validation both enforce integers.
const DISCRETE_UNITS = ["piece", "box", "pack", "set", "roll", "sheet", "bundle"]
const isDiscreteUnit = (unit?: string | null) =>
  DISCRETE_UNITS.includes((unit ?? "").toLowerCase())

const formatFileSize = (bytes: number) => {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

function FieldFeedback({ error, hint }: { error?: string; hint?: string }) {
  return (
    <p
      className={cn(
        "min-h-[1.125rem] text-xs leading-[1.125rem] break-words",
        error ? "text-red-500" : "text-muted-foreground"
      )}
    >
      {error ?? hint ?? ""}
    </p>
  )
}

/**
 * Records a pay-on-purchase payment against a single order: pick the items
 * that were delivered, set the quantity (capped at the delivered quantity)
 * and unit cost, add the tax / shipping / discount adjustments, and attach the
 * receipt. The payment method follows the purchase order.
 */
const RecordPurchaseOrderPaymentDialog = ({
  open,
  setOpen,
  purchaseOrderId,
  onSuccess,
}: Props) => {
  const [form, setForm] = useState<PurchasePaymentForm | null>(null)
  // The dialog is only mounted while it is open, so it starts in the loading
  // state until the form request settles.
  const [fetching, setFetching] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [errors, setErrors] = useState<Record<string, string[]> | null>(null)

  const [selected, setSelected] = useState<Record<number, boolean>>({})
  const [quantities, setQuantities] = useState<Record<number, string>>({})
  const [unitCosts, setUnitCosts] = useState<Record<number, string>>({})

  const [tax, setTax] = useState("0")
  const [shipping, setShipping] = useState("0")
  const [discount, setDiscount] = useState("0")

  const [receiptNumber, setReceiptNumber] = useState("")
  const [receiptFile, setReceiptFile] = useState<File | null>(null)
  const [reference, setReference] = useState("")
  const [paidAt, setPaidAt] = useState(today())
  const [notes, setNotes] = useState("")

  // Load the order + items (with delivered quantities) whenever it opens.
  useEffect(() => {
    if (!open || !purchaseOrderId) return

    let active = true

    fetchPurchasePaymentForm(purchaseOrderId)
      .then((response) => {
        if (!active) return
        const data = (response?.data ?? null) as PurchasePaymentForm | null

        if (!data) {
          toast.error("Failed to load the purchase order payment form.")
          return
        }

        setForm(data)
        setSelected(
          Object.fromEntries(
            data.items.map((item) => [item.id, item.remaining_quantity > 0])
          )
        )
        setQuantities(
          Object.fromEntries(
            data.items.map((item) => [
              item.id,
              String(item.remaining_quantity || ""),
            ])
          )
        )
        setUnitCosts(
          Object.fromEntries(
            data.items.map((item) => [item.id, String(item.unit_price || "")])
          )
        )
        setTax("0")
        setShipping("0")
        setDiscount("0")
        setReceiptNumber("")
        setReceiptFile(null)
        setReference("")
        setPaidAt(today())
        setNotes("")
      })
      .catch(() => {
        if (active) toast.error("Failed to load the purchase order payment form.")
      })
      .finally(() => {
        if (active) setFetching(false)
      })

    return () => {
      active = false
    }
  }, [open, purchaseOrderId])

  const po = form?.purchase_order ?? null

  const rows = useMemo(
    () =>
      (form?.items ?? []).map((item) => {
        const checked = !!selected[item.id]
        const qty = number(quantities[item.id] ?? "")
        const unitCost = number(unitCosts[item.id] ?? "")
        return {
          item,
          checked,
          qty,
          unitCost,
          lineTotal: qty * unitCost,
          isDiscrete: isDiscreteUnit(item.unit),
        }
      }),
    [form, selected, quantities, unitCosts]
  )

  const selectedRows = rows.filter((row) => row.checked)

  // Server line errors are keyed by the order of the submitted lines, which is
  // the selected rows in table order.
  const lineIndexById = new Map<number, number>()
  selectedRows.forEach((row, index) => lineIndexById.set(row.item.id, index))

  const subtotal = selectedRows.reduce((sum, row) => sum + row.lineTotal, 0)
  const taxAmount = number(tax)
  const shippingCost = number(shipping)
  const discountAmount = number(discount)
  const total = subtotal + taxAmount + shippingCost - discountAmount
  const remainingBalance = po?.remaining_balance ?? 0
  const availableBalance = po?.available_balance ?? 0
  const noFunds = availableBalance <= 0
  const overRemaining = total > remainingBalance
  const overAvailable = total > availableBalance

  function toggleItem(item: PurchasePaymentFormItem, checked: boolean) {
    setSelected((prev) => ({ ...prev, [item.id]: checked }))
    if (checked) {
      setQuantities((prev) => ({
        ...prev,
        [item.id]: prev[item.id] || String(item.remaining_quantity || ""),
      }))
      setUnitCosts((prev) => ({
        ...prev,
        [item.id]: prev[item.id] || String(item.unit_price || ""),
      }))
    }
  }

  function validateLocally(): boolean {
    const localErrors: Record<string, string[]> = {}

    if (selectedRows.length === 0) {
      localErrors.lines = ["Select at least one item to pay for."]
    }

    selectedRows.forEach((row, index) => {
      if (row.isDiscrete && !Number.isInteger(row.qty)) {
        localErrors[`lines.${index}.quantity`] = [
          "This item is measured in whole units.",
        ]
      } else if (row.qty <= 0) {
        localErrors[`lines.${index}.quantity`] = [
          "Quantity must be greater than zero.",
        ]
      } else if (row.qty > row.item.remaining_quantity) {
        localErrors[`lines.${index}.quantity`] = [
          `Cannot exceed the remaining quantity of ${row.item.remaining_quantity}.`,
        ]
      }
      if (row.unitCost < 0) {
        localErrors[`lines.${index}.unit_cost`] = [
          "Unit cost cannot be negative.",
        ]
      }
    })

    if (!receiptNumber.trim()) {
      localErrors.receipt_number = ["The receipt number is required."]
    }
    if (!receiptFile) {
      localErrors.receipt_file = ["A receipt file is required."]
    }
    if (total <= 0) {
      localErrors.amount_paid = ["The payment total must be greater than zero."]
    } else if (noFunds) {
      localErrors.amount_paid = [
        "The linked cash disbursement has not been disbursed yet.",
      ]
    } else if (overAvailable) {
      localErrors.amount_paid = [
        `Cannot exceed the available disbursed balance of ${money(availableBalance)}.`,
      ]
    } else if (overRemaining) {
      localErrors.amount_paid = [
        `Cannot exceed the remaining balance of ${money(remainingBalance)}.`,
      ]
    }

    if (Object.keys(localErrors).length > 0) {
      setErrors(localErrors)
      return false
    }

    return true
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!form) return

    if (!validateLocally()) return

    setSubmitting(true)
    setErrors(null)

    try {
      const response = await recordPurchaseOrderPayment(purchaseOrderId, {
        tax_amount: taxAmount,
        shipping_cost: shippingCost,
        discount_amount: discountAmount,
        receipt_number: receiptNumber.trim(),
        receipt_file: receiptFile as File,
        reference_number: reference.trim() || null,
        notes: notes.trim() || null,
        paid_at: paidAt,
        lines: selectedRows.map((row) => ({
          purchase_item_id: row.item.id,
          quantity: row.qty,
          unit_cost: row.unitCost,
        })),
      })

      toast.success(response?.message ?? "Payment recorded successfully.")
      setOpen(false)
      onSuccess?.()
    } catch (error) {
      const axiosError = error as AxiosError
      if (
        axiosError.response?.status === 422 &&
        (axiosError.response?.data as { errors?: Record<string, string[]> })
          ?.errors
      ) {
        setErrors(
          (axiosError.response?.data as { errors: Record<string, string[]> })
            .errors
        )
      } else {
        toast.error(
          (axiosError.response?.data as { message?: string })?.message ??
            "Failed to record payment."
        )
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!submitting) setOpen(next)
      }}
    >
      <DialogContent className="flex max-h-[94vh] flex-col gap-0 overflow-hidden p-0 sm:max-w-3xl">
        {/* ── Hero header ─────────────────────────────────────── */}
        <div className="relative shrink-0 overflow-hidden border-b bg-gradient-to-br from-muted/60 via-background to-background px-6 pt-6 pb-5">
          <div
            aria-hidden
            className="pointer-events-none absolute -top-20 -right-16 h-44 w-44 rounded-full bg-blue-500 opacity-20 blur-3xl"
          />
          <div className="relative flex items-start justify-between gap-4 pr-8">
            <div className="flex min-w-0 items-start gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400">
                <PhilippinePeso className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <DialogTitle className="truncate text-base leading-tight font-semibold">
                  Record Payment
                </DialogTitle>
                <DialogDescription className="mt-0.5 font-mono text-[11px] tracking-wider text-muted-foreground uppercase">
                  {po?.po_number ?? "…"}
                </DialogDescription>
              </div>
            </div>

            {po && (
              <Badge
                variant="outline"
                className="shrink-0 gap-1.5 rounded-full text-xs font-medium capitalize"
              >
                <CreditCard className="h-3 w-3" />
                {po.payment_method}
              </Badge>
            )}
          </div>

          {/* Order summary strip */}
          <div className="relative mt-4 grid grid-cols-2 gap-px overflow-hidden rounded-xl border bg-border sm:grid-cols-4">
            <div className="bg-background p-3">
              <div className="flex items-center gap-1.5 text-[10px] font-medium tracking-wider text-muted-foreground uppercase">
                <Users className="h-3 w-3" />
                Supplier
              </div>
              <p className="mt-1 truncate text-sm font-semibold">
                {po?.supplier?.name ?? "—"}
              </p>
            </div>
            <div className="bg-background p-3">
              <div className="flex items-center gap-1.5 text-[10px] font-medium tracking-wider text-muted-foreground uppercase">
                <Receipt className="h-3 w-3" />
                Order total
              </div>
              <p className="mt-1 truncate font-mono text-sm font-semibold tabular-nums">
                {money(po?.total ?? 0)}
              </p>
            </div>
            <div className="bg-background p-3">
              <div className="flex items-center gap-1.5 text-[10px] font-medium tracking-wider text-muted-foreground uppercase">
                <PhilippinePeso className="h-3 w-3" />
                Remaining
              </div>
              <p className="mt-1 truncate font-mono text-sm font-semibold tabular-nums text-blue-600 dark:text-blue-400">
                {money(remainingBalance)}
              </p>
            </div>
            <div className="bg-background p-3">
              <div className="flex items-center gap-1.5 text-[10px] font-medium tracking-wider text-muted-foreground uppercase">
                <Wallet className="h-3 w-3" />
                Available
              </div>
              <p
                className={cn(
                  "mt-1 truncate font-mono text-sm font-semibold tabular-nums",
                  noFunds
                    ? "text-destructive"
                    : "text-emerald-600 dark:text-emerald-400"
                )}
              >
                {money(availableBalance)}
              </p>
            </div>
          </div>
        </div>

        {/* ── Body ────────────────────────────────────────────── */}
        <form
          id="record-po-payment-form"
          onSubmit={handleSubmit}
          className="min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain px-6 py-5"
        >
          {fetching ? (
            <div className="flex items-center justify-center gap-2 py-16 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" />
              Loading order items…
            </div>
          ) : (
            <>
              {noFunds && (
                <div className="flex items-start gap-2.5 rounded-xl border border-destructive/30 bg-destructive/5 p-3 text-destructive">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <p className="text-xs leading-relaxed">
                    The linked cash disbursement has not been disbursed yet, so
                    there are no funds to record a payment against.
                  </p>
                </div>
              )}

              {/* Items */}
              <section className="space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold">Items</h3>
                  <span className="text-xs text-muted-foreground">
                    {selectedRows.length} selected
                  </span>
                </div>

                <div className="overflow-hidden rounded-xl border">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-muted/50 hover:bg-muted/50">
                        <TableHead className="w-10 pl-4"></TableHead>
                        <TableHead>Item</TableHead>
                        <TableHead className="text-right">Remaining</TableHead>
                        <TableHead className="w-28 text-right">
                          Quantity
                        </TableHead>
                        <TableHead className="w-32 text-right">
                          Unit price
                        </TableHead>
                        <TableHead className="pr-4 text-right">Total</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {rows.length === 0 ? (
                        <TableRow>
                          <TableCell
                            colSpan={6}
                            className="h-24 text-center text-sm text-muted-foreground"
                          >
                            This purchase order has no items.
                          </TableCell>
                        </TableRow>
                      ) : (
                        rows.map((row) => {
                          const lineIndex = lineIndexById.get(row.item.id)
                          const rowError =
                            lineIndex === undefined
                              ? undefined
                              : errors?.[`lines.${lineIndex}.quantity`]?.[0]
                          return (
                            <TableRow
                              key={row.item.id}
                              className={cn(
                                "transition-colors",
                                row.checked && "bg-primary/[0.03]"
                              )}
                            >
                              <TableCell className="pl-4 align-top">
                                <Checkbox
                                  checked={row.checked}
                                  onCheckedChange={(value) =>
                                    toggleItem(row.item, !!value)
                                  }
                                  aria-label={`Include ${row.item.name ?? "item"}`}
                                />
                              </TableCell>
                              <TableCell className="align-top">
                                <div className="flex items-center gap-2">
                                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                                    <Package className="h-3.5 w-3.5" />
                                  </span>
                                  <div className="min-w-0">
                                    <p className="truncate text-sm font-medium">
                                      {row.item.name ?? "Item"}
                                    </p>
                                    {row.item.description && (
                                      <p className="truncate text-[11px] text-muted-foreground">
                                        {row.item.description}
                                      </p>
                                    )}
                                  </div>
                                </div>
                              </TableCell>
                              <TableCell className="align-top text-right text-sm tabular-nums text-muted-foreground">
                                {row.item.remaining_quantity}
                                {row.item.unit ? ` ${row.item.unit}` : ""}
                              </TableCell>
                              <TableCell className="align-top text-right">
                                <Input
                                  type="number"
                                  min={row.isDiscrete ? "1" : "0.01"}
                                  step={row.isDiscrete ? "1" : "0.01"}
                                  max={row.item.remaining_quantity}
                                  value={quantities[row.item.id] ?? ""}
                                  onChange={(e) =>
                                    setQuantities((prev) => ({
                                      ...prev,
                                      [row.item.id]: e.target.value,
                                    }))
                                  }
                                  disabled={!row.checked || submitting}
                                  aria-invalid={!!rowError}
                                  className={cn(
                                    "h-9 text-right tabular-nums",
                                    rowError &&
                                      "border-destructive focus-visible:ring-destructive/30"
                                  )}
                                />
                                {/*
                                 * Always reserve the feedback line's height so
                                 * showing an error never shifts the row.
                                 */}
                                <p
                                  className={cn(
                                    "mt-1 min-h-[0.875rem] text-right text-[10px] leading-[0.875rem] break-words",
                                    rowError
                                      ? "text-red-500"
                                      : "text-transparent"
                                  )}
                                >
                                  {rowError ?? "\u00A0"}
                                </p>
                              </TableCell>
                              <TableCell className="align-top text-right">
                                <Input
                                  type="number"
                                  min="0"
                                  step="0.01"
                                  value={unitCosts[row.item.id] ?? ""}
                                  onChange={(e) =>
                                    setUnitCosts((prev) => ({
                                      ...prev,
                                      [row.item.id]: e.target.value,
                                    }))
                                  }
                                  disabled={!row.checked || submitting}
                                  className="h-9 text-right tabular-nums"
                                />
                                <p className="mt-1 min-h-[0.875rem] text-[10px] leading-[0.875rem] text-transparent">
                                  {"\u00A0"}
                                </p>
                              </TableCell>
                              <TableCell className="align-top pr-4 text-right font-mono text-sm font-semibold tabular-nums">
                                {money(row.checked ? row.lineTotal : 0)}
                              </TableCell>
                            </TableRow>
                          )
                        })
                      )}
                    </TableBody>
                  </Table>
                </div>

                {errors?.lines && (
                  <p className="text-xs text-red-500">{errors.lines[0]}</p>
                )}
                <FieldFeedback hint="Quantities are capped at what has been delivered (net of returns)." />
              </section>

              {/* Adjustments */}
              <section className="grid gap-4 sm:grid-cols-3">
                <div className="space-y-1.5">
                  <Label htmlFor="tax_amount">Tax amount (₱)</Label>
                  <Input
                    id="tax_amount"
                    type="number"
                    min="0"
                    step="0.01"
                    value={tax}
                    onChange={(e) => setTax(e.target.value)}
                    disabled={submitting}
                    className="text-right tabular-nums"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="shipping_cost">Shipping cost (₱)</Label>
                  <Input
                    id="shipping_cost"
                    type="number"
                    min="0"
                    step="0.01"
                    value={shipping}
                    onChange={(e) => setShipping(e.target.value)}
                    disabled={submitting}
                    className="text-right tabular-nums"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="discount_amount">Discount (₱)</Label>
                  <Input
                    id="discount_amount"
                    type="number"
                    min="0"
                    step="0.01"
                    value={discount}
                    onChange={(e) => setDiscount(e.target.value)}
                    disabled={submitting}
                    className="text-right tabular-nums"
                  />
                </div>
              </section>

              {/* Summary */}
              <section className="rounded-xl border bg-muted/30 p-4">
                <dl className="space-y-1.5 text-sm">
                  <div className="flex items-center justify-between">
                    <dt className="text-muted-foreground">Subtotal</dt>
                    <dd className="font-mono tabular-nums">{money(subtotal)}</dd>
                  </div>
                  <div className="flex items-center justify-between">
                    <dt className="text-muted-foreground">Tax</dt>
                    <dd className="font-mono tabular-nums">
                      {money(taxAmount)}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between">
                    <dt className="text-muted-foreground">Shipping</dt>
                    <dd className="font-mono tabular-nums">
                      {money(shippingCost)}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between">
                    <dt className="text-muted-foreground">Discount</dt>
                    <dd className="font-mono tabular-nums text-destructive">
                      −{money(discountAmount)}
                    </dd>
                  </div>
                  <div className="mt-1 flex items-center justify-between border-t pt-2 text-base font-semibold">
                    <dt>Total to pay</dt>
                    <dd
                      className={cn(
                        "font-mono tabular-nums",
                        overRemaining && "text-destructive"
                      )}
                    >
                      {money(total)}
                    </dd>
                  </div>
                </dl>
                {errors?.amount_paid && (
                  <p className="mt-2 text-xs text-red-500">
                    {errors.amount_paid[0]}
                  </p>
                )}
              </section>

              {/* Receipt + meta */}
              <section className="space-y-4">
                <div className="flex items-start gap-2.5 rounded-xl border border-primary/15 bg-primary/5 p-3">
                  <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    The payment follows the order's method —{" "}
                    <span className="font-medium capitalize">
                      {po?.payment_method}
                    </span>
                    .
                  </p>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="receipt_number">
                      Receipt number <span className="text-destructive">*</span>
                    </Label>
                    <Input
                      id="receipt_number"
                      value={receiptNumber}
                      onChange={(e) => setReceiptNumber(e.target.value)}
                      disabled={submitting}
                      placeholder="e.g. OR-2026-0001"
                      aria-invalid={!!errors?.receipt_number}
                    />
                    <FieldFeedback error={errors?.receipt_number?.[0]} />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="paid_at">
                      Payment date <span className="text-destructive">*</span>
                    </Label>
                    <div className="relative">
                      <CalendarIcon className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                      <Input
                        id="paid_at"
                        type="date"
                        value={paidAt}
                        onChange={(e) => setPaidAt(e.target.value)}
                        disabled={submitting}
                        className="pl-10"
                      />
                    </div>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label>
                    Receipt file <span className="text-destructive">*</span>
                  </Label>
                  {receiptFile ? (
                    <div className="flex items-center gap-3 rounded-xl border bg-card p-3">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                        <FileText className="h-4 w-4" />
                      </span>
                      <div className="flex min-w-0 flex-1 flex-col">
                        <span className="truncate text-sm font-medium">
                          {receiptFile.name}
                        </span>
                        <span className="text-[11px] text-muted-foreground">
                          {formatFileSize(receiptFile.size)}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setReceiptFile(null)}
                        disabled={submitting}
                        aria-label="Remove receipt"
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive disabled:pointer-events-none disabled:opacity-50"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  ) : (
                    <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-dashed border-border/80 bg-muted/30 p-3.5 transition-colors hover:border-primary/40 hover:bg-muted/50">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-background text-muted-foreground">
                        <Upload className="h-4 w-4" />
                      </span>
                      <div className="flex min-w-0 flex-1 flex-col">
                        <span className="text-sm font-medium">
                          Upload the receipt
                        </span>
                        <span className="text-[11px] text-muted-foreground">
                          PDF, JPG, JPEG, PNG · up to 5MB
                        </span>
                      </div>
                      <input
                        type="file"
                        accept=".pdf,.jpg,.jpeg,.png"
                        className="sr-only"
                        onChange={(e) =>
                          setReceiptFile(e.target.files?.[0] ?? null)
                        }
                        disabled={submitting}
                      />
                    </label>
                  )}
                  <FieldFeedback error={errors?.receipt_file?.[0]} />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="reference_number">
                    Reference number / bank details
                  </Label>
                  <Input
                    id="reference_number"
                    value={reference}
                    onChange={(e) => setReference(e.target.value)}
                    disabled={submitting}
                    placeholder="Optional — cheque no., transaction ref."
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="notes">Notes / Remarks</Label>
                  <Textarea
                    id="notes"
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    disabled={submitting}
                    placeholder="Optional notes regarding this payment..."
                  />
                </div>
              </section>
            </>
          )}
        </form>

        {/* ── Footer ──────────────────────────────────────────── */}
        <div className="flex shrink-0 flex-col-reverse gap-2 border-t bg-background/95 px-6 py-4 backdrop-blur sm:flex-row sm:items-center sm:justify-between">
          <span className="text-sm text-muted-foreground">
            Total:{" "}
            <span className="font-mono font-semibold text-foreground tabular-nums">
              {money(total)}
            </span>
          </span>
          <div className="flex flex-col-reverse gap-2 sm:flex-row">
            <Button
              type="button"
              variant="ghost"
              className="cursor-pointer"
              disabled={submitting}
              onClick={() => setOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              form="record-po-payment-form"
              disabled={submitting || fetching || noFunds}
              className="cursor-pointer bg-blue-600 text-white hover:bg-blue-700"
            >
              {submitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Recording…
                </>
              ) : (
                <>
                  <CheckCircle2 className="mr-2 h-4 w-4" />
                  Save Payment
                </>
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}

export default RecordPurchaseOrderPaymentDialog
