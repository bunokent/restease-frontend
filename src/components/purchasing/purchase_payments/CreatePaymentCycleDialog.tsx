import { useState } from "react"
import { createPaymentCycle } from "@/services/purchasing.service.ts"
import type {
  CreatePaymentCycleRequest,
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
import { toast } from "sonner"
import { AlertCircle } from "lucide-react"
import type { AxiosError } from "axios"

interface CreatePaymentCycleDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  suppliers: SupplierOption[]
  onSuccess: () => void
}

const emptyForm: CreatePaymentCycleRequest = {
  supplier_id: "",
  start_date: "",
  end_date: "",
  cutoff_time: "12:00",
}

export function CreatePaymentCycleDialog({
  open,
  onOpenChange,
  suppliers,
  onSuccess,
}: CreatePaymentCycleDialogProps) {
  const [form, setForm] = useState<CreatePaymentCycleRequest>(emptyForm)
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false)
  const [errors, setErrors] = useState<Record<string, string[]>>({})

  const handleOpenChange = (next: boolean) => {
    if (next) {
      setForm(emptyForm)
      setErrors({})
    }
    onOpenChange(next)
  }

  const handleSubmit = async (e: React.FormEvent) => {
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

    if (Object.keys(localErrors).length > 0) {
      setErrors(localErrors)
      return
    }

    setIsSubmitting(true)
    try {
      const response = await createPaymentCycle(form)
      toast.success(response?.message ?? "Payment cycle created successfully.")
      onOpenChange(false)
      onSuccess()
    } catch (error) {
      const axiosError = error as AxiosError<{
        message?: string
        errors?: Record<string, string[]>
      }>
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
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Create Payment Cycle</DialogTitle>
          <DialogDescription>
            Group a supplier's credit purchases into a cutoff period. The end date
            is both the cutoff and the due date.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 py-2">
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
              <p className="mt-1 text-xs text-red-500">{errors.cutoff_time[0]}</p>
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
              {isSubmitting ? "Creating..." : "Create Payment Cycle"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
