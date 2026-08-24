// components/plan/ViewClientModal/InvoicesTable.tsx

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Loader2, FileText, X, Clock, CheckCircle, AlertCircle, CreditCard } from "lucide-react"
import { toast } from "sonner"
import type { PaymentInvoice } from "@/types/plan.type"
import { processPayment } from "@/services/plan.service"

interface InvoicesTableProps {
  invoices: PaymentInvoice[]
  packageDetailId: number
  onRefresh: () => void
}

export const InvoicesTable = ({ invoices, onRefresh }: InvoicesTableProps) => {
  const [isProcessing, setIsProcessing] = useState<number | null>(null)
  const [selectedInvoice, setSelectedInvoice] = useState<PaymentInvoice | null>(null)
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false)
  const [paymentAmount, setPaymentAmount] = useState<string>('')
  const [paymentMethod, setPaymentMethod] = useState<'gcash' | 'credit_card' | 'cash' | 'bank_transfer'>('cash')
  const [referenceNumber, setReferenceNumber] = useState<string>('')

  const openPaymentModal = (invoice: PaymentInvoice) => {
    setSelectedInvoice(invoice)
    const balance = invoice.amount_due - invoice.amount_paid
    setPaymentAmount(balance.toString())
    setPaymentMethod('cash')
    setReferenceNumber('')
    setIsPaymentModalOpen(true)
  }

  const closePaymentModal = () => {
    setIsPaymentModalOpen(false)
    setSelectedInvoice(null)
    setPaymentAmount('')
    setPaymentMethod('cash')
    setReferenceNumber('')
  }

  const handleProcessPayment = async () => {
    if (!selectedInvoice) return

    const amount = parseFloat(paymentAmount)
    if (!paymentAmount || amount <= 0) {
      toast.error('Please enter a valid payment amount')
      return
    }

    const maxAmount = selectedInvoice.amount_due - selectedInvoice.amount_paid
    if (amount > maxAmount) {
      toast.error(`Payment amount cannot exceed ${formatCurrency(maxAmount)}`)
      return
    }

    setIsProcessing(selectedInvoice.id)
    try {
      await processPayment(selectedInvoice.id, {
        amount_paid: amount,
        payment_method: paymentMethod,
        reference_number: referenceNumber || null,
        notes: null,
      })
      toast.success(`Payment of ${formatCurrency(amount)} processed successfully!`)
      closePaymentModal()
      onRefresh()
    } catch (error: any) {
      console.error('❌ Payment error:', error)
      
      let errorMessage = 'Failed to process payment'
      
      if (error.response?.data?.message) {
        errorMessage = error.response.data.message
      } else if (error.response?.data?.data?.message) {
        errorMessage = error.response.data.data.message
      } else if (error.message) {
        errorMessage = error.message
      }
      
      toast.error(errorMessage)
    } finally {
      setIsProcessing(null)
    }
  }

  if (invoices.length === 0) {
    return (
      <div className="text-center py-6 text-muted-foreground">
        <FileText className="h-8 w-8 mx-auto mb-2 opacity-50" />
        <p className="text-sm">No invoices created yet</p>
        <p className="text-xs">Click "Generate Invoice" to create an invoice</p>
      </div>
    )
  }

  const formatCurrency = (amount: number | string): string => {
    if (!amount && amount !== 0) return "₱0.00"
    const num = typeof amount === 'string' ? parseFloat(amount.replace(/,/g, '')) : amount
    if (isNaN(num)) return "₱0.00"
    return `₱${num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
  }

  const getInvoiceStatusVariant = (status: string): 'default' | 'secondary' | 'destructive' | 'outline' => {
    switch (status) {
      case 'paid':
        return 'default'
      case 'pending':
        return 'secondary'
      case 'overdue':
        return 'destructive'
      case 'cancelled':
        return 'outline'
      default:
        return 'secondary'
    }
  }

  const getInvoiceStatusIcon = (status: string) => {
    switch (status) {
      case 'paid':
        return <CheckCircle className="h-3.5 w-3.5" />
      case 'pending':
        return <Clock className="h-3.5 w-3.5" />
      case 'overdue':
        return <AlertCircle className="h-3.5 w-3.5" />
      case 'cancelled':
        return <X className="h-3.5 w-3.5" />
      default:
        return null
    }
  }

  // Sort invoices by installment number
  const sortedInvoices = [...invoices].sort((a, b) => a.installment_number - b.installment_number)

  return (
    <>
      <div className="space-y-2">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="text-xs">Invoice #</TableHead>
              <TableHead className="text-xs">Installment</TableHead>
              <TableHead className="text-xs text-right">Amount Due</TableHead>
              <TableHead className="text-xs text-right">Amount Paid</TableHead>
              <TableHead className="text-xs text-right">Balance</TableHead>
              <TableHead className="text-xs">Status</TableHead>
              <TableHead className="text-xs text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {sortedInvoices.map((invoice) => {
              const balance = invoice.amount_due - invoice.amount_paid
              const isCancelled = invoice.status === 'cancelled'
              const isPaid = invoice.status === 'paid'
              const isPending = invoice.status === 'pending' || invoice.status === 'overdue'

              return (
                <TableRow key={invoice.id} className={isCancelled ? 'opacity-60' : ''}>
                  <TableCell className="font-medium text-xs">{invoice.inv_number}</TableCell>
                  <TableCell className="text-xs">#{invoice.installment_number}</TableCell>
                  <TableCell className="text-xs text-right">{formatCurrency(invoice.amount_due)}</TableCell>
                  <TableCell className="text-xs text-right">{formatCurrency(invoice.amount_paid)}</TableCell>
                  <TableCell className="text-xs text-right">
                    <span className={balance > 0 ? 'text-amber-600' : 'text-green-600'}>
                      {formatCurrency(balance)}
                    </span>
                  </TableCell>
                  <TableCell>
                    <Badge variant={getInvoiceStatusVariant(invoice.status)} className="text-xs gap-1">
                      {getInvoiceStatusIcon(invoice.status)}
                      {invoice.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-1">
                      {isPending && (
                        <>
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-7 px-2 text-xs"
                            onClick={() => openPaymentModal(invoice)}
                            disabled={balance <= 0}
                          >
                            <CreditCard className="h-3 w-3 mr-1" />
                            Pay
                          </Button>
                        </>
                      )}
                      {isPaid && (
                        <span className="text-xs text-green-600">Completed</span>
                      )}
                      {isCancelled && (
                        <span className="text-xs text-muted-foreground">Cancelled</span>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      </div>

      {/* Payment Modal */}
      <Dialog open={isPaymentModalOpen} onOpenChange={closePaymentModal}>
        <DialogContent className="sm:max-w-106.25">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <CreditCard className="h-5 w-5" />
              Process Payment
            </DialogTitle>
            <DialogDescription>
              Enter payment details for invoice {selectedInvoice?.inv_number}
            </DialogDescription>
          </DialogHeader>

          {selectedInvoice && (
            <div className="space-y-4 py-2">
              {/* Invoice Summary */}
              <div className="rounded-lg bg-muted/50 p-3 space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Invoice Number:</span>
                  <span className="font-medium">{selectedInvoice.inv_number}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Installment:</span>
                  <span className="font-medium">#{selectedInvoice.installment_number}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Amount Due:</span>
                  <span className="font-medium">{formatCurrency(selectedInvoice.amount_due)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Amount Paid:</span>
                  <span className="font-medium">{formatCurrency(selectedInvoice.amount_paid)}</span>
                </div>
                <div className="flex justify-between text-sm border-t pt-2">
                  <span className="text-muted-foreground">Balance Due:</span>
                  <span className="font-bold text-primary">
                    {formatCurrency(selectedInvoice.amount_due - selectedInvoice.amount_paid)}
                  </span>
                </div>
              </div>

              {/* Payment Form */}
              <div className="space-y-3">
                <div className="space-y-2">
                  <Label htmlFor="payment_amount">Payment Amount</Label>
                  <Input
                    id="payment_amount"
                    type="number"
                    step="0.01"
                    min="0.01"
                    max={selectedInvoice.amount_due - selectedInvoice.amount_paid}
                    placeholder="Enter amount"
                    value={paymentAmount}
                    onChange={(e) => setPaymentAmount(e.target.value)}
                  />
                  <p className="text-xs text-muted-foreground">
                    Max: {formatCurrency(selectedInvoice.amount_due - selectedInvoice.amount_paid)}
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="payment_method">Payment Method</Label>
                  <Select
                    value={paymentMethod}
                    onValueChange={(val: any) => setPaymentMethod(val)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select payment method" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="cash">Cash</SelectItem>
                      <SelectItem value="gcash">GCash</SelectItem>
                      <SelectItem value="credit_card">Credit Card</SelectItem>
                      <SelectItem value="bank_transfer">Bank Transfer</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="reference_number">Reference Number (Optional)</Label>
                  <Input
                    id="reference_number"
                    placeholder="OR number, transaction ID, etc."
                    value={referenceNumber}
                    onChange={(e) => setReferenceNumber(e.target.value)}
                  />
                </div>
              </div>
            </div>
          )}

          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={closePaymentModal}>
              Cancel
            </Button>
            <Button 
              onClick={handleProcessPayment} 
              disabled={isProcessing === selectedInvoice?.id || !paymentAmount}
            >
              {isProcessing === selectedInvoice?.id ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  Processing...
                </>
              ) : (
                `Pay ${paymentAmount ? formatCurrency(parseFloat(paymentAmount)) : ''}`
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}