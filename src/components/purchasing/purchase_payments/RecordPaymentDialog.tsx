import { useState } from "react"
import { FileText, Loader2, Receipt, Upload, X } from "lucide-react"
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

const formatFileSize = (bytes: number) => {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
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

  // A batch payment settles the period, so its date may never fall before the
  // period's last day.
  const today = new Date().toISOString().split("T")[0]
  const minPaymentDate = isBatch ? (paymentBatch?.end_date ?? null) : null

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
  const [receiptNumber, setReceiptNumber] = useState<string>("")
  const [receiptFile, setReceiptFile] = useState<File | null>(null)
  const [paidAt, setPaidAt] = useState<string>(() =>
    minPaymentDate && today < minPaymentDate ? minPaymentDate : today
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

    // A batch's remaining balance already includes accrued late interest, so
    // the amount due can be higher than the original invoice total. Only cap
    // batch payments at the remaining balance.
    if (isBatch) {
      if (numAmount > numRemaining) {
        setErrors({
          amount_paid: ["Amount paid cannot exceed the remaining balance."],
        })
        return
      }
    } else if (numAmount > numRemaining || numAmount > totalAmount) {
      setErrors({
        amount_paid: [
          "Amount paid cannot exceed remaining balance or total amount.",
        ],
      })
      return
    }

    if (paymentMethod === "cheque") {
      const newErrors: Record<string, string[]> = {}
      if (!referenceNumber) {
        newErrors.reference_number = [
          "Reference number is required for cheque payments.",
        ]
      }
      if (!bankName) newErrors.bank_name = ["Bank name is required."]
      if (!checkNumber) newErrors.check_number = ["Check number is required."]
      if (!checkDate) newErrors.check_date = ["Check date is required."]
      if (Object.keys(newErrors).length > 0) {
        setErrors(newErrors)
        return
      }
    }

    if (minPaymentDate && paidAt < minPaymentDate) {
      setErrors({
        paid_at: [
          `Payment date cannot be earlier than the batch period end date (${minPaymentDate}).`,
        ],
      })
      return
    }

    if (!receiptNumber.trim()) {
      setErrors({ receipt_number: ["The receipt number is required."] })
      return
    }

    if (!receiptFile) {
      setErrors({ receipt_file: ["A receipt upload is required."] })
      return
    }

    setIsSubmitting(true)
    try {
      const payload: RecordPurchasePaymentRequest = {
        amount_paid: numAmount,
        payment_method: paymentMethod,
        bank_name: paymentMethod === "cheque" ? bankName : null,
        check_number: paymentMethod === "cheque" ? checkNumber : null,
        check_date: paymentMethod === "cheque" ? checkDate : null,
        reference_number:
          paymentMethod === "cheque" ? referenceNumber || null : null,
        receipt_number: receiptNumber.trim(),
        receipt_file: receiptFile,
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
      <DialogContent className="flex max-h-[94vh] flex-col gap-0 overflow-hidden p-0 sm:max-w-md">
        <DialogHeader className="shrink-0 border-b bg-gradient-to-br from-muted/60 via-background to-background px-6 py-5">
          <DialogTitle className="flex items-center gap-2.5 text-base">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400">
              <Receipt className="h-4 w-4" />
            </span>
            Record Payment {isBatch ? "for Batch" : "for"} {code}
          </DialogTitle>
          <DialogDescription className="pt-1">
            <span className="font-medium text-foreground">
              {supplierName || "—"}
            </span>{" "}
            · Remaining balance{" "}
            <span className="font-mono font-medium text-foreground">
              ₱
              {remainingBalance.toLocaleString("en-US", {
                minimumFractionDigits: 2,
              })}
            </span>
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={handleRecordPayment}
          className="flex min-h-0 flex-1 flex-col"
        >
          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain px-6 py-5">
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
              <div className="space-y-2">
                <Label htmlFor="reference_number">
                  Reference Number <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="reference_number"
                  value={referenceNumber}
                  onChange={(e) => setReferenceNumber(e.target.value)}
                  placeholder="Cheque / reference no."
                  required
                  aria-invalid={!!errors?.reference_number}
                />
                {errors?.reference_number && (
                  <p className="mt-1 text-xs text-red-500">
                    {errors.reference_number[0]}
                  </p>
                )}
              </div>
            </>
          )}

          {/* Receipt — required */}
          <div className="space-y-2">
            <Label htmlFor="receipt_number">
              Receipt Number <span className="text-red-500">*</span>
            </Label>
            <Input
              id="receipt_number"
              value={receiptNumber}
              onChange={(e) => setReceiptNumber(e.target.value)}
              placeholder="Official receipt no."
              required
              aria-invalid={!!errors?.receipt_number}
            />
            {errors?.receipt_number && (
              <p className="mt-1 text-xs text-red-500">
                {errors.receipt_number[0]}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label>
              Receipt File <span className="text-red-500">*</span>
            </Label>
            <div className="rounded-xl border border-dashed p-4">
              {receiptFile ? (
                <div className="flex items-center justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-2">
                    <FileText className="h-5 w-5 shrink-0 text-blue-500" />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">
                        {receiptFile.name}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {formatFileSize(receiptFile.size)}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setReceiptFile(null)}
                    disabled={isSubmitting}
                    className="rounded-full p-1.5 text-muted-foreground hover:bg-muted"
                    aria-label="Remove receipt"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <label className="flex cursor-pointer flex-col items-center gap-2 text-center">
                  <Upload className="h-6 w-6 text-muted-foreground" />
                  <span className="text-sm text-muted-foreground">
                    Click to upload receipt (PDF, JPG, PNG, WEBP, max 5 MB)
                  </span>
                  <input
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png,.webp"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0]
                      if (file) setReceiptFile(file)
                      e.target.value = ""
                    }}
                    disabled={isSubmitting}
                  />
                </label>
              )}
            </div>
            {errors?.receipt_file && (
              <p className="mt-1 text-xs text-red-500">
                {errors.receipt_file[0]}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="paid_at">Payment Date</Label>
            <Input
              id="paid_at"
              type="date"
              value={paidAt}
              min={minPaymentDate ?? undefined}
              onChange={(e) => setPaidAt(e.target.value)}
              required
              aria-invalid={!!errors?.paid_at}
            />
            {minPaymentDate && (
              <p className="text-xs text-muted-foreground">
                The payment date must be on or after the batch period end date
                ({minPaymentDate}).
              </p>
            )}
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

          </div>

          <DialogFooter className="shrink-0 border-t bg-muted/30 px-6 py-4 pb-6 sm:justify-end">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isSubmitting}
              className="cursor-pointer"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting}
              className="cursor-pointer gap-2 bg-blue-600 text-white hover:bg-blue-700"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Recording…
                </>
              ) : (
                "Save Payment"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
