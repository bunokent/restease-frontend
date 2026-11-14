import { useState } from "react"
import { createPaymentBatch } from "@/services/purchasing.service.ts"
import type {
  CreatePaymentBatchRequest,
  SupplierOption,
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from "@/components/ui/select"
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
import { toast } from "sonner"
import { AlertCircle, Plus, X } from "lucide-react"
import type { AxiosError } from "axios"

interface CreatePaymentBatchDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  suppliers: SupplierOption[]
  onSuccess: () => void
}

const emptyForm: CreatePaymentBatchRequest = {
  supplier_id: "",
  start_date: "",
  end_date: "",
  interest_start_date: null,
  late_rate_percent: null,
}

export function CreatePaymentBatchDialog({
  open,
  onOpenChange,
  suppliers,
  onSuccess,
}: CreatePaymentBatchDialogProps) {
  const [form, setForm] = useState<CreatePaymentBatchRequest>(emptyForm)
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false)
  const [errors, setErrors] = useState<Record<string, string[]>>({})
  const [confirmOpen, setConfirmOpen] = useState<boolean>(false)
  // Late interest is opt-in: the fields stay hidden until the custodian adds it.
  const [interestEnabled, setInterestEnabled] = useState<boolean>(false)

  const supplierName =
    suppliers.find((supplier) => supplier.id === form.supplier_id)?.name ?? ""

  const handleOpenChange = (next: boolean) => {
    if (next) {
      setForm(emptyForm)
      setErrors({})
      setConfirmOpen(false)
      setInterestEnabled(false)
    }
    onOpenChange(next)
  }

  const addInterest = () => {
    setInterestEnabled(true)
    setForm((prev) => ({
      ...prev,
      // Seed the interest start date with the cutoff date by default.
      interest_start_date: prev.interest_start_date ?? prev.end_date ?? "",
      late_rate_percent: prev.late_rate_percent ?? 0,
    }))
  }

  const removeInterest = () => {
    setInterestEnabled(false)
    setErrors((prev) => {
      const rest = { ...prev }
      delete rest.interest_start_date
      delete rest.late_rate_percent
      return rest
    })
    setForm((prev) => ({
      ...prev,
      interest_start_date: null,
      late_rate_percent: null,
    }))
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setErrors({})

    const localErrors: Record<string, string[]> = {}
    if (!form.supplier_id) localErrors.supplier_id = ["Please select a supplier."]
    if (!form.start_date) localErrors.start_date = ["The start date is required."]
    if (!form.end_date) localErrors.end_date = ["The end date is required."]
    if (
      form.start_date &&
      form.end_date &&
      form.end_date < form.start_date
    ) {
      localErrors.end_date = ["The end date must not be before the start date."]
    }

    // Only validate the interest terms when the custodian opted into them.
    if (interestEnabled) {
      if (!form.interest_start_date) {
        localErrors.interest_start_date = ["The interest start date is required."]
      } else if (form.end_date && form.interest_start_date < form.end_date) {
        localErrors.interest_start_date = [
          "The interest start date cannot be earlier than the batch period's end date.",
        ]
      }

      const rate = Number(form.late_rate_percent)
      if (
        form.late_rate_percent === null ||
        form.late_rate_percent === undefined ||
        Number.isNaN(rate)
      ) {
        localErrors.late_rate_percent = ["The late interest rate is required."]
      } else if (rate < 0 || rate > 100) {
        localErrors.late_rate_percent = [
          "The late interest rate must be between 0 and 100.",
        ]
      }
    }

    if (Object.keys(localErrors).length > 0) {
      setErrors(localErrors)
      return
    }

    // Everything checks out — confirm before committing, since the batch is
    // locked once created.
    setConfirmOpen(true)
  }

  const confirmCreate = async () => {
    setIsSubmitting(true)
    try {
      // Drop the interest terms entirely when the custodian did not add them.
      const payload: CreatePaymentBatchRequest = { ...form }
      if (!interestEnabled) {
        delete payload.interest_start_date
        delete payload.late_rate_percent
      }

      const response = await createPaymentBatch(payload)
      toast.success(response?.message ?? "Payment batch created successfully.")
      setConfirmOpen(false)
      onOpenChange(false)
      onSuccess()
    } catch (error) {
      const axiosError = error as AxiosError<{
        message?: string
        errors?: Record<string, string[]>
      }>
      setConfirmOpen(false)
      if (axiosError.response?.status === 422 && axiosError.response?.data?.errors) {
        setErrors(axiosError.response.data.errors)
      } else {
        toast.error(
          axiosError.response?.data?.message || "Failed to create payment cycle."
        )
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <>
      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent className="flex max-h-[90vh] flex-col gap-0 overflow-hidden p-0 sm:max-w-md">
        <DialogHeader className="shrink-0 border-b bg-gradient-to-b from-muted/60 to-muted/20 px-6 py-5 text-left">
          <DialogTitle>Create Batch Period</DialogTitle>
          <DialogDescription>
            Group a supplier's net 15 purchases into a cutoff period. Late
            payment interest is optional — add it if the batch should be charged
            monthly on its outstanding balance.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-6 py-5">
            <div className="space-y-2">
              <Label htmlFor="supplier_id">Supplier</Label>
              <Select
                value={form.supplier_id}
                onValueChange={(val) =>
                  setForm((prev) => ({ ...prev, supplier_id: val ?? "" }))
                }
              >
                <SelectTrigger id="supplier_id" className="w-full" aria-invalid={!!errors?.supplier_id}>
                  {form.supplier_id ? (
                    <span
                      data-slot="select-value"
                      className="flex flex-1 text-left"
                    >
                      {suppliers.find(
                        (supplier) => supplier.id === form.supplier_id
                      )?.name ?? form.supplier_id}
                    </span>
                  ) : (
                    <span
                      data-slot="select-value"
                      className="flex flex-1 text-left text-muted-foreground"
                    >
                      Select supplier
                    </span>
                  )}
                </SelectTrigger>
                <SelectContent>
                  {suppliers.length > 0 ? (
                    suppliers.map((supplier) => (
                      <SelectItem key={supplier.id} value={supplier.id}>
                        {supplier.name}
                      </SelectItem>
                    ))
                  ) : (
                    <SelectItem value="__none" disabled>
                      No suppliers available
                    </SelectItem>
                  )}
                </SelectContent>
              </Select>
              {errors?.supplier_id && (
                <p className="mt-1 text-xs text-red-500">{errors.supplier_id[0]}</p>
              )}
            </div>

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
                      // Default the interest to start on the cutoff date while
                      // interest is enabled.
                      interest_start_date: interestEnabled
                        ? prev.interest_start_date || endDate
                        : null,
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

            {/* Late payment interest is optional — added on demand. */}
            {interestEnabled ? (
              <div className="space-y-3 rounded-md border bg-muted/30 p-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-medium">Late payment interest</p>
                    <p className="text-xs text-muted-foreground">
                      Charged monthly on the outstanding balance.
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-7 shrink-0 px-2 text-xs text-muted-foreground hover:text-foreground"
                    onClick={removeInterest}
                  >
                    <X className="mr-1 h-3.5 w-3.5" />
                    Remove
                  </Button>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2">
                    <Label htmlFor="interest_start_date">
                      Interest Start Date
                    </Label>
                    <Input
                      id="interest_start_date"
                      type="date"
                      min={form.end_date || undefined}
                      value={form.interest_start_date ?? ""}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          interest_start_date: e.target.value,
                        }))
                      }
                      aria-invalid={!!errors?.interest_start_date}
                    />
                    <p className="text-xs text-muted-foreground">
                      Defaults to the cutoff date; cannot be earlier.
                    </p>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="late_rate_percent">
                      Late Interest (% / month)
                    </Label>
                    <Input
                      id="late_rate_percent"
                      type="number"
                      min="0"
                      max="100"
                      step="0.01"
                      value={form.late_rate_percent ?? ""}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          late_rate_percent:
                            e.target.value === "" ? null : Number(e.target.value),
                        }))
                      }
                      aria-invalid={!!errors?.late_rate_percent}
                    />
                  </div>
                </div>

                {(errors?.interest_start_date || errors?.late_rate_percent) && (
                  <div className="flex items-start gap-2 rounded-md border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-600 dark:text-red-500">
                    <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    <span>
                      {errors.interest_start_date?.[0] ??
                        errors.late_rate_percent?.[0]}
                    </span>
                  </div>
                )}

                {/* These terms are fixed once the batch exists. */}
                <div className="flex items-start gap-2 rounded-md border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-700 dark:text-amber-400">
                  <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  <span>
                    The interest start date and interest rate are locked once the
                    batch is created and cannot be edited — please review them
                    carefully before saving.
                  </span>
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-between gap-3 rounded-md border border-dashed p-4">
                <div>
                  <p className="text-sm font-medium">Late payment interest</p>
                  <p className="text-xs text-muted-foreground">
                    No interest will be charged on this batch.
                  </p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-8 shrink-0"
                  onClick={addInterest}
                >
                  <Plus className="mr-1 h-4 w-4" />
                  Add late payment interest
                </Button>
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
              {isSubmitting ? "Creating..." : "Create Batch Period"}
            </Button>
          </DialogFooter>
        </form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Create this payment batch?</AlertDialogTitle>
            <AlertDialogDescription>
              Please review the details below. Once created, the batch and its
              interest terms (if any) cannot be edited.
            </AlertDialogDescription>
          </AlertDialogHeader>

          <div className="rounded-lg border bg-muted/30 p-4 text-sm">
            <div className="flex items-center justify-between gap-4">
              <span className="text-muted-foreground">Supplier</span>
              <span className="font-medium">{supplierName || "—"}</span>
            </div>
            <div className="mt-2 flex items-center justify-between gap-4">
              <span className="text-muted-foreground">Period</span>
              <span className="font-medium">
                {form.start_date || "—"} – {form.end_date || "—"}
              </span>
            </div>
            {interestEnabled ? (
              <>
                <div className="mt-2 flex items-center justify-between gap-4">
                  <span className="text-muted-foreground">
                    Interest Start Date
                  </span>
                  <span className="font-medium">
                    {form.interest_start_date || "—"}
                  </span>
                </div>
                <div className="mt-2 flex items-center justify-between gap-4">
                  <span className="text-muted-foreground">Late Interest</span>
                  <span className="font-medium">
                    {form.late_rate_percent ?? 0}% / month
                  </span>
                </div>
              </>
            ) : (
              <div className="mt-2 flex items-center justify-between gap-4">
                <span className="text-muted-foreground">Late Interest</span>
                <span className="font-medium text-muted-foreground">None</span>
              </div>
            )}
          </div>

          <AlertDialogFooter>
            <AlertDialogCancel
              className="cursor-pointer"
              disabled={isSubmitting}
            >
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmCreate}
              disabled={isSubmitting}
              className="cursor-pointer bg-blue-600 text-white hover:bg-blue-700"
            >
              {isSubmitting ? "Creating..." : "Create Batch Period"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
