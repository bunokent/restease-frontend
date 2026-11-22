import { useState, useEffect, useMemo, useCallback } from "react"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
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
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Alert, AlertDescription } from "@/components/ui/alert"
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible"
import {
  LoaderPinwheel,
  CheckCircle,
  AlertCircle,
  CreditCard,
  Wallet,
  Smartphone,
  Building2,
  AlertTriangle,
  Clock,
  RotateCcw,
  ChevronDown,
} from "lucide-react"
import type { ClientPackage, PaymentInvoice } from "@/types/plan.type"
import { processPayment } from "@/services/plan.service"
import type { ProcessPaymentRequest } from "@/types/plan.type"

interface ProcessPaymentModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  selectedPackage: ClientPackage | null
  formatCurrency: (amount: number | string | undefined) => string
  onSuccess?: () => void
}

interface FormData {
  amount_paid: string
  payment_method: 'gcash' | 'credit_card' | 'cash' | 'bank_transfer'
  reference_number: string
  notes: string
}

const isInvoicePending = (invoice: PaymentInvoice): boolean => {
  return invoice.status === 'pending' || invoice.status === 'overdue'
}

const isInvoiceOverdue = (invoice: PaymentInvoice): boolean => {
  if (invoice.is_overdue || invoice.status === 'overdue') return true
  if (!invoice.due_date) return false

  const dueDate = new Date(invoice.due_date)
  if (Number.isNaN(dueDate.getTime())) return false

  dueDate.setHours(0, 0, 0, 0)
  const today = new Date()
  today.setHours(0, 0, 0, 0)

  return dueDate < today
}

const isDueThisMonth = (invoice: PaymentInvoice): boolean => {
  if (!invoice.due_date) return false

  const dueDate = new Date(invoice.due_date)
  if (Number.isNaN(dueDate.getTime())) return false

  const today = new Date()
  return (
    dueDate.getFullYear() === today.getFullYear() &&
    dueDate.getMonth() === today.getMonth()
  )
}

// The backend sends formatted amounts (e.g. "1,500.00"), so commas have to be
// stripped before parsing. Without this, Number("1,500.00") is NaN and the
// summed total silently falls back to 0.
const parseAmount = (value: number | string | null | undefined): number => {
  if (value === null || value === undefined || value === '') return 0
  const parsed =
    typeof value === 'string'
      ? parseFloat(value.replace(/,/g, ''))
      : value
  return Number.isFinite(parsed) ? parsed : 0
}

// The backend exposes `amount_due` as the invoice's remaining amount, so it is
// already net of any partial payments.
const invoiceRemaining = (invoice: PaymentInvoice): number =>
  parseAmount(invoice.remaining_balance ?? invoice.amount_due)

const statusBadgeVariant = (status: string): string => {
  switch (status?.toLowerCase()) {
    case 'paid': return 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400 border border-green-200/50 dark:border-green-800/50'
    case 'pending': return 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400 border border-amber-200/50 dark:border-amber-800/50'
    case 'overdue': return 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400 border border-red-200/50 dark:border-red-800/50'
    case 'cancelled': return 'bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400 border border-gray-200/50 dark:border-gray-800/50'
    default: return 'bg-muted text-muted-foreground border border-border'
  }
}

const ProcessPaymentModal = ({
  open,
  onOpenChange,
  selectedPackage,
  formatCurrency,
  onSuccess,
}: ProcessPaymentModalProps) => {
  const [formData, setFormData] = useState<FormData>({
    amount_paid: '',
    payment_method: 'cash',
    reference_number: '',
    notes: '',
  })
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)
  const [pendingInvoice, setPendingInvoice] = useState<PaymentInvoice | null>(null)
  const [showInvoices, setShowInvoices] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  // Kept as a string so the field can be selected/cleared while typing; the
  // numeric value is derived from it for validation and amount calculation.
  const [monthsInput, setMonthsInput] = useState('1')
  const monthsToPay = Number.parseInt(monthsInput, 10) || 1

  const pkgDetail = selectedPackage?.details?.[0]
  const packageStatus = (selectedPackage?.status || '').toLowerCase()
  const isLapsed = packageStatus === 'lapsed'
  const isInactive = packageStatus === 'inactive'
  const reinstatementUsed = pkgDetail?.reinstatement_used ?? false
  const consecutiveOverdueMonths = pkgDetail?.consecutive_overdue_months ?? 0
  const lapseReason = pkgDetail?.lapse_reason

  const remainingBalance = parseAmount(pkgDetail?.remaining_balance)
  const hasPendingInvoice = pendingInvoice !== null
  const isFullyPaid = remainingBalance === 0

  // All unpaid invoices (pending or overdue) for the detail.
  const unpaidInvoices = (pkgDetail?.payment_invoices || []).filter(isInvoicePending)

  // Every overdue invoice plus any unpaid invoice due in the current month.
  const overdueInvoices = unpaidInvoices.filter(isInvoiceOverdue)
  const currentMonthUnpaidInvoices = unpaidInvoices.filter(isDueThisMonth)
  const pendingThisMonthInvoices = currentMonthUnpaidInvoices.filter(
    (inv) => !isInvoiceOverdue(inv)
  )

  // When this month's installment is already paid, surface the next upcoming
  // invoice so the client can pay one installment ahead.
  const nextUpcomingInvoice =
    currentMonthUnpaidInvoices.length === 0
      ? unpaidInvoices
          .filter((inv) => {
            if (isInvoiceOverdue(inv) || !inv.due_date) return false

            const due = new Date(inv.due_date)
            if (Number.isNaN(due.getTime())) return false

            due.setHours(0, 0, 0, 0)
            const today = new Date()
            today.setHours(0, 0, 0, 0)

            return due > today
          })
          .sort(
            (a, b) =>
              new Date(a.due_date as string).getTime() -
              new Date(b.due_date as string).getTime()
          )[0] ?? null
      : null

  // Only surface the invoices that need attention: overdue + this month's
  // unpaid invoice, or the next upcoming invoice when this month is settled.
  const shownInvoices = [...overdueInvoices, ...pendingThisMonthInvoices]
  if (
    nextUpcomingInvoice &&
    !shownInvoices.some((inv) => inv.id === nextUpcomingInvoice.id)
  ) {
    shownInvoices.push(nextUpcomingInvoice)
  }
  shownInvoices.sort((a, b) => a.installment_number - b.installment_number)

  const dueNowTotal = shownInvoices.reduce(
    (sum, inv) => sum + invoiceRemaining(inv),
    0
  )

  const invoiceSummaryParts: string[] = []
  if (overdueInvoices.length > 0) {
    invoiceSummaryParts.push(
      `${overdueInvoices.length} overdue invoice${overdueInvoices.length > 1 ? 's' : ''}`
    )
  }
  if (pendingThisMonthInvoices.length > 0) {
    invoiceSummaryParts.push(`${pendingThisMonthInvoices.length} pending this month`)
  }
  if (nextUpcomingInvoice?.due_date) {
    const due = new Date(nextUpcomingInvoice.due_date)
    const dueLabel = Number.isNaN(due.getTime())
      ? ''
      : ` due ${due.toLocaleDateString(undefined, {
          month: 'short',
          day: 'numeric',
          year: 'numeric',
        })}`
    invoiceSummaryParts.push(`next invoice${dueLabel}`)
  }

  const invoiceSummaryMessage =
    invoiceSummaryParts.length > 0
      ? `${invoiceSummaryParts.join(' + ')} — ${formatCurrency(dueNowTotal)} total due`
      : formatCurrency(dueNowTotal)

  // IMPORTANT: every hook below must run on every render, before any early
  // return. Calling a hook after the `if (!selectedPackage) return null` guard
  // makes the hook count change between renders, which throws
  // "Rendered more hooks than during the previous render."
  //
  // Advance payments are applied by the backend across the unpaid invoices in
  // installment order. Summing their remaining balances (instead of
  // multiplying the installment amount) keeps the total exact even when a
  // partial payment or a rounded final installment is involved.
  const paymentInvoices = pkgDetail?.payment_invoices
  const outstandingInvoices = useMemo(
    () =>
      (paymentInvoices || [])
        .filter((inv) => isInvoicePending(inv) && invoiceRemaining(inv) > 0)
        .sort((a, b) => a.installment_number - b.installment_number),
    [paymentInvoices]
  )

  const remainingMonths = outstandingInvoices.length

  const amountForMonths = useCallback(
    (months: number) => {
      const count = Math.min(
        Math.max(Math.floor(months) || 1, 1),
        Math.max(remainingMonths, 1)
      )

      return outstandingInvoices
        .slice(0, count)
        .reduce((sum, inv) => sum + invoiceRemaining(inv), 0)
    },
    [outstandingInvoices, remainingMonths]
  )

  // One month is the default; the full outstanding balance is the ceiling so
  // a client can pay several months in advance.
  const initialAmount = amountForMonths(1)
  const maxPaymentAmount = amountForMonths(remainingMonths)

  const checkForPendingInvoice = useCallback(() => {
    if (!selectedPackage) return

    const invoices = selectedPackage?.details?.[0]?.payment_invoices || []
    const pending = invoices.find((inv) => isInvoicePending(inv))
    setPendingInvoice(pending || null)
  }, [selectedPackage])

  // Reset state when modal opens
  useEffect(() => {
    if (open && selectedPackage) {
      setError(null)
      setSuccess(false)
      setShowInvoices(false)
      setMonthsInput('1')
      setFormData({
        amount_paid: initialAmount.toFixed(2),
        payment_method: 'cash',
        reference_number: '',
        notes: '',
      })
    }
  }, [open, selectedPackage, initialAmount])

  // Update pending invoice when package data changes
  useEffect(() => {
    if (open && selectedPackage) {
      checkForPendingInvoice()
    }
  }, [open, selectedPackage, checkForPendingInvoice])

  // Early return is after all hooks (safe for the rules of hooks).
  if (!selectedPackage || !pkgDetail) return null

  const handleProcessPayment = async () => {
    if (!pendingInvoice) return

    const amountPaid = parseFloat(formData.amount_paid)
    if (isNaN(amountPaid) || amountPaid <= 0) {
      setError("Please enter a valid payment amount")
      return
    }

    if (monthsToPay > remainingMonths) {
      setError(
        `Number of months cannot exceed the ${remainingMonths} remaining month${remainingMonths === 1 ? '' : 's'}.`
      )
      return
    }

    // For reinstatement (inactive package), require the total amount currently
    // due (overdue + this month's installment) — not the whole remaining
    // balance of the package.
    if (isInactive) {
      if (reinstatementUsed) {
        setError("This package has already used its one-time reinstatement and cannot be reinstated.")
        return
      }
      if (amountPaid < dueNowTotal - 0.009) {
        setError(
          `To reinstate this inactive package, you must pay the total amount due of ${formatCurrency(dueNowTotal)}.`
        )
        return
      }
    }

    if (amountPaid > remainingBalance) {
      setError(`Amount cannot exceed remaining balance of ${formatCurrency(remainingBalance)}`)
      return
    }

    // Validation passed — show confirmation modal with the amount before processing.
    setShowConfirm(true)
  }

  const handleConfirmPayment = async () => {
    if (!pendingInvoice) return

    setShowConfirm(false)
    setIsLoading(true)
    setError(null)

    try {
      const amountPaid = parseFloat(formData.amount_paid)
      const paymentData: ProcessPaymentRequest = {
        amount_paid: amountPaid,
        payment_method: formData.payment_method,
        reference_number: formData.reference_number || null,
        notes: formData.notes || null,
      }

      await processPayment(pendingInvoice.id, paymentData)

      setSuccess(true)

      // Refresh the package data
      if (onSuccess) {
        await onSuccess()
      }

      // Reset pending invoice after successful payment
      setPendingInvoice(null)
      setMonthsInput('1')
      setFormData({
        amount_paid: '',
        payment_method: 'cash',
        reference_number: '',
        notes: '',
      })

      // Close modal after a delay
      setTimeout(() => {
        onOpenChange(false)
        setSuccess(false)
      }, 2000)
    } catch (err: any) {
      setError(err.response?.data?.message || err.message || "Failed to process payment")
    } finally {
      setIsLoading(false)
    }
  }

  const handleClose = () => {
    if (!isLoading) {
      setError(null)
      setSuccess(false)
      setPendingInvoice(null)
      onOpenChange(false)
    }
  }

  const handleMonthsChange = (value: string) => {
    const digits = value.replace(/[^0-9]/g, '')

    // Allow an empty field while the user is replacing the default value.
    if (digits === '') {
      setMonthsInput('')
      setFormData((prev) => ({ ...prev, amount_paid: initialAmount.toFixed(2) }))
      return
    }

    const clamped = Math.min(
      Math.max(Number.parseInt(digits, 10), 1),
      Math.max(remainingMonths, 1)
    )
    setMonthsInput(String(clamped))
    setFormData((prev) => ({
      ...prev,
      amount_paid: amountForMonths(clamped).toFixed(2),
    }))
  }

  const handleMonthsBlur = () => {
    if (monthsInput === '') setMonthsInput('1')
  }

  return (
    <>
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-2xl! max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold">
            {isLapsed ? 'Package Lapsed' : isInactive ? 'Reinstate Package' : 'Process Payment'}
          </DialogTitle>
          <DialogDescription className="text-base">
            {isLapsed ? (
              'This package is lapsed and can no longer receive payments.'
            ) : isInactive ? (
              <>
                Reinstate{' '}
                <span className="font-medium text-foreground">
                  {selectedPackage.service_package?.name}
                </span>{' '}
                by paying the outstanding overdue balance.
              </>
            ) : (
              <>
                Process a payment for{' '}
                <span className="font-medium text-foreground">
                  {selectedPackage.service_package?.name}
                </span>
              </>
            )}
          </DialogDescription>
        </DialogHeader>

        <div className="py-4 space-y-4">
          {/* Lapsed package banner — permanently blocked */}

          {isLapsed && (
            <Alert variant="destructive" className="border-destructive/50">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription className="font-medium">
                This package is lapsed ({lapseReason || 'inactivity'}) and can no longer receive payments.
              </AlertDescription>
            </Alert>
          )}

          {/* Reinstatement notice — one-time opportunity */}
          {isInactive && !isLapsed && !reinstatementUsed && (
            <Alert className="border-amber-500/50 bg-amber-50 dark:bg-amber-950/30 text-amber-700 dark:text-amber-300">
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription className="space-y-1">
                <p className="font-medium">One-Time Reinstatement Opportunity</p>
                <p className="text-sm">
                  Pay the total amount due of <strong>{formatCurrency(dueNowTotal)}</strong>
                  to reactivate this package. This will consume your only reinstatement opportunity.
                  If this package becomes overdue again for 3 consecutive months, it will be permanently lapsed.
                </p>
                <p className="text-xs text-muted-foreground">
                  Consecutive months overdue: <strong>{consecutiveOverdueMonths}</strong>
                </p>
              </AlertDescription>
            </Alert>
          )}

          {/* Reinstatement used — cannot reinstate again */}
          {isInactive && reinstatementUsed && (
            <Alert variant="destructive" className="border-destructive/50">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription className="font-medium">
                This package has already used its one-time reinstatement and cannot be reinstated again.
              </AlertDescription>
            </Alert>
          )}

          {error && (
            <Alert variant="destructive" className="border-destructive/50">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {success && !error && (
            <Alert className="border-green-500/50 bg-green-50 dark:bg-green-950/30 text-green-700 dark:text-green-300">
              <CheckCircle className="h-4 w-4" />
              <AlertDescription>
                {isInactive
                  ? 'Package reinstated successfully! The package is now active.'
                  : 'Payment processed successfully!'}
              </AlertDescription>
            </Alert>
          )}

          {/* Fully Paid Status */}
          {isFullyPaid && !hasPendingInvoice && !success && (
            <Alert className="border-green-500/50 bg-green-50 dark:bg-green-950/30 text-green-700 dark:text-green-300">
              <CheckCircle className="h-4 w-4" />
              <AlertDescription>
                This package is fully paid. No further payments required.
                <span className="block text-xs mt-1 text-muted-foreground">
                  Total Paid: {formatCurrency(pkgDetail.total_paid || 0)}
                </span>
              </AlertDescription>
            </Alert>
          )}

          {/* No Pending Invoice Status */}
          {!hasPendingInvoice && !isFullyPaid && !success && !isLapsed && !isInactive && (
            <Alert className="border-amber-500/50 bg-amber-50 dark:bg-amber-950/30 text-amber-700 dark:text-amber-300">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                No pending invoice found for this package.
              </AlertDescription>
            </Alert>
          )}

          {/* Overdue and current-month invoices, collapsed by default */}
          {shownInvoices.length > 0 && !success && !isLapsed && (
            <Collapsible
              open={showInvoices}
              onOpenChange={setShowInvoices}
              className="rounded-lg border border-border/50 bg-muted/30 dark:bg-muted/20"
            >
              <CollapsibleTrigger className="flex w-full items-start justify-between gap-3 p-4 text-left">
                <span className="flex items-start gap-2">
                  <Clock className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                  <span className="flex flex-col gap-0.5">
                    <span className="text-sm font-semibold text-foreground">
                      Invoices to Pay ({shownInvoices.length})
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {invoiceSummaryMessage}
                    </span>
                  </span>
                </span>
                <span className="flex shrink-0 items-center gap-1 text-xs font-medium text-muted-foreground">
                  {showInvoices ? 'Hide' : 'Show'}
                  <ChevronDown
                    className={`h-4 w-4 transition-transform ${showInvoices ? 'rotate-180' : ''}`}
                  />
                </span>
              </CollapsibleTrigger>
              <CollapsibleContent>
                <div className="divide-y divide-border/50 border-t border-border/50">
                  {shownInvoices.map((inv) => {
                    const overdue = isInvoiceOverdue(inv)
                    return (
                      <div
                        key={inv.id}
                        className="flex items-center justify-between gap-3 px-4 py-3"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-medium text-muted-foreground">
                            Installment #{inv.installment_number}
                          </p>
                          <p className="text-sm text-foreground">
                            Due{' '}
                            {inv.due_date
                              ? new Date(inv.due_date).toLocaleDateString(undefined, {
                                  month: 'short',
                                  day: 'numeric',
                                  year: 'numeric',
                                })
                              : '—'}
                          </p>
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                          <span className="text-sm font-semibold tabular-nums text-foreground">
                            {formatCurrency(inv.amount_due)}
                          </span>
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium border ${statusBadgeVariant(
                              overdue ? 'overdue' : inv.status
                            )}`}
                          >
                            {overdue
                              ? 'Overdue'
                              : inv.status
                                  ?.replace(/_/g, ' ')
                                  .replace(/\b\w/g, (c) => c.toUpperCase())}
                          </span>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </CollapsibleContent>
            </Collapsible>
          )}

          {/* Payment Form */}
          {(hasPendingInvoice || isInactive) && !success && !isLapsed && (
            <div className="space-y-4">
              {isInactive && !reinstatementUsed && (
                <div className="bg-amber-50 dark:bg-amber-950/30 p-4 rounded-lg border border-amber-200 dark:border-amber-800/50">
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                    <p className="text-sm text-amber-700 dark:text-amber-300 font-medium">
                      Total amount due required to reinstate:
                      <strong className="font-mono">{formatCurrency(dueNowTotal)}</strong>
                    </p>
                  </div>
                </div>
              )}

              <div className="space-y-4">
                <div>
                  <Label htmlFor="months_to_pay" className="text-sm font-medium">
                    Number of Months to Pay
                  </Label>
                  <Input
                    id="months_to_pay"
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    value={monthsInput}
                    onChange={(e) => handleMonthsChange(e.target.value)}
                    onBlur={handleMonthsBlur}
                    // Select the prefilled value so typing a new month count
                    // replaces it instead of appending (1 -> 13).
                    onFocus={(e) => e.currentTarget.select()}
                    onClick={(e) => e.currentTarget.select()}
                    onKeyDown={(e) => {
                      if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
                        e.preventDefault()
                        const step = e.key === 'ArrowUp' ? 1 : -1
                        handleMonthsChange(String(monthsToPay + step))
                      }
                    }}
                    className="mt-1.5 h-11"
                    disabled={
                      isLoading ||
                      isLapsed ||
                      (isInactive && reinstatementUsed) ||
                      remainingMonths === 0
                    }
                  />
                  <p className="mt-1 text-xs text-muted-foreground">
                    Paying in advance? Enter up to {remainingMonths} remaining
                    month{remainingMonths === 1 ? '' : 's'}. Amount to Pay is
                    computed automatically.
                  </p>
                </div>

                <div>
                  <Label htmlFor="amount_paid" className="text-sm font-medium">
                    Amount to Pay
                  </Label>
                  <div className="relative mt-1.5">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground font-medium">
                      ₱
                    </span>
                    <Input
                      id="amount_paid"
                      type="number"
                      step="0.01"
                      min="0.01"
                      max={maxPaymentAmount}
                      value={formData.amount_paid}
                      onChange={(e) => {
                        const value = e.target.value
                        if (value === '' || parseFloat(value) >= 0) {
                          setFormData({ ...formData, amount_paid: value })
                        }
                      }}
                      className="pl-8 h-11"
                      placeholder={`Enter amount (max: ${formatCurrency(maxPaymentAmount)})`}
                      disabled={isLoading || isLapsed || (isInactive && reinstatementUsed)}
                    />
                  </div>
                  <div className="flex justify-between mt-1">
                    <p className="text-xs text-muted-foreground">
                      Maximum: {formatCurrency(maxPaymentAmount)}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Remaining: {formatCurrency(remainingBalance)}
                    </p>
                  </div>
                </div>

                <div>
                  <Label htmlFor="payment_method" className="text-sm font-medium">
                    Payment Method
                  </Label>
                  <Select
                    value={formData.payment_method}
                    onValueChange={(value: any) =>
                      setFormData({ ...formData, payment_method: value })
                    }
                    disabled={isLoading || isLapsed || (isInactive && reinstatementUsed)}
                  >
                    <SelectTrigger className="w-full mt-1.5 h-11">
                      <SelectValue placeholder="Select payment method" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="cash">
                        <div className="flex items-center gap-2">
                          <Wallet className="h-4 w-4" />
                          Cash
                        </div>
                      </SelectItem>
                      <SelectItem value="gcash">
                        <div className="flex items-center gap-2">
                          <Smartphone className="h-4 w-4" />
                          GCash
                        </div>
                      </SelectItem>
                      <SelectItem value="credit_card">
                        <div className="flex items-center gap-2">
                          <CreditCard className="h-4 w-4" />
                          Credit Card
                        </div>
                      </SelectItem>
                      <SelectItem value="bank_transfer">
                        <div className="flex items-center gap-2">
                          <Building2 className="h-4 w-4" />
                          Bank Transfer
                        </div>
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {(formData.payment_method === 'gcash' ||
                  formData.payment_method === 'credit_card' ||
                  formData.payment_method === 'bank_transfer') && (
                  <div>
                    <Label htmlFor="reference_number" className="text-sm font-medium">
                      Reference Number
                    </Label>
                    <Input
                      id="reference_number"
                      className="mt-1.5 h-11"
                      value={formData.reference_number}
                      onChange={(e) =>
                        setFormData({ ...formData, reference_number: e.target.value })
                      }
                      placeholder="Enter reference number"
                      disabled={isLoading || isLapsed || (isInactive && reinstatementUsed)}
                    />
                  </div>
                )}

                <div>
                  <Label htmlFor="notes" className="text-sm font-medium">
                    Notes <span className="text-muted-foreground font-normal">(Optional)</span>
                  </Label>
                  <Input
                    id="notes"
                    className="mt-1.5 h-11"
                    value={formData.notes}
                    onChange={(e) =>
                      setFormData({ ...formData, notes: e.target.value })
                    }
                    placeholder="Add any notes"
                    disabled={isLoading || isLapsed || (isInactive && reinstatementUsed)}
                  />
                </div>

                <div className="flex gap-3 pt-2">
                  <Button
                    onClick={handleProcessPayment}
                    disabled={
                      isLoading ||
                      isLapsed ||
                      (isInactive && reinstatementUsed) ||
                      !formData.amount_paid ||
                      parseFloat(formData.amount_paid) <= 0 ||
                      (isInactive && parseFloat(formData.amount_paid) < dueNowTotal - 0.009)
                    }
                    className="flex-1 h-11 bg-green-600 hover:bg-green-700 dark:bg-green-600 dark:hover:bg-green-700 text-white"
                  >
                    {isLoading ? (
                      <>
                        <LoaderPinwheel className="h-4 w-4 mr-2 animate-spin" />
                        Processing...
                      </>
                    ) : isInactive ? (
                      <>
                        <RotateCcw className="h-4 w-4 mr-2" />
                        Reinstate Package
                      </>
                    ) : (
                      <>
                        <CheckCircle className="h-4 w-4 mr-2" />
                        Process Payment
                      </>
                    )}
                  </Button>
                  <Button
                    variant="outline"
                    onClick={handleClose}
                    disabled={isLoading}
                    className="h-11"
                  >
                    Cancel
                  </Button>
                </div>
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>

    {/* Confirmation modal — shows the amount before processing the payment */}
    <AlertDialog open={showConfirm} onOpenChange={setShowConfirm}>
      <AlertDialogContent className="max-w-sm!">
        <AlertDialogHeader>
          <AlertDialogTitle>Confirm Payment</AlertDialogTitle>
          <AlertDialogDescription>
            You are about to process a payment of{' '}
            <span className="font-semibold tabular-nums">
              ₱{parseFloat(formData.amount_paid).toFixed(2)}
            </span>{' '}
            for <span className="font-medium">{selectedPackage?.service_package?.name}</span>
            {monthsToPay > 1 ? `, covering ${monthsToPay} months` : ''}
            .
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter className="gap-2">
          <AlertDialogCancel onClick={() => setShowConfirm(false)}>
            Cancel
          </AlertDialogCancel>
          <AlertDialogAction onClick={handleConfirmPayment}>
            Confirm Payment
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
    </>
  )
}

export default ProcessPaymentModal
