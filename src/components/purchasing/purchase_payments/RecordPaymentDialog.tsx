import { useState } from "react"
import {
  recordBatchPayment,
  recordPurchasePayment,
} from "@/services/purchasing.service.ts"
import type {
  PaymentBatch,
  PurchaseOrder,
  RecordPurchasePaymentRequest,
} from "@/types/purchasing.type.ts"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { toast } from "sonner"
import type { AxiosError } from "axios"

interface RecordPaymentDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  purchaseOrder?: PurchaseOrder | null
  paymentBatch?: PaymentBatch | null
  onSuccess: () => void
}

export function RecordPaymentDialog({
  open,
  onOpenChange,
  purchaseOrder,
  paymentBatch,
  onSuccess,
}: RecordPaymentDialogProps) {
  const isBatch = !!paymentBatch
  const referenceId = paymentBatch?.id ?? purchaseOrder?.id ?? ""
  const code = paymentBatch?.code ?? purchaseOrder?.po_number ?? ""
  const supplierName =
    paymentBatch?.supplier?.name ?? purchaseOrder?.supplier?.name ?? ""
  const totalAmount = Number(
    paymentBatch?.total ?? purchaseOrder?.total ?? 0
  )
  const remainingBalance = Number(
    paymentBatch?.remaining_balance ??
      purchaseOrder?.remaining_balance ??
      totalAmount
  )

  const [isSubmitting, setIsSubmitting] = useState<boolean>(false)
  const [errors, setErrors] = useState<Record<string, string[]>>({})

  const [amountPaid, setAmountPaid] = useState<string>(
    String(remainingBalance)
  )
  const [paymentMethod, setPaymentMethod] = useState<"cash" | "cheque">("cash")
  const [bankName, setBankName] = useState<string>("")
  const [checkNumber, setCheckNumber] = useState<string>("")
  const [checkDate, setCheckDate] = useState<string>("")
  const [referenceNumber, setReferenceNumber] = useState<string>("")
  const [paidAt, setPaidAt] = useState<string>(
    new Date().toISOString().split("T")[0]
  )
  const [notes, setNotes] = useState<string>("")

  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!referenceId) return

    setErrors({})
    const numAmount = parseFloat(amountPaid)
    const numRemaining = remainingBalance

    if (isNaN(numAmount) || numAmount <= 0) {
      setErrors({ amount_paid: ["Please enter a valid amount paid."] })
      return
    }

    if (numAmount > numRemaining || numAmount > totalAmount) {
      setErrors({
        amount_paid: [
          "Amount paid cannot exceed remaining balance or total amount.",
        ],
      })
      return
    }

    if (paymentMethod === "cash") {
      if (!referenceNumber) {
        setErrors({
          reference_number: ["Reference number is required for cash payments."],
        })
        return
      }
    } else if (paymentMethod === "cheque") {
      const newErrors: Record<string, string[]> = {}
      if (!bankName) newErrors.bank_name = ["Bank name is required."]
      if (!checkNumber) newErrors.check_number = ["Check number is required."]
      if (!checkDate) newErrors.check_date = ["Check date is required."]
      if (Object.keys(newErrors).length > 0) {
        setErrors(newErrors)
        return
      }
    }

    setIsSubmitting(true)
    try {
      const payload: RecordPurchasePaymentRequest = {
        amount_paid: numAmount,
        payment_method: paymentMethod,
        bank_name: paymentMethod === "cheque" ? bankName : null,
        check_number: paymentMethod === "cheque" ? checkNumber : null,
        check_date: paymentMethod === "cheque" ? checkDate : null,
        reference_number: referenceNumber || null,
        paid_at: paidAt,
        notes: notes || null,
      }

      const response = isBatch
        ? await recordBatchPayment(referenceId, payload)
        : await recordPurchasePayment(referenceId, payload)

      toast.success(response?.message ?? "Payment recorded successfully.")
      onOpenChange(false)
      onSuccess()
    } catch (error) {
      const axiosError = error as AxiosError<{
        message?: string
        errors?: Record<string, string[]>
      }>
      if (
        axiosError.response?.status === 422 &&
        axiosError.response?.data?.errors
      ) {
        setErrors(axiosError.response.data.errors)
      } else {
        toast.error(
          axiosError.response?.data?.message || "Failed to record payment."
        )
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            Record Payment {isBatch ? "for Batch" : "for"} {code}
          </DialogTitle>
          <DialogDescription>
            Supplier: {supplierName} | Remaining Balance: ₱
            {remainingBalance.toLocaleString("en-US", {
              minimumFractionDigits: 2,
            })}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleRecordPayment} className="space-y-4 py-2">
          <div className="space-y-2">
            <Label htmlFor="amount">Amount Paid (₱)</Label>
            <Input
              id="amount"
              type="number"
              step="0.01"
              max={remainingBalance}
              value={amountPaid}
              onChange={(e) => setAmountPaid(e.target.value)}
              required
              aria-invalid={!!errors?.amount_paid}
            />
            {errors?.amount_paid && (
              <p className="mt-1 text-xs text-red-500">
                {errors.amount_paid[0]}
              </p>
            )}
          </div>

          <div className="col-span-full space-y-2">
            <Label htmlFor="payment_method">Payment Method</Label>
            <Select
              value={paymentMethod}
              onValueChange={(val: "cash" | "cheque" | null) =>
                setPaymentMethod(val ?? "cash")
              }
            >
              <SelectTrigger id="payment_method" className="w-full">
                <SelectValue placeholder="Select method" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="cash">Cash</SelectItem>
                <SelectItem value="cheque">Cheque</SelectItem>
              </SelectContent>
            </Select>
            {errors?.payment_method && (
              <p className="mt-1 text-xs text-red-500">
                {errors.payment_method[0]}
              </p>
            )}
          </div>

          {paymentMethod === "cheque" && (
            <>
              <div className="space-y-2">
                <Label htmlFor="bank_name">Bank Name</Label>
                <Input
                  id="bank_name"
                  value={bankName}
                  onChange={(e) => setBankName(e.target.value)}
                  placeholder="e.g. BDO, BPI"
                  required
                  aria-invalid={!!errors?.bank_name}
                />
                {errors?.bank_name && (
                  <p className="mt-1 text-xs text-red-500">
                    {errors.bank_name[0]}
                  </p>
                )}
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label htmlFor="check_number">Check Number</Label>
                  <Input
                    id="check_number"
                    value={checkNumber}
                    onChange={(e) => setCheckNumber(e.target.value)}
                    required
                    aria-invalid={!!errors?.check_number}
                  />
                  {errors?.check_number && (
                    <p className="mt-1 text-xs text-red-500">
                      {errors.check_number[0]}
                    </p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="check_date">Check Date</Label>
                  <Input
                    id="check_date"
                    type="date"
                    value={checkDate}
                    onChange={(e) => setCheckDate(e.target.value)}
                    required
                    aria-invalid={!!errors?.check_date}
                  />
                  {errors?.check_date && (
                    <p className="mt-1 text-xs text-red-500">
                      {errors.check_date[0]}
                    </p>
                  )}
                </div>
              </div>
            </>
          )}

          <div className="space-y-2">
            <Label htmlFor="reference_number">
              Reference Number{" "}
              {paymentMethod === "cash" && (
                <span className="text-red-500">*</span>
              )}
            </Label>
            <Input
              id="reference_number"
              value={referenceNumber}
              onChange={(e) => setReferenceNumber(e.target.value)}
              placeholder="Receipt / Reference No."
              required={paymentMethod === "cash"}
              aria-invalid={!!errors?.reference_number}
            />
            {errors?.reference_number && (
              <p className="mt-1 text-xs text-red-500">
                {errors.reference_number[0]}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="paid_at">Payment Date</Label>
            <Input
              id="paid_at"
              type="date"
              value={paidAt}
              onChange={(e) => setPaidAt(e.target.value)}
              required
              aria-invalid={!!errors?.paid_at}
            />
            {errors?.paid_at && (
              <p className="mt-1 text-xs text-red-500">{errors.paid_at[0]}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="notes">Notes / Remarks</Label>
            <Textarea
              id="notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Optional notes regarding this payment..."
              rows={2}
              aria-invalid={!!errors?.notes}
            />
            {errors?.notes && (
              <p className="mt-1 text-xs text-red-500">{errors.notes[0]}</p>
            )}
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting}
              className="bg-blue-600 text-white hover:bg-blue-700"
            >
              {isSubmitting ? "Recording..." : "Save Payment"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
