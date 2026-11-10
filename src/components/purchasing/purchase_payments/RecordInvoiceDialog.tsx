import { useEffect, useMemo, useState } from "react"
import type { Dispatch, SetStateAction } from "react"
import type { AxiosError } from "axios"
import { toast } from "sonner"
import {
  AlertTriangle,
  CheckCircle2,
  FileText,
  Loader2,
  Package,
  Receipt,
  Truck,
  Users,
  Upload,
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table.tsx"

import {
  fetchInvoiceForm,
  recordInvoice,
} from "@/services/purchasing.service.ts"
import type { InvoiceForm } from "@/types/purchasing.type.ts"
import { cn } from "@/lib/utils"

interface Props {
  open: boolean
  setOpen: Dispatch<SetStateAction<boolean>>
  deliveryId: string
  onSuccess?: () => void
}

const money = (value: number) =>
  new Intl.NumberFormat("en-PH", {
    style: "currency",
    currency: "PHP",
  }).format(Number.isFinite(value) ? value : 0)

const number = (value: string) => {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : 0
}

const formatFileSize = (bytes: number) => {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

/**
 * Records the invoice for a single net 15 delivery. The quantities and unit
 * prices come straight from the delivery and are read-only, and the tax is
 * calculated automatically from them at the order's rate — only the shipping
 * adjustment and the uploaded copy are editable.
 */
const RecordInvoiceDialog = ({
  open,
  setOpen,
  deliveryId,
  onSuccess,
}: Props) => {
  const [form, setForm] = useState<InvoiceForm | null>(null)
  const [fetching, setFetching] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [errors, setErrors] = useState<Record<string, string[]> | null>(null)

  const [invoiceNumber, setInvoiceNumber] = useState("")
  const [shippingCost, setShippingCost] = useState("0")
  const [invoiceFile, setInvoiceFile] = useState<File | null>(null)

  useEffect(() => {
    if (!open || !deliveryId) return

    let active = true

    fetchInvoiceForm(deliveryId)
      .then((response) => {
        if (!active) return
        const data = (response?.data ?? null) as InvoiceForm | null

        if (!data) {
          toast.error("Failed to load the delivery invoice form.")
          return
        }

        setForm(data)
        setInvoiceNumber("")
        setShippingCost("0")
        setInvoiceFile(null)
        setErrors(null)
      })
      .catch(() => {
        if (active) toast.error("Failed to load the delivery invoice form.")
      })
      .finally(() => {
        if (active) setFetching(false)
      })

    return () => {
      active = false
    }
  }, [open, deliveryId])

  const delivery = form?.delivery ?? null
  const items = useMemo(() => form?.items ?? [], [form])

  const subTotal = useMemo(
    () => items.reduce((sum, item) => sum + item.total, 0),
    [items]
  )
  // Tax is automatic: the delivery's billed subtotal at the order's tax rate.
  // The delivery quantity may be short of the order, so a flat PO tax would not
  // match what is actually invoiced.
  const taxPercentage = delivery?.purchase_order?.tax_percentage ?? 0
  const tax = (subTotal * taxPercentage) / 100
  const shipping = number(shippingCost)
  const total = subTotal + tax + shipping

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!form) return

    if (!invoiceNumber.trim()) {
      setErrors({ invoice_number: ["The invoice number is required."] })
      return
    }

    if (shipping < 0) {
      setErrors({
        shipping_cost: ["Shipping cost cannot be negative."],
      })
      return
    }

    if (!invoiceFile) {
      setErrors({ invoice_file: ["An invoice copy upload is required."] })
      return
    }

    setSubmitting(true)
    setErrors(null)

    try {
      const response = await recordInvoice(deliveryId, {
        invoice_number: invoiceNumber.trim(),
        shipping_cost: shipping,
        invoice_file: invoiceFile,
      })

      toast.success(response?.message ?? "Invoice recorded successfully.")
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
            "Failed to record the invoice."
        )
      }
    } finally {
      setSubmitting(false)
    }
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (file) {
      setInvoiceFile(file)
    }
  }

  function removeFile() {
    setInvoiceFile(null)
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!submitting) setOpen(next)
      }}
    >
      <DialogContent className="flex max-h-[94vh] flex-col gap-0 overflow-hidden p-0 sm:max-w-3xl">
        {/* ── Hero header ── */}
        <div className="relative shrink-0 overflow-hidden border-b bg-gradient-to-br from-muted/60 via-background to-background px-6 pt-6 pb-5">
          <div
            aria-hidden
            className="pointer-events-none absolute -top-20 -right-16 h-44 w-44 rounded-full bg-violet-500 opacity-20 blur-3xl"
          />
          <div className="relative flex items-start justify-between gap-4 pr-8">
            <div className="flex min-w-0 items-start gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-violet-500/10 text-violet-600 dark:text-violet-400">
                <Receipt className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <DialogTitle className="truncate text-base leading-tight font-semibold">
                  Record Invoice
                </DialogTitle>
                <DialogDescription className="mt-0.5 font-mono text-[11px] tracking-wider text-muted-foreground uppercase">
                  {delivery?.delivery_number ?? "…"}
                </DialogDescription>
              </div>
            </div>

            {delivery?.purchase_order && (
              <Badge
                variant="outline"
                className="shrink-0 gap-1.5 rounded-full font-mono text-xs font-medium"
              >
                {delivery.purchase_order.po_number}
              </Badge>
            )}
          </div>
        </div>

        {/* ── Body ── */}
        <form
          id="record-invoice-form"
          onSubmit={handleSubmit}
          className="min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain px-6 py-5"
        >
          {fetching ? (
            <div className="flex items-center justify-center gap-2 py-16 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" />
              Loading delivery items…
            </div>
          ) : (
            <>
              <div className="flex items-start gap-2.5 rounded-xl border border-violet-500/20 bg-violet-500/5 p-3">
                <Users className="mt-0.5 h-4 w-4 shrink-0 text-violet-600 dark:text-violet-400" />
                <p className="text-xs leading-relaxed text-muted-foreground">
                  Supplier:{" "}
                  <span className="font-medium text-foreground">
                    {delivery?.supplier?.name ?? "—"}
                  </span>
                  {" · "}Quantities are taken from the delivery and cannot be
                  edited.
                </p>
              </div>

              {/* The invoice is immutable once saved — make that explicit up
                  front so the details are reviewed before submitting. */}
              <div className="flex items-start gap-2.5 rounded-xl border border-amber-500/30 bg-amber-500/5 p-3">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                <p className="text-xs leading-relaxed text-muted-foreground">
                  <span className="font-medium text-foreground">
                    Review carefully before recording.
                  </span>{" "}
                  An invoice cannot be edited once it is saved — the amounts and
                  the uploaded copy are final.
                </p>
              </div>

              {/* Items */}
              <section className="space-y-2">
                <h3 className="text-sm font-semibold">Delivered Items</h3>
                <div className="overflow-hidden rounded-xl border">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-muted/50 hover:bg-muted/50">
                        <TableHead className="pl-4">Item</TableHead>
                        <TableHead className="text-right">Quantity</TableHead>
                        <TableHead className="text-right">Unit price</TableHead>
                        <TableHead className="pr-4 text-right">Total</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {items.length === 0 ? (
                        <TableRow>
                          <TableCell
                            colSpan={4}
                            className="h-24 text-center text-sm text-muted-foreground"
                          >
                            This delivery has no items.
                          </TableCell>
                        </TableRow>
                      ) : (
                        items.map((item) => (
                          <TableRow key={item.id}>
                            <TableCell className="pl-4">
                              <div className="flex items-center gap-2">
                                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                                  <Package className="h-3.5 w-3.5" />
                                </span>
                                <div className="min-w-0">
                                  <p className="truncate text-sm font-medium">
                                    {item.name ?? "Item"}
                                  </p>
                                  {item.description && (
                                    <p className="truncate text-[11px] text-muted-foreground">
                                      {item.description}
                                    </p>
                                  )}
                                </div>
                              </div>
                            </TableCell>
                            <TableCell className="text-right text-sm tabular-nums text-muted-foreground">
                              {item.quantity}
                              {item.unit ? ` ${item.unit}` : ""}
                            </TableCell>
                            <TableCell className="text-right font-mono text-sm tabular-nums text-muted-foreground">
                              {money(item.unit_price)}
                            </TableCell>
                            <TableCell className="pr-4 text-right font-mono text-sm font-semibold tabular-nums">
                              {money(item.total)}
                            </TableCell>
                          </TableRow>
                        ))
                      )}
                    </TableBody>
                  </Table>
                </div>
              </section>

              {/* Invoice number */}
              <section className="space-y-1.5">
                <Label htmlFor="invoice_number">
                  Invoice Number{" "}
                  <span className="text-destructive" aria-hidden>
                    *
                  </span>
                </Label>
                <Input
                  id="invoice_number"
                  value={invoiceNumber}
                  onChange={(e) => setInvoiceNumber(e.target.value)}
                  placeholder="e.g. INV-2026-0001"
                  disabled={submitting}
                  aria-invalid={!!errors?.invoice_number}
                />
                <p className="text-xs text-muted-foreground">
                  Must be unique per supplier.
                </p>
                {errors?.invoice_number && (
                  <p className="text-xs text-red-500">
                    {errors.invoice_number[0]}
                  </p>
                )}
              </section>

              {/* Adjustments — tax is automatic from the delivered subtotal,
                  so only shipping is editable. */}
              <section className="space-y-1.5">
                <Label htmlFor="shipping_cost">Shipping Cost (₱)</Label>
                <Input
                  id="shipping_cost"
                  type="number"
                  min="0"
                  step="0.01"
                  value={shippingCost}
                  onChange={(e) => setShippingCost(e.target.value)}
                  disabled={submitting}
                  aria-invalid={!!errors?.shipping_cost}
                />
                <p className="text-xs text-muted-foreground">
                  Tax is calculated automatically at {taxPercentage}% of the
                  delivered subtotal.
                </p>
                {errors?.shipping_cost && (
                  <p className="text-xs text-red-500">
                    {errors.shipping_cost[0]}
                  </p>
                )}
              </section>

              {/* Invoice File Upload */}
              <section className="space-y-1.5">
                <Label htmlFor="invoice_file">
                  Invoice File{" "}
                  <span className="text-destructive" aria-hidden>
                    *
                  </span>
                </Label>
                <div className="rounded-xl border border-dashed p-4 text-center">
                  {invoiceFile ? (
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <FileText className="h-5 w-5 text-muted-foreground" />
                        <span className="text-sm font-medium">
                          {invoiceFile.name}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          ({formatFileSize(invoiceFile.size)})
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={removeFile}
                        disabled={submitting}
                        className="rounded-full p-1 hover:bg-muted"
                      >
                        <X className="h-4 w-4 text-muted-foreground" />
                      </button>
                    </div>
                  ) : (
                    <label className="flex cursor-pointer flex-col items-center gap-2">
                      <Upload className="h-6 w-6 text-muted-foreground" />
                      <span className="text-sm text-muted-foreground">
                        Click to upload invoice (required · PDF, JPG, PNG, WEBP,
                        max 5 MB)
                      </span>
                      <Input
                        id="invoice_file"
                        type="file"
                        accept=".pdf,.jpg,.jpeg,.png,.webp"
                        onChange={handleFileChange}
                        disabled={submitting}
                        className="hidden"
                      />
                    </label>
                  )}
                </div>
                {errors?.invoice_file && (
                  <p className="text-xs text-red-500">
                    {errors.invoice_file[0]}
                  </p>
                )}
              </section>

              {/* Summary */}
              <section className="rounded-xl border bg-muted/30 p-4">
                <dl className="space-y-1.5 text-sm">
                  <div className="flex items-center justify-between">
                    <dt className="flex items-center gap-1.5 text-muted-foreground">
                      <FileText className="h-3.5 w-3.5" />
                      Subtotal
                    </dt>
                    <dd className="font-mono tabular-nums">{money(subTotal)}</dd>
                  </div>
                  <div className="flex items-center justify-between">
                    <dt className="text-muted-foreground">
                      Tax{taxPercentage ? ` (${taxPercentage}%)` : ""}
                    </dt>
                    <dd className="font-mono tabular-nums">{money(tax)}</dd>
                  </div>
                  <div className="flex items-center justify-between">
                    <dt className="flex items-center gap-1.5 text-muted-foreground">
                      <Truck className="h-3.5 w-3.5" />
                      Shipping
                    </dt>
                    <dd className="font-mono tabular-nums">{money(shipping)}</dd>
                  </div>
                  <div className="mt-1 flex items-center justify-between border-t pt-2 text-base font-semibold">
                    <dt>Invoice total</dt>
                    <dd className={cn("font-mono tabular-nums")}>
                      {money(total)}
                    </dd>
                  </div>
                </dl>
                {errors?.amount && (
                  <p className="mt-2 text-xs text-red-500">{errors.amount[0]}</p>
                )}
              </section>
            </>
          )}
        </form>

        {/* ── Footer ── */}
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
              form="record-invoice-form"
              disabled={submitting || fetching}
              className="cursor-pointer bg-violet-600 text-white hover:bg-violet-700"
            >
              {submitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Recording…
                </>
              ) : (
                <>
                  <CheckCircle2 className="mr-2 h-4 w-4" />
                  Save Invoice
                </>
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}

export default RecordInvoiceDialog