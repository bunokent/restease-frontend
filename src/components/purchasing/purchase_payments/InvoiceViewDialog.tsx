import { useCallback, useEffect, useState } from "react"
import {
  Building2,
  CalendarIcon,
  CheckCircle2,
  ExternalLink,
  FileText,
  Hash,
  Loader2,
  Package,
  Pencil,
  Receipt,
  Truck,
  User,
} from "lucide-react"

import { Badge } from "@/components/ui/badge.tsx"
import { Button } from "@/components/ui/button.tsx"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog.tsx"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table.tsx"

import { fetchInvoice } from "@/services/purchasing.service.ts"
import type { Invoice } from "@/types/purchasing.type.ts"
import { cn } from "@/lib/utils"
import { format } from "date-fns"

import InvoiceUpdates from "./InvoiceUpdates"
import UpdateInvoiceDialog from "./UpdateInvoiceDialog"

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  invoiceId: string | null
  onSuccess?: () => void
}

const money = (value?: string | number | null) =>
  new Intl.NumberFormat("en-PH", {
    style: "currency",
    currency: "PHP",
  }).format(Number(value ?? 0) || 0)

const fmtDate = (value?: string | null) => {
  if (!value) return "—"
  try {
    return format(new Date(value), "MMM d, yyyy")
  } catch {
    return value
  }
}

const statusClasses: Record<string, string> = {
  paid: "border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
  ongoing:
    "border-blue-500/30 bg-blue-500/10 text-blue-600 dark:text-blue-400",
  pending:
    "border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400",
}

function Row({
  label,
  value,
  icon: Icon,
}: {
  label: string
  value: React.ReactNode
  icon?: React.ComponentType<{ className?: string }>
}) {
  return (
    <div className="flex items-center justify-between gap-4 py-2.5">
      <span className="flex shrink-0 items-center gap-2 text-xs font-medium text-muted-foreground">
        {Icon && <Icon className="h-3.5 w-3.5" />}
        {label}
      </span>
      <span className="flex min-w-0 items-center gap-1.5 text-right text-sm font-medium text-foreground">
        <span className="break-words">{value}</span>
      </span>
    </div>
  )
}

/**
 * Read-only view of a credit invoice: the delivery it bills, the itemised
 * lines, the charge breakdown and its payment state. Includes edit button,
 * invoice file preview, recorded-by info and a collapsible update history.
 */
const InvoiceViewDialog = ({
  open,
  onOpenChange,
  invoiceId,
  onSuccess,
}: Props) => {
  const [invoice, setInvoice] = useState<Invoice | null>(null)
  const [loading, setLoading] = useState(true)
  const [editingInvoice, setEditingInvoice] = useState<Invoice | null>(null)

  // Re-fetch the invoice detail. Reused by the effect below and after an edit
  // so the view reflects the changes without being closed and reopened.
  const loadInvoice = useCallback(async () => {
    if (!invoiceId) return
    try {
      const response = await fetchInvoice(invoiceId)
      setInvoice((response?.data ?? null) as Invoice | null)
    } catch {
      setInvoice(null)
    }
  }, [invoiceId])

  useEffect(() => {
    if (!open || !invoiceId) return

    setLoading(true)
    void loadInvoice().finally(() => setLoading(false))
  }, [open, invoiceId, loadInvoice])

  const deliveryItems = invoice?.delivery?.delivery_items ?? []
  const status = invoice?.payment_status ?? "pending"
  const isPaid = status === "paid"
  const canEdit = !isPaid

  const recordedByName = invoice?.recorded_by
    ? [invoice.recorded_by.f_name, invoice.recorded_by.l_name]
        .filter(Boolean)
        .join(" ")
    : null

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="flex max-h-[92vh] flex-col gap-0 overflow-hidden p-0 sm:max-w-2xl">
          {/* ── Hero banner ── */}
          <div className="relative shrink-0 overflow-hidden border-b bg-gradient-to-br from-muted/60 via-background to-background px-6 pt-6 pb-5">
            {/* Diagonal PAID ribbon */}
            {isPaid && (
              <div className="pointer-events-none absolute top-[18px] -right-[52px] z-20 w-[200px] rotate-45 bg-emerald-600 py-1.5 text-center text-[11px] font-extrabold tracking-[0.25em] text-white uppercase shadow-lg">
                Paid
              </div>
            )}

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
                    Invoice
                  </DialogTitle>
                  <DialogDescription className="mt-0.5 font-mono text-[11px] tracking-wider text-muted-foreground uppercase">
                    {invoice?.invoice_number ?? "…"}
                  </DialogDescription>
                </div>
              </div>

              {invoice && !isPaid && (
                <Badge
                  variant="outline"
                  className={cn(
                    "shrink-0 gap-1.5 rounded-full text-xs font-medium capitalize",
                    statusClasses[status]
                  )}
                >
                  <CheckCircle2 className="h-3 w-3" />
                  {status}
                </Badge>
              )}
            </div>

            {/* Amount hero */}
            <div className="relative mt-4 rounded-xl border bg-background/70 p-4">
              <p className="text-[10px] font-medium tracking-wider text-muted-foreground uppercase">
                Invoice total
              </p>
              <p className="mt-1 font-mono text-3xl font-bold tracking-tight tabular-nums">
                {money(invoice?.total)}
              </p>
              {invoice?.delivery?.purchase_order?.supplier?.name && (
                <p className="mt-1.5 truncate text-sm text-muted-foreground">
                  {invoice.delivery.purchase_order.supplier.name}
                </p>
              )}
            </div>
          </div>

          {/* ── Body ── */}
          <div className="min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain px-6 py-5">
            {loading ? (
              <div className="flex items-center justify-center gap-2 py-16 text-sm text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" />
                Loading invoice…
              </div>
            ) : !invoice ? (
              <p className="py-16 text-center text-sm text-muted-foreground">
                Invoice not found.
              </p>
            ) : (
              <>
                {/* Meta */}
                <section className="rounded-xl border bg-card px-4">
                  <Row
                    label="Purchase order"
                    value={invoice.delivery?.purchase_order?.po_number ?? "—"}
                    icon={Hash}
                  />
                  <Row
                    label="Delivery"
                    value={invoice.delivery?.delivery_number ?? "—"}
                    icon={Truck}
                  />
                  <Row
                    label="Supplier"
                    value={invoice.delivery?.purchase_order?.supplier?.name ?? "—"}
                    icon={Building2}
                  />
                  <Row
                    label="Issued"
                    value={fmtDate(invoice.created_at)}
                    icon={CalendarIcon}
                  />
                  <Row
                    label="Recorded by"
                    value={recordedByName ?? "—"}
                    icon={User}
                  />
                  {invoice.invoice_file_name && (
                    <Row
                      label="Invoice file"
                      value={
                        <Button
                          variant="link"
                          asChild
                          className="p-0 font-mono text-sm"
                        >
                          <a
                            href={invoice.invoice_file_url}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            {invoice.invoice_file_name}
                            <ExternalLink className="ml-1 h-3 w-3 inline" />
                          </a>
                        </Button>
                      }
                    />
                  )}
                  {invoice.paid_at && (
                    <Row
                      label="Paid on"
                      value={fmtDate(invoice.paid_at)}
                      icon={CheckCircle2}
                    />
                  )}
                  <Row
                    label="Payment batch"
                    value={invoice.payment_batch?.code ?? "—"}
                    icon={FileText}
                  />
                </section>

                {/* Items */}
                {deliveryItems.length > 0 && (
                  <section className="space-y-2">
                    <h3 className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                      Items billed
                    </h3>
                    <div className="overflow-hidden rounded-xl border">
                      <Table>
                        <TableHeader>
                          <TableRow className="bg-muted/50 hover:bg-muted/50">
                            <TableHead className="pl-4">Item</TableHead>
                            <TableHead className="text-right">Quantity</TableHead>
                            <TableHead className="pr-4 text-right">Total</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {deliveryItems.map((item) => {
                            const purchaseItem = item.purchase_item
                            const unitPrice = Number(purchaseItem?.unit_price ?? 0)
                            const quantity = Number(item.quantity ?? 0)
                            return (
                              <TableRow key={item.id}>
                                <TableCell className="pl-4">
                                  <div className="flex items-center gap-2">
                                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                                      <Package className="h-3.5 w-3.5" />
                                    </span>
                                    <p className="truncate text-sm font-medium">
                                      {purchaseItem?.item_detail?.item?.name ??
                                        "Item"}
                                    </p>
                                  </div>
                                </TableCell>
                                <TableCell className="text-right text-sm tabular-nums text-muted-foreground">
                                  {quantity}
                                </TableCell>
                                <TableCell className="pr-4 text-right font-mono text-sm font-semibold tabular-nums">
                                  {money(quantity * unitPrice)}
                                </TableCell>
                              </TableRow>
                            )
                          })}
                        </TableBody>
                      </Table>
                    </div>
                  </section>
                )}

                {/* Charges */}
                <section className="rounded-xl border bg-muted/30 p-4">
                  <dl className="space-y-1.5 text-sm">
                    <div className="flex items-center justify-between">
                      <dt className="text-muted-foreground">Subtotal</dt>
                      <dd className="font-mono tabular-nums">
                        {money(invoice.sub_total)}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between">
                      <dt className="text-muted-foreground">Tax</dt>
                      <dd className="font-mono tabular-nums">
                        {money(invoice.tax_amount)}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between">
                      <dt className="text-muted-foreground">Shipping</dt>
                      <dd className="font-mono tabular-nums">
                        {money(invoice.shipping_cost)}
                      </dd>
                    </div>
                    <div className="mt-1 flex items-center justify-between border-t pt-2 text-base font-semibold">
                      <dt>Total</dt>
                      <dd className="font-mono tabular-nums">
                        {money(invoice.total)}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <dt className="text-muted-foreground">Remaining balance</dt>
                      <dd className="font-mono tabular-nums text-blue-600 dark:text-blue-400">
                        {money(invoice.remaining_balance)}
                      </dd>
                    </div>
                  </dl>
                </section>

                {/* Update History */}
                <InvoiceUpdates updates={invoice.updates} />
              </>
            )}
          </div>

          {/* ── Footer ── */}
          <div className="flex shrink-0 items-center justify-end gap-2 border-t bg-muted/30 px-6 py-3.5">
            {canEdit && (
              <Button
                variant="ghost"
                className="cursor-pointer"
                onClick={() => {
                  setEditingInvoice(invoice)
                }}
              >
                <Pencil className="mr-2 h-4 w-4" />
                Edit
              </Button>
            )}
            <Button
              variant="outline"
              className="w-full cursor-pointer sm:w-auto"
              onClick={() => onOpenChange(false)}
            >
              Close
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Edit Dialog */}
      {editingInvoice && (
        <UpdateInvoiceDialog
          open={editingInvoice === invoice}
          onOpenChange={(open) => {
            if (!open) setEditingInvoice(null)
            else setEditingInvoice(invoice)
          }}
          invoice={editingInvoice}
          onSuccess={() => {
            setEditingInvoice(null)
            // Refresh this dialog with the saved values, then revalidate the
            // parent page's loader so the list reflects the change too.
            void loadInvoice()
            onSuccess?.()
          }}
        />
      )}
    </>
  )
}

export default InvoiceViewDialog