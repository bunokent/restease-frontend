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
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Edit Payment Batch</DialogTitle>
          <DialogDescription>
            Only the period and cutoff time can be edited. Changing the period
            re-evaluates which credit orders belong to this batch.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 py-2">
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
              <Label htmlFor="end_date">End Date (Cutoff / Due)</Label>
              <Input
                id="end_date"
                type="date"
                value={form.end_date}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, end_date: e.target.value }))
                }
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
              {isSubmitting ? "Saving..." : "Save Changes"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
