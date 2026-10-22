import { useState } from "react"
import type { AxiosError } from "axios"
import { toast } from "sonner"
import { addDays, format } from "date-fns" // ✅ Import date-fns helpers

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import WorkerCombobox from "../workers/WorkerCombobox"
import type { WorkerOption } from "@/services/manufacturing.service"
import { requestProduction } from "@/services/manufacturing.service"

interface RequestProductionDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  casketId: number
  casketLabel: string
  carpenters: WorkerOption[]
  painters: WorkerOption[]
  designers: WorkerOption[]
  onSuccess?: () => void
}

// ✅ Helper function to get exactly 1 week from today
const getDefaultDeadline = () => {
  return format(addDays(new Date(), 7), "yyyy-MM-dd")
}

const RequestProductionDialog = ({
  open,
  onOpenChange,
  casketId,
  casketLabel,
  carpenters,
  painters,
  designers,
  onSuccess,
}: RequestProductionDialogProps) => {
  const [isSubmitting, setIsSubmitting] = useState(false)

  const [form, setForm] = useState({
    quantity: 1,
    deadline: getDefaultDeadline(), // ✅ Apply default here
    carpenter_id: undefined as string | undefined,
    painter_id: undefined as string | undefined,
    designer_id: undefined as string | undefined,
    custom_size: "",
    custom_color: "",
    custom_price: undefined as number | undefined,
  })

  function resetForm() {
    setForm({
      quantity: 1,
      deadline: getDefaultDeadline(), // ✅ Apply default here too
      carpenter_id: undefined,
      painter_id: undefined,
      designer_id: undefined,
      custom_size: "",
      custom_color: "",
      custom_price: undefined,
    })
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()

    if (form.quantity < 1 || !form.deadline) {
      toast.error("Please provide quantity and deadline.")
      return
    }

    try {
      setIsSubmitting(true)

      await requestProduction(casketId, {
        quantity: form.quantity,
        deadline: form.deadline,
        carpenter_id: form.carpenter_id,
        painter_id: form.painter_id,
        designer_id: form.designer_id,
        custom_size: form.custom_size || undefined,
        custom_color: form.custom_color || undefined,
        custom_price: form.custom_price,
      })

      toast.success(`${form.quantity} job order(s) created!`)
      onOpenChange(false)
      resetForm()
      onSuccess?.()
    } catch (error) {
      const axiosError = error as AxiosError<{ message?: string }>
      toast.error(
        axiosError.response?.data?.message || "Failed to request production."
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Request Production</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label>Casket Type</Label>
            <Input value={casketLabel} disabled />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Quantity *</Label>
              <Input
                type="number"
                min={1}
                max={50}
                value={form.quantity}
                onChange={(e) =>
                  setForm({
                    ...form,
                    quantity: parseInt(e.target.value) || 1,
                  })
                }
              />
            </div>

            <div className="space-y-2">
              <Label>Deadline *</Label>
              <Input
                type="date"
                value={form.deadline}
                onChange={(e) =>
                  setForm({ ...form, deadline: e.target.value })
                }
              />
            </div>
          </div>

          <div className="border-t pt-4">
            <p className="mb-3 text-sm font-semibold text-muted-foreground">
              Optional Workers
            </p>

            <div className="space-y-3">
              <div className="space-y-2">
                <Label>Carpenter</Label>
                <WorkerCombobox
                  options={carpenters}
                  value={form.carpenter_id}
                  onChange={(value) =>
                    setForm({ ...form, carpenter_id: value })
                  }
                  placeholder="Any carpenter"
                />
              </div>

              <div className="space-y-2">
                <Label>Painter</Label>
                <WorkerCombobox
                  options={painters}
                  value={form.painter_id}
                  onChange={(value) => setForm({ ...form, painter_id: value })}
                  placeholder="Any painter"
                />
              </div>

              <div className="space-y-2">
                <Label>Designer</Label>
                <WorkerCombobox
                  options={designers}
                  value={form.designer_id}
                  onChange={(value) =>
                    setForm({ ...form, designer_id: value })
                  }
                  placeholder="Any designer"
                />
              </div>
            </div>
          </div>

          <div className="border-t pt-4">
            <p className="mb-3 text-sm font-semibold text-muted-foreground">
              Customization (Optional)
            </p>

            <div className="space-y-3">
              <div className="space-y-2">
                <Label>Custom Size</Label>
                <Input
                  value={form.custom_size}
                  onChange={(e) =>
                    setForm({ ...form, custom_size: e.target.value })
                  }
                  placeholder="e.g., Extra Large"
                />
              </div>

              <div className="space-y-2">
                <Label>Custom Color</Label>
                <Input
                  value={form.custom_color}
                  onChange={(e) =>
                    setForm({ ...form, custom_color: e.target.value })
                  }
                  placeholder="e.g., Walnut"
                />
              </div>

              <div className="space-y-2">
                <Label>Custom Price (₱)</Label>
                <Input
                  type="number"
                  step="0.01"
                  min="0"
                  value={form.custom_price ?? ""}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      custom_price: e.target.value
                        ? parseFloat(e.target.value)
                        : undefined,
                    })
                  }
                  placeholder="e.g., 2500.00"
                />
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              className="cursor-pointer"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting}
              className="cursor-pointer"
            >
              {isSubmitting
                ? "Creating..."
                : `Create ${form.quantity} Job(s)`}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export default RequestProductionDialog