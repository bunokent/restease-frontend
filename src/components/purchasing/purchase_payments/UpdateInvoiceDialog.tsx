import { useMemo, useState } from "react"
import type { Dispatch, SetStateAction } from "react"
import type { AxiosError } from "axios"
import { toast } from "sonner"
import {
  AlertTriangle,
  CheckCircle2,
  FileText,
  Loader2,
  Trash2,
  Undo2,
  X,
  Upload,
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

import { updateInvoice } from "@/services/purchasing.service.ts"
import type { Invoice } from "@/types/purchasing.type.ts"
import { cn } from "@/lib/utils"

interface Props {
  open: boolean
  onOpenChange: Dispatch<SetStateAction<boolean>>
  invoice: Invoice
  onSuccess?: () => void
}

const money = (value: number | string | null) =>
  new Intl.NumberFormat("en-PH", {
    style: "currency",
    currency: "PHP",
  }).format(Number.isFinite(Number(value)) ? Number(value) : 0)

const number = (value: string | number | null) => {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : 0
}

const formatFileSize = (bytes: number) => {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

/**
 * Edits an existing invoice. The delivery items are read-only (they come
 * from the delivery that was already invoiced) but the tax, shipping and the
 * attached invoice file can be changed.
 */
const UpdateInvoiceDialog = ({
  open,
  onOpenChange,
  invoice,
  onSuccess,
}: Props) => {
  const [submitting, setSubmitting] = useState(false)
  const [errors, setErrors] = useState<Record<string, string[]> | null>(null)

  const [taxAmount, setTaxAmount] = useState(String(invoice.tax_amount ?? 0))
  const [shippingCost, setShippingCost] = useState(String(invoice.shipping_cost ?? 0))
  const [invoiceFile, setInvoiceFile] = useState<File | null>(null)
  const [removeExistingFile, setRemoveExistingFile] = useState(false)

  const delivery = invoice.delivery
  const items = useMemo(() => {
    return (delivery?.delivery_items?.map((di) => ({
      id: di.id,
      name: di.purchase_item?.item_detail?.item?.name ?? "Item",
      quantity: number(di.quantity),
      unit_price: number(di.purchase_item?.unit_price),
      total: number(di.quantity) * number(di.purchase_item?.unit_price),
    })) ?? []) as Array<{
      id: string
      name: string
      quantity: number
      unit_price: number
      total: number
    }>
  }, [delivery?.delivery_items])

  const subTotal = useMemo(
    () => items.reduce((sum, item) => sum + item.total, 0),
    [items]
  )
  const tax = number(taxAmount)
  const shipping = number(shippingCost)
  const total = subTotal + tax + shipping

  const isPaid = invoice.payment_status === "paid"

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()

    if (tax < 0 || shipping < 0) {
      setErrors({
        amount: ["Tax and shipping cannot be negative."],
      })
      return
    }

    setSubmitting(true)
    setErrors(null)

    try {
      const response = await updateInvoice(invoice.id, {
        tax_amount: tax,
        shipping_cost: shipping,
        invoice_file: invoiceFile ?? undefined,
        // Only ask the server to clear the copy when no replacement is picked.
        remove_invoice_file: removeExistingFile && !invoiceFile,
      })

      toast.success(response?.message ?? "Invoice updated successfully.")
      onOpenChange(false)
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
          "Failed to update the invoice."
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
      // A freshly picked file supersedes any pending removal.
      setRemoveExistingFile(false)
    }
    // Allow re-picking the same file after a removal.
    e.target.value = ""
  }

  function removeFile() {
    setInvoiceFile(null)
  }

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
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
                <FileText className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <DialogTitle className="truncate text-base leading-tight font-semibold">
                  Edit Invoice
                </DialogTitle>
                <DialogDescription className="mt-0.5 font-mono text-[11px] tracking-wider text-muted-foreground uppercase">
                  {invoice.invoice_number}
                </DialogDescription>
              </div>
            </div>

            {delivery?.delivery_number && (
              <Badge
                variant="outline"
                className="shrink-0 gap-1.5 rounded-full font-mono text-xs font-medium"
              >
                {delivery.delivery_number}
              </Badge>
            )}
          </div>
        </div>

        {/* ── Body ── */}
        <form
          id="update-invoice-form"
          onSubmit={handleSubmit}
          className="min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain px-6 py-5"
        >
          {/* Items Summary */}
          <section className="space-y-2">
            <h3 className="text-sm font-semibold">Billed Items</h3>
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
                        No items available.
                      </TableCell>
                    </TableRow>
                  ) : (
                    items.map((item) => (
                      <TableRow key={item.id}>
                        <TableCell className="pl-4 font-medium">
                          {item.name}
                        </TableCell>
                        <TableCell className="text-right text-sm tabular-nums text-muted-foreground">
                          {item.quantity}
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

          {/* Adjustments */}
          <section className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="tax_amount">Tax Amount (₱)</Label>
              <Input
                id="tax_amount"
                type="number"
                min="0"
                step="0.01"
                value={taxAmount}
                onChange={(e) => setTaxAmount(e.target.value)}
                disabled={submitting || isPaid}
                aria-invalid={!!errors?.tax_amount}
              />
              {errors?.tax_amount && (
                <p className="text-xs text-red-500">{errors.tax_amount[0]}</p>
              )}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="shipping_cost">Shipping Cost (₱)</Label>
              <Input
                id="shipping_cost"
                type="number"
                min="0"
                step="0.01"
                value={shippingCost}
                onChange={(e) => setShippingCost(e.target.value)}
                disabled={submitting || isPaid}
                aria-invalid={!!errors?.shipping_cost}
              />
              {errors?.shipping_cost && (
                <p className="text-xs text-red-500">
                  {errors.shipping_cost[0]}
                </p>
              )}
            </div>
          </section>

          {/* Invoice File Upload */}
          <section className="space-y-1.5">
            <Label>Invoice File</Label>
            <div className="rounded-xl border border-dashed p-4">
              {invoiceFile ? (
                /* A freshly picked file — uploaded when the form is saved. */
                <div className="flex items-center justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-2">
                    <FileText className="h-5 w-5 shrink-0 text-violet-500" />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">
                        {invoiceFile.name}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        New file · {formatFileSize(invoiceFile.size)}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={removeFile}
                    disabled={submitting || isPaid}
                    className="rounded-full p-1.5 text-muted-foreground hover:bg-muted"
                    aria-label="Cancel new file"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              ) : invoice.invoice_file_name && !removeExistingFile ? (
                /* The copy currently attached to the invoice. */
                <div className="flex items-center justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-2">
                    <FileText className="h-5 w-5 shrink-0 text-muted-foreground" />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">
                        {invoice.invoice_file_name}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Current file
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <label
                      className={cn(
                        "cursor-pointer rounded-md px-2 py-1 text-xs font-medium text-violet-600 hover:bg-violet-500/10 dark:text-violet-400",
                        (submitting || isPaid) &&
                          "pointer-events-none opacity-50"
                      )}
                    >
                      Replace
                      <Input
                        type="file"
                        accept=".pdf,.jpg,.jpeg,.png,.webp"
                        onChange={handleFileChange}
                        disabled={submitting || isPaid}
                        className="hidden"
                      />
                    </label>
                    <button
                      type="button"
                      onClick={() => setRemoveExistingFile(true)}
                      disabled={submitting || isPaid}
                      className="rounded-md p-1.5 text-destructive hover:bg-destructive/10"
                      aria-label="Remove current file"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ) : (
                /* Nothing attached, or the current file is pending removal. */
                <label className="flex cursor-pointer flex-col items-center gap-2">
                  <Upload className="h-6 w-6 text-muted-foreground" />
                  <span className="text-sm text-muted-foreground">
                    Click to upload invoice (PDF, JPG, PNG, WEBP, max 5 MB)
                  </span>
                  <Input
                    id="invoice_file"
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png,.webp"
                    onChange={handleFileChange}
                    disabled={submitting || isPaid}
                    className="hidden"
                  />
                </label>
              )}
            </div>

            {removeExistingFile && !invoiceFile && (
              <p className="flex flex-wrap items-center gap-1.5 text-xs text-amber-600 dark:text-amber-400">
                <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                The current file will be removed when you save.
                <button
                  type="button"
                  onClick={() => setRemoveExistingFile(false)}
                  disabled={submitting || isPaid}
                  className="inline-flex items-center gap-1 font-medium text-violet-600 hover:underline disabled:opacity-50 dark:text-violet-400"
                >
                  <Undo2 className="h-3 w-3" />
                  Undo
                </button>
              </p>
            )}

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
                <dt className="text-muted-foreground">Subtotal</dt>
                <dd className="font-mono tabular-nums">{money(subTotal)}</dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-muted-foreground">Tax</dt>
                <dd className="font-mono tabular-nums">{money(tax)}</dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-muted-foreground">Shipping</dt>
                <dd className="font-mono tabular-nums">{money(shipping)}</dd>
              </div>
              <div className="mt-1 flex items-center justify-between border-t pt-2 text-base font-semibold">
                <dt>Invoice total</dt>
                <dd className={cn("font-mono tabular-nums")}>
                  {money(total)}
                </dd>
              </div>
              {invoice.remaining_balance && (
                <div className="flex items-center justify-between">
                  <dt className="text-muted-foreground">Remaining balance</dt>
                  <dd className="font-mono tabular-nums">
                    {money(invoice.remaining_balance)}
                  </dd>
                </div>
              )}
            </dl>
          </section>
        </form>

        {/* ── Footer ── */}
        <div className="flex shrink-0 flex-col-reverse gap-2 border-t bg-background/95 px-6 py-4 backdrop-blur sm:flex-row sm:items-center sm:justify-between">
          {isPaid && (
            <span className="text-xs text-muted-foreground">
              Cannot edit paid invoices
            </span>
          )}
          <div className="flex flex-col-reverse gap-2 sm:flex-row">
            <Button
              type="button"
              variant="ghost"
              className="cursor-pointer"
              disabled={submitting}
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              form="update-invoice-form"
              disabled={submitting || isPaid}
              className="cursor-pointer bg-violet-600 text-white hover:bg-violet-700"
            >
              {submitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Saving…
                </>
              ) : (
                <>
                  <CheckCircle2 className="mr-2 h-4" />
                  Save Changes
                </>
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}

export default UpdateInvoiceDialog