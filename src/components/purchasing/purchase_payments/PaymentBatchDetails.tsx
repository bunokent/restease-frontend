import { useState } from "react"
import { Card, CardContent } from "@/components/ui/card"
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
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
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
  Building2,
  CalendarClock,
  CalendarIcon,
  CalendarRange,
  ClockIcon,
  CreditCard,
  ExternalLink,
  Eye,
  Mail,
  Percent,
  PhoneIcon,
  Receipt,
  Wallet,
  CheckCircle2,
  Pencil,
  Lock,
  Loader2,
  PhilippinePeso,
} from "lucide-react"
import type { Invoice, PaymentBatch } from "@/types/purchasing.type"
import { useAuth } from "@/contexts/AuthContext.tsx"
import { Link, useRevalidator } from "react-router-dom"
import { format } from "date-fns"
import { cn } from "@/lib/utils"
import {
  markPaymentBatchClosed,
  markPaymentBatchPaid,
} from "@/services/purchasing.service"
import { toast } from "sonner"
import type { AxiosError } from "axios"
import { EditPaymentBatchDialog } from "@/components/purchasing/purchase_payments/EditPaymentBatchDialog"
import { RecordPaymentDialog } from "@/components/purchasing/purchase_payments/RecordPaymentDialog"
import InvoiceViewDialog from "@/components/purchasing/purchase_payments/InvoiceViewDialog"

interface PaymentBatchDetailsProps {
  paymentBatch: PaymentBatch
}

const statusVariant: Record<
  string,
  "default" | "secondary" | "destructive" | "outline"
> = {
  open: "secondary",
  closed: "outline",
  paid: "default",
}

function toDate(value: string) {
  return value.includes("T")
    ? new Date(value.replace(" ", "T"))
    : new Date(`${value}T00:00:00`)
}

function formatDate(value?: string | null) {
  if (!value) return "—"
  try {
    return format(toDate(value), "MMM d, yyyy")
  } catch {
    return value
  }
}

function formatDateTime(value?: string | null) {
  if (!value) return "—"
  try {
    return format(toDate(value), "MMM d, yyyy · h:mm a")
  } catch {
    return value
  }
}

function formatTime(value?: string | null) {
  if (!value) return "—"
  const [hourStr, minute] = value.split(":")
  const hour = Number(hourStr)
  if (Number.isNaN(hour)) return value
  const suffix = hour >= 12 ? "PM" : "AM"
  const normalized = hour % 12 === 0 ? 12 : hour % 12
  return `${normalized}:${minute ?? "00"} ${suffix}`
}

function initials(value?: string) {
  if (!value) return "?"
  return value
    .split(/\s+/)
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase()
}

export function PaymentBatchDetails({ paymentBatch }: PaymentBatchDetailsProps) {
  const { user } = useAuth()
  const revalidator = useRevalidator()

  const [openEdit, setOpenEdit] = useState(false)
  const [openPayment, setOpenPayment] = useState(false)
  const [openConfirmClose, setOpenConfirmClose] = useState(false)
  const [openConfirmPaid, setOpenConfirmPaid] = useState(false)
  const [isClosing, setIsClosing] = useState(false)
  const [isMarkingPaid, setIsMarkingPaid] = useState(false)
  const [viewInvoiceId, setViewInvoiceId] = useState<string | null>(null)

  const refresh = () => revalidator.revalidate()

  const roleSegment =
    user?.active_role === "property_custodian" ? "pc" : user?.active_role

  const batch = paymentBatch
  const supplier = batch.supplier
  const invoices = batch.invoices ?? []
  const paymentRecords = batch.payment_purchases ?? []

  const status = batch.status?.toLowerCase() || "open"
  const statusBadgeVariant = statusVariant[status] || "outline"

  const total = Number(batch.total) || 0
  const remaining = Number(batch.remaining_balance) || 0
  const paid = total - remaining

  const hasTerms =
    !!batch.due_date &&
    batch.late_rate_percent !== null &&
    batch.late_rate_percent !== undefined

  // Recording a payment and settling a batch are administrator-only.
  const isAdmin = user?.active_role === "admin"

  const canEdit = status === "open"
  const canClose = status === "open"
  // Payments can only be recorded once the billing terms are agreed.
  const canRecordPayment =
    isAdmin && status === "closed" && remaining > 0 && hasTerms
  const canMarkPaid = isAdmin && status !== "paid" && invoices.length > 0
  const needsTermsForPayment =
    isAdmin && status === "closed" && remaining > 0 && !hasTerms

  const handleMarkClosed = async () => {
    setIsClosing(true)
    try {
      const response = await markPaymentBatchClosed(batch.id)
      toast.success(response?.message ?? "Payment batch marked as closed.")
      setOpenConfirmClose(false)
      refresh()
    } catch (error) {
      const axiosError = error as AxiosError<{ message?: string }>
      toast.error(
        axiosError.response?.data?.message ??
          "Failed to mark the payment batch as closed."
      )
    } finally {
      setIsClosing(false)
    }
  }

  const handleMarkPaid = async () => {
    setIsMarkingPaid(true)
    try {
      const response = await markPaymentBatchPaid(batch.id)
      toast.success(response?.message ?? "Payment batch marked as paid.")
      setOpenConfirmPaid(false)
      refresh()
    } catch (error) {
      const axiosError = error as AxiosError<{ message?: string }>
      toast.error(
        axiosError.response?.data?.message ??
          "Failed to mark the payment batch as paid."
      )
    } finally {
      setIsMarkingPaid(false)
    }
  }

  const formatCurrency = (value: number) =>
    new Intl.NumberFormat("en-PH", {
      style: "currency",
      currency: "PHP",
    }).format(value)

  const accentColor =
    statusBadgeVariant === "destructive" ? "bg-destructive" : "bg-primary"

  return (
    <div className="space-y-6">
      {/* ─── Hero header ─── */}
      <div className="relative overflow-hidden rounded-2xl border bg-gradient-to-br from-muted/60 via-background to-background p-6 sm:p-8">
        <div
          aria-hidden
          className={cn(
            "pointer-events-none absolute -top-16 -right-16 h-48 w-48 rounded-full opacity-20 blur-3xl",
            accentColor
          )}
        />

        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <Badge
                variant={statusBadgeVariant}
                className={cn(
                  "gap-1.5 rounded-full text-xs font-medium capitalize",
                  status === "paid" && "bg-emerald-600 text-white"
                )}
              >
                <span
                  className={cn(
                    "h-1.5 w-1.5 rounded-full bg-current",
                    status === "open" && "animate-pulse"
                  )}
                />
                {status}
              </Badge>
            </div>

            <div>
              <p className="text-xs font-medium tracking-[0.2em] text-muted-foreground uppercase">
                Payment Batch
              </p>
              <h1 className="mt-1 font-mono text-3xl font-semibold tracking-tight sm:text-4xl">
                {batch.code}
              </h1>
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
              <span className="flex items-center gap-1.5">
                <CalendarRange className="h-3.5 w-3.5" />
                {formatDate(batch.start_date)} – {formatDate(batch.end_date)}
              </span>
              <span className="flex items-center gap-1.5">
                <ClockIcon className="h-3.5 w-3.5" />
                Cutoff {formatTime(batch.cutoff_time)}
              </span>
              <span className="flex items-center gap-1.5">
                <CalendarIcon className="h-3.5 w-3.5" />
                Created {formatDateTime(batch.created_at)}
              </span>
            </div>
          </div>

          <div className="flex w-full shrink-0 flex-col gap-2 sm:w-[300px]">
            {(canEdit || canClose || canRecordPayment || canMarkPaid) && (
              <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                {canEdit && (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => setOpenEdit(true)}
                    className="cursor-pointer gap-1.5"
                  >
                    <Pencil className="h-4 w-4" />
                    Edit
                  </Button>
                )}

                {canClose && (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => setOpenConfirmClose(true)}
                    className="cursor-pointer gap-1.5"
                  >
                    <Lock className="h-4 w-4" />
                    Mark as Closed
                  </Button>
                )}

                {canRecordPayment && (
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => setOpenPayment(true)}
                    className="cursor-pointer gap-1.5 bg-blue-600 text-white hover:bg-blue-700"
                  >
                    <PhilippinePeso className="h-4 w-4" />
                    Record Payment
                  </Button>
                )}

                {canMarkPaid && (
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => setOpenConfirmPaid(true)}
                    className="cursor-pointer gap-1.5 bg-emerald-600 text-white hover:bg-emerald-700"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    Mark as Paid
                  </Button>
                )}
              </div>
            )}

            {needsTermsForPayment && (
              <p className="text-right text-[11px] font-medium text-amber-600 dark:text-amber-400">
                Set the due date &amp; late interest before recording payments.
              </p>
            )}

            <div className="flex items-center gap-3 rounded-lg border bg-background/70 px-3 py-2.5 backdrop-blur">
              <Avatar className="h-10 w-10 shrink-0 ring-2 ring-background">
                <AvatarFallback className="bg-primary/10 text-xs font-semibold text-primary">
                  {initials(supplier?.name)}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-1 text-[9px] font-semibold tracking-wider text-primary uppercase">
                  <Building2 className="h-2.5 w-2.5" />
                  Supplier
                </p>
                <p className="text-sm leading-tight font-medium break-words">
                  {supplier?.name || "—"}
                </p>
              </div>
            </div>

            {supplier?.contact_person && (
              <div className="flex items-center gap-2 px-1 text-xs text-muted-foreground">
                <PhoneIcon className="h-3 w-3 shrink-0" />
                <span className="truncate">
                  {supplier.contact_person}
                  {supplier.contact_number ? ` · ${supplier.contact_number}` : ""}
                </span>
              </div>
            )}
            {supplier?.email && (
              <div className="flex items-center gap-2 px-1 text-xs text-muted-foreground">
                <Mail className="h-3 w-3 shrink-0" />
                <span className="truncate">{supplier.email}</span>
              </div>
            )}
          </div>
        </div>

        <div className="relative mt-8 grid grid-cols-2 gap-px overflow-hidden rounded-xl border bg-border lg:grid-cols-5">
          <Stat
            label="Invoices"
            value={String(batch.invoices_count ?? invoices.length)}
            icon={Receipt}
          />
          <Stat label="Total" value={formatCurrency(total)} icon={CreditCard} accent />
          <Stat
            label="Amount Paid"
            value={formatCurrency(paid)}
            icon={Wallet}
          />
          <Stat
            label="Remaining Balance"
            value={formatCurrency(remaining)}
            icon={Receipt}
          />
          <Stat
            label="Due Date"
            value={batch.due_date ? formatDate(batch.due_date) : "Not set"}
            icon={CalendarIcon}
          />
          <Stat
            label="Late Interest"
            value={
              batch.late_rate_percent
                ? `${Number(batch.late_rate_percent)}% / day`
                : "—"
            }
            icon={Percent}
          />
          <Stat
            label="Interest Charged"
            value={formatCurrency(Number(batch.late_interest_amount) || 0)}
            icon={CalendarClock}
          />
          <Stat
            label="Cutoff Time"
            value={formatTime(batch.cutoff_time)}
            icon={ClockIcon}
          />
          <Stat
            label="Status"
            value={status.charAt(0).toUpperCase() + status.slice(1)}
            icon={CheckCircle2}
          />
          <Stat
            label="Paid At"
            value={batch.paid_at ? formatDateTime(batch.paid_at) : "—"}
            icon={CalendarIcon}
          />
        </div>
      </div>

      {/* ─── Invoices ─── */}
      <div>
        <div className="mb-4 flex items-baseline justify-between">
          <h2 className="flex items-center gap-2 text-lg font-semibold tracking-tight">
            <Receipt className="h-4 w-4 text-muted-foreground" />
            Invoices
          </h2>
          <span className="text-xs text-muted-foreground">
            {invoices.length} invoice
            {invoices.length !== 1 ? "s" : ""}
          </span>
        </div>

        <Card className="gap-0 overflow-hidden py-0">
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/50 hover:bg-muted/50">
                    <TableHead className="pl-6">Invoice</TableHead>
                    <TableHead>PO Number</TableHead>
                    <TableHead>Delivery</TableHead>
                    <TableHead className="text-right">Total</TableHead>
                    <TableHead className="text-right">
                      Remaining Balance
                    </TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="pr-6 text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {invoices.length === 0 ? (
                    <TableRow>
                      <TableCell
                        colSpan={7}
                        className="h-48 text-center text-muted-foreground"
                      >
                        <div className="flex flex-col items-center justify-center gap-3">
                          <div className="rounded-full bg-muted p-3">
                            <Receipt
                              className="h-6 w-6 text-muted-foreground"
                              strokeWidth={1.5}
                            />
                          </div>
                          <div>
                            <p className="text-sm font-medium text-foreground">
                              No invoices yet
                            </p>
                            <p className="mt-0.5 text-xs text-muted-foreground">
                              Credit invoices assigned to this batch will show up
                              here.
                            </p>
                          </div>
                        </div>
                      </TableCell>
                    </TableRow>
                  ) : (
                    invoices.map((invoice: Invoice) => {
                      const invoiceRemaining = Number(
                        invoice.remaining_balance ?? 0
                      )
                      const invoiceStatus =
                        invoice.payment_status?.toLowerCase() || "pending"
                      const isPaid = invoiceStatus === "paid"
                      const isOngoing = invoiceStatus === "ongoing"

                      return (
                        <TableRow
                          key={invoice.id}
                          className="transition-colors hover:bg-muted/40"
                        >
                          <TableCell className="pl-6 font-mono text-xs font-semibold">
                            {invoice.invoice_number}
                          </TableCell>
                          <TableCell className="font-mono text-xs">
                            <Link
                              to={`/${roleSegment}/purchase-orders/${invoice.purchase_order_id}`}
                              className="hover:text-primary hover:underline"
                            >
                              {invoice.delivery?.purchase_order?.po_number ??
                                "—"}
                            </Link>
                          </TableCell>
                          <TableCell className="text-muted-foreground">
                            {invoice.delivery?.delivery_number ??
                              formatDate(invoice.created_at)}
                          </TableCell>
                          <TableCell className="text-right font-medium tabular-nums">
                            {formatCurrency(Number(invoice.total) || 0)}
                          </TableCell>
                          <TableCell className="text-right font-medium tabular-nums">
                            {formatCurrency(invoiceRemaining)}
                          </TableCell>
                          <TableCell>
                            <Badge
                              variant={
                                isPaid
                                  ? "default"
                                  : isOngoing
                                    ? "secondary"
                                    : "outline"
                              }
                              className={cn(
                                "capitalize",
                                isPaid && "bg-emerald-600 text-white"
                              )}
                            >
                              {invoiceStatus}
                            </Badge>
                          </TableCell>
                          <TableCell className="pr-6 text-right">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => setViewInvoiceId(invoice.id)}
                              className="cursor-pointer gap-1.5"
                            >
                              <Eye className="h-3.5 w-3.5" />
                              View
                            </Button>
                          </TableCell>
                        </TableRow>
                      )
                    })
                  )}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* ─── Payment records ─── */}
      <div>
        <div className="mb-4 flex items-baseline justify-between">
          <h2 className="flex items-center gap-2 text-lg font-semibold tracking-tight">
            <CreditCard className="h-4 w-4 text-muted-foreground" />
            Payment Records
          </h2>
          <span className="text-xs text-muted-foreground">
            {paymentRecords.length} record
            {paymentRecords.length !== 1 ? "s" : ""}
          </span>
        </div>

        <Card className="gap-0 overflow-hidden py-0">
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/50 hover:bg-muted/50">
                    <TableHead className="pl-6">Date Paid</TableHead>
                    <TableHead className="text-right">Amount</TableHead>
                    <TableHead>Method</TableHead>
                    <TableHead>Reference</TableHead>
                    <TableHead>Receipt</TableHead>
                    <TableHead>Bank / Check</TableHead>
                    <TableHead>Recorded By</TableHead>
                    <TableHead className="pr-6">Notes</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paymentRecords.length === 0 ? (
                    <TableRow>
                      <TableCell
                        colSpan={8}
                        className="h-40 text-center text-muted-foreground"
                      >
                        <div className="flex flex-col items-center justify-center gap-3">
                          <div className="rounded-full bg-muted p-3">
                            <CreditCard
                              className="h-5 w-5 text-muted-foreground"
                              strokeWidth={1.5}
                            />
                          </div>
                          <div>
                            <p className="text-sm font-medium text-foreground">
                              No payments recorded yet
                            </p>
                            <p className="mt-0.5 text-xs text-muted-foreground">
                              Payments recorded against this batch will appear
                              here.
                            </p>
                          </div>
                        </div>
                      </TableCell>
                    </TableRow>
                  ) : (
                    paymentRecords.map((payment) => {
                      const employee = payment.recorded_by
                      const recordedName = employee
                        ? [employee.f_name, employee.l_name]
                            .filter(Boolean)
                            .join(" ")
                        : "—"
                      const bankCheck = [
                        payment.bank_name,
                        payment.check_number,
                      ]
                        .filter(Boolean)
                        .join(" · ")

                      return (
                        <TableRow
                          key={payment.id}
                          className="transition-colors hover:bg-muted/40"
                        >
                          <TableCell className="pl-6">
                            {payment.paid_at
                              ? format(toDate(payment.paid_at), "MMM d, yyyy")
                              : "—"}
                          </TableCell>
                          <TableCell className="text-right font-medium tabular-nums">
                            {formatCurrency(Number(payment.amount_paid) || 0)}
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline" className="capitalize">
                              {payment.payment_method}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-muted-foreground">
                            {payment.reference_number || "—"}
                          </TableCell>
                          <TableCell>
                            {payment.receipt_url ? (
                              <a
                                href={payment.receipt_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
                              >
                                {payment.receipt_number || "View"}
                                <ExternalLink className="h-3 w-3" />
                              </a>
                            ) : (
                              <span className="text-muted-foreground">
                                {payment.receipt_number || "—"}
                              </span>
                            )}
                          </TableCell>
                          <TableCell className="text-muted-foreground">
                            {bankCheck || "—"}
                          </TableCell>
                          <TableCell>{recordedName}</TableCell>
                          <TableCell className="pr-6 text-muted-foreground">
                            {payment.notes || "—"}
                          </TableCell>
                        </TableRow>
                      )
                    })
                  )}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      </div>

      {openEdit && (
        <EditPaymentBatchDialog
          open={openEdit}
          onOpenChange={setOpenEdit}
          batch={batch}
          onSuccess={refresh}
        />
      )}

      {openPayment && (
        <RecordPaymentDialog
          open={openPayment}
          onOpenChange={setOpenPayment}
          paymentBatch={batch}
          onSuccess={refresh}
        />
      )}

      {/* ─── Mark as closed confirmation ─── */}
      <AlertDialog open={openConfirmClose} onOpenChange={setOpenConfirmClose}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Mark batch as closed?</AlertDialogTitle>
            <AlertDialogDescription>
              Closing <strong>{batch.code}</strong> locks the period and its
              invoices. You'll then be able to record payments against this
              batch.
            </AlertDialogDescription>
          </AlertDialogHeader>

          <div className="rounded-lg border bg-muted/30 p-4 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Supplier</span>
              <span className="font-medium">{supplier?.name || "—"}</span>
            </div>
            <div className="mt-2 flex items-center justify-between">
              <span className="text-muted-foreground">Period</span>
              <span className="font-medium">
                {formatDate(batch.start_date)} – {formatDate(batch.end_date)}
              </span>
            </div>
            <div className="mt-2 flex items-center justify-between">
              <span className="text-muted-foreground">Total</span>
              <span className="font-semibold">{formatCurrency(total)}</span>
            </div>
          </div>

          <AlertDialogFooter>
            <AlertDialogCancel className="cursor-pointer">
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleMarkClosed}
              disabled={isClosing}
              className="cursor-pointer bg-blue-600 text-white hover:bg-blue-700"
            >
              {isClosing ? (
                <>
                  <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
                  Closing...
                </>
              ) : (
                "Mark as Closed"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* ─── Mark as paid confirmation ─── */}
      <AlertDialog open={openConfirmPaid} onOpenChange={setOpenConfirmPaid}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Mark batch as paid?</AlertDialogTitle>
            <AlertDialogDescription>
              This settles <strong>{batch.code}</strong> and marks all{" "}
              {invoices.length} invoice{invoices.length !== 1 ? "s" : ""} in it
              as paid. Use this when the supplier is paid outside the recorded
              payments.
            </AlertDialogDescription>
          </AlertDialogHeader>

          <div className="rounded-lg border bg-muted/30 p-4 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Supplier</span>
              <span className="font-medium">{supplier?.name || "—"}</span>
            </div>
            <div className="mt-2 flex items-center justify-between">
              <span className="text-muted-foreground">Outstanding</span>
              <span className="font-semibold">
                {formatCurrency(remaining)}
              </span>
            </div>
          </div>

          <AlertDialogFooter>
            <AlertDialogCancel className="cursor-pointer">
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleMarkPaid}
              disabled={isMarkingPaid}
              className="cursor-pointer bg-emerald-600 text-white hover:bg-emerald-700"
            >
              {isMarkingPaid ? (
                <>
                  <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
                  Saving...
                </>
              ) : (
                "Mark as Paid"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <InvoiceViewDialog
        key={viewInvoiceId ?? "none"}
        open={viewInvoiceId !== null}
        onOpenChange={(open) => {
          if (!open) setViewInvoiceId(null)
        }}
        invoiceId={viewInvoiceId}
        onSuccess={refresh}
      />
    </div>
  )
}

function Stat({
  label,
  value,
  icon: Icon,
  accent = false,
}: {
  label: string
  value: string
  icon: React.ComponentType<{ className?: string }>
  accent?: boolean
}) {
  return (
    <div className="bg-background p-4">
      <div className="mb-1 flex items-center gap-1.5 text-[10px] font-medium tracking-wider text-muted-foreground uppercase">
        <Icon className="h-3 w-3" />
        {label}
      </div>
      <p
        className={cn(
          "truncate text-sm font-semibold tabular-nums",
          accent && "text-primary"
        )}
      >
        {value}
      </p>
    </div>
  )
}
