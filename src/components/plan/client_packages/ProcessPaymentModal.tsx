import { useState, useEffect } from "react"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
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
import { LoaderPinwheel, CheckCircle, AlertCircle, CreditCard, Wallet, Building2, Smartphone } from "lucide-react"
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
  return invoice.status === 'pending'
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

  const pkgDetail = selectedPackage?.details?.[0]
  const remainingBalance = pkgDetail?.remaining_balance || 0
  const hasPendingInvoice = pendingInvoice !== null
  const isFullyPaid = Number(remainingBalance) === 0

  // Reset state when modal opens
  useEffect(() => {
    if (open && selectedPackage) {
      setError(null)
      setSuccess(false)
      setFormData({
        amount_paid: '',
        payment_method: 'cash',
        reference_number: '',
        notes: '',
      })
      checkForPendingInvoice()
    }
  }, [open, selectedPackage])

  // Update pending invoice when package data changes
  useEffect(() => {
    if (selectedPackage && open) {
      checkForPendingInvoice()
    }
  }, [selectedPackage, open, pkgDetail?.payment_invoices])

  const checkForPendingInvoice = () => {
    if (!selectedPackage) return

    const invoices = pkgDetail?.payment_invoices || []
    const pending = invoices.find((inv) => isInvoicePending(inv))
    setPendingInvoice(pending || null)
  }

  const handleProcessPayment = async () => {
    if (!pendingInvoice) return

    const amountPaid = parseFloat(formData.amount_paid)
    if (isNaN(amountPaid) || amountPaid <= 0) {
      setError("Please enter a valid payment amount")
      return
    }

    if (amountPaid > Number(remainingBalance)) {
      setError(`Amount cannot exceed remaining balance of ${formatCurrency(remainingBalance)}`)
      return
    }

    setIsLoading(true)
    setError(null)

    try {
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

  if (!selectedPackage || !pkgDetail) return null

  const maxPaymentAmount = Math.min(
    Number(remainingBalance),
    Number(pkgDetail.payment_amount) || Number(remainingBalance)
  )

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-2xl! max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold">Process Payment</DialogTitle>
          <DialogDescription className="text-base">
            Process a payment for <span className="font-medium text-foreground">{selectedPackage.service_package?.name}</span>
          </DialogDescription>
        </DialogHeader>

        <div className="py-4 space-y-4">
          {/* Package Summary */}
          <div className="grid grid-cols-2 gap-3 bg-muted/30 dark:bg-muted/20 p-4 rounded-lg border border-border/50">
            <div>
              <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider">Package</p>
              <p className="font-semibold text-sm mt-0.5">{selectedPackage.service_package?.name}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider">Total Amount</p>
              <p className="font-semibold text-sm mt-0.5">{formatCurrency(pkgDetail.total_amount)}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider">Remaining Balance</p>
              <p className={`font-semibold text-sm mt-0.5 ${isFullyPaid ? 'text-green-600 dark:text-green-400' : 'text-amber-600 dark:text-amber-400'}`}>
                {formatCurrency(remainingBalance)}
              </p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider">Payment Progress</p>
              <p className="font-semibold text-sm mt-0.5">{pkgDetail.payment_progress || 0}%</p>
            </div>
            <div className="col-span-2">
              <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider">Installment Amount</p>
              <p className="font-semibold text-sm mt-0.5">{formatCurrency(pkgDetail.payment_amount || 0)}</p>
            </div>
          </div>

          {/* Status Messages */}
          {error && (
            <Alert variant="destructive" className="border-destructive/50">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {success && !error && (
            <Alert className="border-green-500/50 bg-green-50 dark:bg-green-950/30 text-green-700 dark:text-green-300">
              <CheckCircle className="h-4 w-4" />
              <AlertDescription>Payment processed successfully!</AlertDescription>
            </Alert>
          )}

          {/* Fully Paid Status */}
          {isFullyPaid && !hasPendingInvoice && (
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
          {!hasPendingInvoice && !isFullyPaid && !success && (
            <Alert className="border-amber-500/50 bg-amber-50 dark:bg-amber-950/30 text-amber-700 dark:text-amber-300">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                No pending invoice found for this package.
              </AlertDescription>
            </Alert>
          )}

          {/* Pending Invoice Status */}
          {hasPendingInvoice && (
            <Alert className="border-amber-500/50 bg-amber-50 dark:bg-amber-950/30 text-amber-700 dark:text-amber-300">
              <AlertDescription className="space-y-1">
                <div className="flex justify-between items-center">
                  <span>
                    Pending Invoice: <strong className="font-mono">{pendingInvoice.inv_number}</strong>
                  </span>
                  <span className="text-sm">
                    Status: <span className="capitalize font-medium">{pendingInvoice.status}</span>
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground">
                    Amount Due: <strong>{formatCurrency(pendingInvoice.amount_due)}</strong>
                  </span>
                  {pendingInvoice.due_date && (
                    <span className="text-xs text-muted-foreground">
                      Due: {new Date(pendingInvoice.due_date).toLocaleDateString()}
                    </span>
                  )}
                </div>
              </AlertDescription>
            </Alert>
          )}

          {/* Payment Form */}
          {hasPendingInvoice && !success && (
            <div className="space-y-4">
              <div className="bg-amber-50 dark:bg-amber-950/30 p-4 rounded-lg border border-amber-200 dark:border-amber-800/50">
                <div className="flex items-center gap-2">
                  <AlertCircle className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                  <p className="text-sm text-amber-700 dark:text-amber-300 font-medium">
                    Process payment for invoice: <strong className="font-mono">{pendingInvoice.inv_number}</strong>
                  </p>
                </div>
              </div>

              <div className="space-y-4">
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
                      disabled={isLoading}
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
                    disabled={isLoading}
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
                      disabled={isLoading}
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
                    disabled={isLoading}
                  />
                </div>

                <div className="flex gap-3 pt-2">
                  <Button
                    onClick={handleProcessPayment}
                    disabled={isLoading || !formData.amount_paid || parseFloat(formData.amount_paid) <= 0}
                    className="flex-1 h-11 bg-green-600 hover:bg-green-700 dark:bg-green-600 dark:hover:bg-green-700 text-white"
                  >
                    {isLoading ? (
                      <>
                        <LoaderPinwheel className="h-4 w-4 mr-2 animate-spin" />
                        Processing...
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
  )
}

export default ProcessPaymentModal