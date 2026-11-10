import { useState } from "react"
import type { Dispatch, SetStateAction } from "react"
import type { AxiosError } from "axios"
import { toast } from "sonner"
import { Banknote, Info } from "lucide-react"
import type { PayrollPeriod } from "@/types/hris.type.ts"
import { requestPayrollDisbursement } from "@/services/hris.service.ts"
import { formatPeriodRange } from "@/lib/week.ts"
import { Button } from "@/components/ui/button.tsx"
import { Input } from "@/components/ui/input.tsx"
import { Label } from "@/components/ui/label.tsx"
import { Spinner } from "@/components/ui/spinner.tsx"
import { Textarea } from "@/components/ui/textarea.tsx"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog.tsx"

interface Props {
  open: boolean
  setOpen: Dispatch<SetStateAction<boolean>>
  period: PayrollPeriod
  /**
   * The amount that will be requested: the net total of the period's payslips,
   * or the shortfall when topping up an already-released balance.
   */
  amount: number
  /** The cash still owed across the period's unpaid payslips. */
  outstandingNet: number
  /** The cash already released and still on hand for the period. */
  availableBalance: number
  /** True when this request adds to an already-released balance. */
  topUp: boolean
  onSuccess?: () => void
}

const formatPeso = (value: number) =>
  `₱${Number(value).toLocaleString("en-PH", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`

const defaultRequiredDate = () => {
  const date = new Date()
  date.setDate(date.getDate() + 3)
  return date.toISOString().split("T")[0]
}

const resolveErrorMessage = (error: unknown, fallback: string) => {
  const axiosError = error as AxiosError<{
    message?: string
    errors?: Record<string, string[]>
  }>
  const data = axiosError.response?.data
  const firstFieldError = data?.errors
    ? Object.values(data.errors).flat().find(Boolean)
    : undefined
  return data?.message ?? firstFieldError ?? fallback
}

/**
 * Raise a cash disbursement request for a payroll period. When cash has already
 * been released, this tops it up by the shortfall against the unpaid payslips.
 * The amount is computed server-side, so it is shown here read-only.
 */
const PayrollDisbursementDialog = ({
  open,
  setOpen,
  period,
  amount,
  outstandingNet,
  availableBalance,
  topUp,
  onSuccess,
}: Props) => {
  const isTopUp = topUp
  const [loading, setLoading] = useState(false)
  const [errors, setErrors] = useState<Record<string, string[]> | null>(null)
  const [requiredDate, setRequiredDate] = useState(defaultRequiredDate)
  const [remarks, setRemarks] = useState("")
  const [wasOpen, setWasOpen] = useState(open)

  // Reset the form each time the dialog opens.
  if (open !== wasOpen) {
    setWasOpen(open)

    if (open) {
      setErrors(null)
      setRequiredDate(defaultRequiredDate())
      setRemarks("")
    }
  }

  function handleOpenChange(next: boolean) {
    if (loading && !next) return
    setOpen(next)
  }

  async function handleSubmit() {
    if (!requiredDate) {
      toast.error("Please select the required disbursement date")
      return
    }

    setLoading(true)
    setErrors(null)

    try {
      const response = await requestPayrollDisbursement(period.id, {
        required_disbursement_date: requiredDate,
        // Payroll is always paid in cash.
        payment_method: "cash",
        remarks: remarks || null,
      })

      toast.success(response?.message ?? "Cash disbursement request created")
      setOpen(false)
      onSuccess?.()
    } catch (error) {
      const axiosError = error as AxiosError<{
        errors?: Record<string, string[]>
      }>
      setErrors(axiosError.response?.data?.errors ?? null)
      toast.error(resolveErrorMessage(error, "Failed to request disbursement"))
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-xl">Request Cash Disbursement</DialogTitle>
          <DialogDescription>
            {isTopUp
              ? `Request the extra cash still needed to pay the finalized payslips in ${formatPeriodRange(
                  period.start_date,
                  period.end_date
                )}.`
              : `Request the cash needed to pay every finalized payslip in ${formatPeriodRange(
                  period.start_date,
                  period.end_date
                )}.`}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="flex items-start gap-2.5 rounded-xl border border-primary/15 bg-primary/5 p-3">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
            <p className="text-xs leading-relaxed text-muted-foreground">
              Your request will be sent to an administrator for approval and
              fund release.
            </p>
          </div>

          {errors && Object.keys(errors).length > 0 && (
            <div className="space-y-1 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2">
              {Object.entries(errors).flatMap(([field, messages]) =>
                messages.map((message) => (
                  <p
                    key={`${field}-${message}`}
                    className="text-sm text-destructive"
                  >
                    {message}
                  </p>
                ))
              )}
            </div>
          )}

          <div className="space-y-2">
            <Label>Amount to disburse</Label>
            <div className="flex items-center justify-between rounded-xl border bg-muted/40 px-3 py-2.5">
              <span className="flex items-center gap-2 text-xs font-medium tracking-wider text-muted-foreground uppercase">
                <Banknote className="h-3.5 w-3.5" />
                {isTopUp ? "Additional amount needed" : "Net total of payslips"}
              </span>
              <span className="text-sm font-semibold text-primary tabular-nums">
                {formatPeso(amount)}
              </span>
            </div>
            <p className="text-xs text-muted-foreground">
              {isTopUp
                ? `Outstanding ${formatPeso(outstandingNet)} less the available balance of ${formatPeso(
                    availableBalance
                  )}. Computed from the period's payslips and cannot be edited.`
                : "This amount is computed from the period's finalized payslips and cannot be edited."}
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="disburse-required-date">
              Required disbursement date
            </Label>
            <Input
              id="disburse-required-date"
              type="date"
              min={new Date().toISOString().split("T")[0]}
              value={requiredDate}
              onChange={(e) => setRequiredDate(e.target.value)}
              disabled={loading}
              aria-invalid={!!errors?.["required_disbursement_date"]}
            />
          </div>

          <div className="space-y-2">
            <Label>Payment method</Label>
            <div className="flex items-center justify-between rounded-xl border bg-muted/40 px-3 py-2.5">
              <span className="flex items-center gap-2 text-xs font-medium tracking-wider text-muted-foreground uppercase">
                <Banknote className="h-3.5 w-3.5" />
                Payment method
              </span>
              <span className="text-sm font-semibold text-foreground">Cash</span>
            </div>
            <p className="text-xs text-muted-foreground">
              Payroll disbursements are issued in cash only.
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="disburse-remarks">Remarks</Label>
            <Textarea
              id="disburse-remarks"
              rows={3}
              placeholder="Optional additional notes..."
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              disabled={loading}
              aria-invalid={!!errors?.["remarks"]}
            />
          </div>

          <DialogFooter className="sm:justify-end">
            <Button
              type="button"
              variant="outline"
              onClick={() => handleOpenChange(false)}
              disabled={loading}
            >
              Cancel
            </Button>
            <Button
              type="button"
              className="cursor-pointer"
              onClick={handleSubmit}
              disabled={loading}
            >
              {loading ? (
                <>
                  <Spinner className="mr-2" />
                  Submitting…
                </>
              ) : (
                "Submit Request"
              )}
            </Button>
          </DialogFooter>
        </div>
      </DialogContent>
    </Dialog>
  )
}

export default PayrollDisbursementDialog
