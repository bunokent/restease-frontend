import { useState } from "react"
import {
  Banknote,
  CalendarIcon,
  CreditCard,
  Eye,
  FileText,
  Hash,
  Package,
  Percent,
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

import DocumentPreviewDialog from "@/components/requisition/DocumentPreviewDialog.tsx"
import type { PaymentPurchase } from "@/types/purchasing.type.ts"
import { format } from "date-fns"

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  payment: PaymentPurchase | null
  poNumber?: string | null
  supplierName?: string | null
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
 * Read-only view of a recorded purchase payment: the header (amount, method,
 * receipt), the itemised lines it covers, and the charges breakdown. Styled
 * like the purchase-order details hero so both pages feel consistent.
 */
const PurchasePaymentViewDialog = ({
  open,
  onOpenChange,
  payment,
  poNumber,
  supplierName,
}: Props) => {
  const [previewOpen, setPreviewOpen] = useState(false)

  if (!payment) return null

  const lines = payment.lines ?? []
  const subtotal = lines.reduce((sum, line) => sum + Number(line.total ?? 0), 0)
  const tax = Number(payment.tax_amount ?? 0)
  const shipping = Number(payment.shipping_cost ?? 0)
  const discount = Number(payment.discount_amount ?? 0)
  const hasAdjustments = tax > 0 || shipping > 0 || discount > 0
  const recordedByName = payment.recorded_by
    ? [payment.recorded_by.f_name, payment.recorded_by.l_name]
        .filter(Boolean)
        .join(" ")
    : "—"

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="flex max-h-[92vh] flex-col gap-0 overflow-hidden p-0 sm:max-w-2xl">
          {/* ── Hero banner ─────────────────────────────────────── */}
          <div className="relative overflow-hidden border-b bg-gradient-to-br from-muted/60 via-background to-background px-6 pt-6 pb-5">
            <div
              aria-hidden
              className="pointer-events-none absolute -top-20 -right-16 h-44 w-44 rounded-full bg-emerald-500 opacity-20 blur-3xl"
            />
            <div className="relative flex items-start justify-between gap-4 pr-8">
              <div className="flex min-w-0 items-start gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                  <Banknote className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <DialogTitle className="truncate text-base leading-tight font-semibold">
                    Payment Record
                  </DialogTitle>
                  <DialogDescription className="mt-0.5 font-mono text-[11px] tracking-wider text-muted-foreground uppercase">
                    {poNumber ?? payment.purchase_order_id ?? "—"}
                  </DialogDescription>
                </div>
              </div>

              <Badge
                variant="outline"
                className="shrink-0 gap-1.5 rounded-full text-xs font-medium capitalize"
              >
                <CreditCard className="h-3 w-3" />
                {payment.payment_method}
              </Badge>
            </div>

            {/* Amount hero */}
            <div className="relative mt-4 rounded-xl border bg-background/70 p-4">
              <p className="text-[10px] font-medium tracking-wider text-muted-foreground uppercase">
                Amount paid
              </p>
              <p className="mt-1 font-mono text-3xl font-bold tracking-tight tabular-nums">
                {money(payment.amount_paid)}
              </p>
              {supplierName && (
                <p className="mt-1.5 truncate text-sm text-muted-foreground">
                  {supplierName}
                </p>
              )}
            </div>
          </div>

          {/* ── Body ────────────────────────────────────────────── */}
          <div className="min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain px-6 py-5">
            {/* Meta */}
            <section className="rounded-xl border bg-card px-4">
              <Row
                label="Paid on"
                value={fmtDate(payment.paid_at)}
                icon={CalendarIcon}
              />
              <Row
                label="Recorded by"
                value={recordedByName}
                icon={User}
              />
              <Row
                label="Receipt number"
                value={payment.receipt_number || "—"}
                icon={Receipt}
              />
              {payment.reference_number && (
                <Row
                  label="Reference"
                  value={payment.reference_number}
                  icon={Hash}
                />
              )}
              {(payment.bank_name || payment.check_number) && (
                <Row
                  label="Bank / Check"
                  value={[payment.bank_name, payment.check_number]
                    .filter(Boolean)
                    .join(" · ")}
                  icon={CreditCard}
                />
              )}
            </section>

            {/* Items */}
            {lines.length > 0 && (
              <section className="space-y-2">
                <h3 className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                  Items paid
                </h3>
                <div className="overflow-hidden rounded-xl border">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-muted/50 hover:bg-muted/50">
                        <TableHead className="pl-4">Item</TableHead>
                        <TableHead className="text-right">Quantity</TableHead>
                        <TableHead className="text-right">Unit cost</TableHead>
                        <TableHead className="pr-4 text-right">Total</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {lines.map((line) => {
                        const item = line.purchase_item
                        const name =
                          item?.item_detail?.item?.name ?? "Item"
                        const unit = item?.item_detail?.item?.unit
                        return (
                          <TableRow key={line.id}>
                            <TableCell className="pl-4">
                              <div className="flex items-center gap-2">
                                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                                  <Package className="h-3.5 w-3.5" />
                                </span>
                                <div className="min-w-0">
                                  <p className="truncate text-sm font-medium">
                                    {name}
                                  </p>
                                  {item?.item_detail?.description && (
                                    <p className="truncate text-[11px] text-muted-foreground">
                                      {item.item_detail.description}
                                    </p>
                                  )}
                                </div>
                              </div>
                            </TableCell>
                            <TableCell className="text-right text-sm tabular-nums text-muted-foreground">
                              {Number(line.quantity)}
                              {unit ? ` ${unit}` : ""}
                            </TableCell>
                            <TableCell className="text-right font-mono text-sm tabular-nums">
                              {money(line.unit_cost)}
                            </TableCell>
                            <TableCell className="pr-4 text-right font-mono text-sm font-semibold tabular-nums">
                              {money(line.total)}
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
            {(lines.length > 0 || hasAdjustments) && (
              <section className="rounded-xl border bg-muted/30 p-4">
                <dl className="space-y-1.5 text-sm">
                  <div className="flex items-center justify-between">
                    <dt className="flex items-center gap-1.5 text-muted-foreground">
                      <Percent className="h-3.5 w-3.5" />
                      Subtotal
                    </dt>
                    <dd className="font-mono tabular-nums">{money(subtotal)}</dd>
                  </div>
                  <div className="flex items-center justify-between">
                    <dt className="text-muted-foreground">Tax</dt>
                    <dd className="font-mono tabular-nums">{money(tax)}</dd>
                  </div>
                  <div className="flex items-center justify-between">
                    <dt className="flex items-center gap-1.5 text-muted-foreground">
                      <Truck className="h-3.5 w-3.5" />
                      Shipping
                    </dt>
                    <dd className="font-mono tabular-nums">
                      {money(shipping)}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between">
                    <dt className="text-muted-foreground">Discount</dt>
                    <dd className="font-mono tabular-nums text-destructive">
                      −{money(discount)}
                    </dd>
                  </div>
                  <div className="mt-1 flex items-center justify-between border-t pt-2 text-base font-semibold">
                    <dt>Amount paid</dt>
                    <dd className="font-mono tabular-nums">
                      {money(payment.amount_paid)}
                    </dd>
                  </div>
                </dl>
              </section>
            )}

            {/* Receipt */}
            {payment.receipt_url && (
              <section className="space-y-2">
                <h3 className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                  Receipt
                </h3>
                <button
                  type="button"
                  onClick={() => setPreviewOpen(true)}
                  className="flex w-full cursor-pointer items-center gap-3 rounded-xl border bg-card p-3 text-left transition-colors hover:border-primary/30 hover:bg-muted/30"
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <FileText className="h-4 w-4" />
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate text-sm font-medium">
                      {payment.receipt_number || "Receipt"}
                    </span>
                    <span className="text-[11px] text-muted-foreground">
                      Tap to preview
                    </span>
                  </span>
                  <Eye className="h-4 w-4 shrink-0 text-muted-foreground" />
                </button>
              </section>
            )}

            {payment.notes && (
              <section className="space-y-2">
                <h3 className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                  Notes
                </h3>
                <p className="rounded-xl border bg-card px-4 py-3 text-sm text-muted-foreground">
                  {payment.notes}
                </p>
              </section>
            )}
          </div>

          {/* ── Footer ──────────────────────────────────────────── */}
          <div className="flex shrink-0 items-center justify-end gap-2 border-t bg-muted/30 px-6 py-3.5">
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

      {payment.receipt_url && (
        <DocumentPreviewDialog
          url={payment.receipt_url}
          title={payment.receipt_number || "Payment receipt"}
          open={previewOpen}
          onOpenChange={setPreviewOpen}
        />
      )}
    </>
  )
}

export default PurchasePaymentViewDialog
