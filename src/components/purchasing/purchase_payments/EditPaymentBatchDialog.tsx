import { useState } from "react"
import { updatePaymentBatch } from "@/services/purchasing.service.ts"
import type {
  PaymentBatch,
  UpdatePaymentBatchRequest,
} from "@/types/purchasing.type.ts"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { toast } from "sonner"
import { AlertCircle } from "lucide-react"
import type { AxiosError } from "axios"

interface EditPaymentBatchDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  batch: PaymentBatch
  onSuccess: () => void
}

export function EditPaymentBatchDialog({
  open,
  onOpenChange,
  batch,
  onSuccess,
}: EditPaymentBatchDialogProps) {
  const [form, setForm] = useState<UpdatePaymentBatchRequest>({
    start_date: batch.start_date?.slice(0, 10) ?? "",
    end_date: batch.end_date?.slice(0, 10) ?? "",
    cutoff_time: batch.cutoff_time?.slice(0, 5) ?? "12:00",
    due_date: batch.due_date ? batch.due_date.slice(0, 10) : "",
    late_rate_percent:
      batch.late_rate_percent !== null && batch.late_rate_percent !== undefined
        ? Number(batch.late_rate_percent)
        : 0,
  })
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false)
  const [errors, setErrors] = useState<Record<string, string[]>>({})

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrors({})

    const localErrors: Record<string, string[]> = {}
    if (!form.start_date) localErrors.start_date = ["The start date is required."]
    if (!form.end_date) localErrors.end_date = ["The end date is required."]
    if (form.start_date && form.end_date && form.end_date < form.start_date) {
      localErrors.end_date = ["The end date must not be before the start date."]
    }

    if (form.due_date && form.end_date && form.due_date < form.end_date) {
      localErrors.due_date = [
        "The due date cannot be earlier than the batch period's end date.",
      ]
    }

    const rate = form.late_rate_percent ?? 0
    if (rate < 0 || rate > 100) {
      localErrors.late_rate_percent = [
        "The late interest rate must be between 0 and 100.",
      ]
    }

    if (Object.keys(localErrors).length > 0) {
      setErrors(localErrors)
      return
    }

    setIsSubmitting(true)
    try {
      const response = await updatePaymentBatch(batch.id, form)
      toast.success(response?.message ?? "Payment batch updated successfully.")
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
          axiosError.response?.data?.message || "Failed to update payment batch."
        )
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[90vh] flex-col gap-0 overflow-hidden p-0 sm:max-w-md">
        <DialogHeader className="shrink-0 border-b bg-gradient-to-b from-muted/60 to-muted/20 px-6 py-5 text-left">
          <DialogTitle>Edit Payment Batch</DialogTitle>
          <DialogDescription>
            Edit the period, cutoff time and payment terms. Changing the period
            re-evaluates which net 15 orders belong to this batch.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-6 py-5">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label htmlFor="start_date">Start Date</Label>
                <Input
                  id="start_date"
                  type="date"
                  value={form.start_date}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, start_date: e.target.value }))
                  }
                  aria-invalid={!!errors?.start_date}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="end_date">End Date (Cutoff)</Label>
                <Input
                  id="end_date"
                  type="date"
                  value={form.end_date}
                  onChange={(e) => {
                    const endDate = e.target.value
                    setForm((prev) => ({
                      ...prev,
                      end_date: endDate,
                      // Keep the due date on or after the cutoff date.
                      due_date:
                        prev.due_date && endDate && prev.due_date < endDate
                          ? endDate
                          : prev.due_date,
                    }))
                  }}
                  aria-invalid={!!errors?.end_date}
                />
              </div>
            </div>

            {(errors?.start_date || errors?.end_date) && (
              <div className="flex items-start gap-2 rounded-md border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-600 dark:text-red-500">
                <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span>{errors.start_date?.[0] ?? errors.end_date?.[0]}</span>
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="cutoff_time">Cutoff Time</Label>
              <Input
                id="cutoff_time"
                type="time"
                value={form.cutoff_time}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, cutoff_time: e.target.value }))
                }
                aria-invalid={!!errors?.cutoff_time}
              />
              {errors?.cutoff_time && (
                <p className="mt-1 text-xs text-red-500">
                  {errors.cutoff_time[0]}
                </p>
              )}
            </div>

            {/* Payment terms */}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label htmlFor="due_date">Payment Due Date</Label>
                <Input
                  id="due_date"
                  type="date"
                  min={form.end_date || undefined}
                  value={form.due_date ?? ""}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, due_date: e.target.value }))
                  }
                  aria-invalid={!!errors?.due_date}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="late_rate_percent">
                  Late Interest (% / day)
                </Label>
                <Input
                  id="late_rate_percent"
                  type="number"
                  min="0"
                  max="100"
                  step="0.01"
                  value={form.late_rate_percent ?? 0}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      late_rate_percent:
                        e.target.value === "" ? 0 : Number(e.target.value),
                    }))
                  }
                  aria-invalid={!!errors?.late_rate_percent}
                />
              </div>
            </div>

            {(errors?.due_date || errors?.late_rate_percent) && (
              <div className="flex items-start gap-2 rounded-md border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-600 dark:text-red-500">
                <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span>
                  {errors.due_date?.[0] ?? errors.late_rate_percent?.[0]}
                </span>
              </div>
            )}
          </div>

          <DialogFooter className="mx-0 mb-0 shrink-0 border-t bg-muted/30 px-6 py-4">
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
              {isSubmitting ? "Saving..." : "Save Changes"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
