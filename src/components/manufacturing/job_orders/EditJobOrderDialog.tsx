
import { useEffect, useState } from "react"
import type { AxiosError } from "axios"
import { toast } from "sonner"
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
import { updateJobOrder } from "@/services/manufacturing.service"
import type { CasketRequest } from "@/types/manufacturing.type"

interface EditJobOrderDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  jobOrder: CasketRequest | null
  onSuccess?: () => void
}

const EditJobOrderDialog = ({
  open,
  onOpenChange,
  jobOrder,
  onSuccess,
}: EditJobOrderDialogProps) => {
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [form, setForm] = useState({
    deadline: "",
    custom_size: "",
    custom_color: "",
    custom_price: undefined as number | undefined,
  })

  useEffect(() => {
    if (jobOrder) {
      setForm({
        deadline: jobOrder.deadline ?? "",
        custom_size: jobOrder.custom_size ?? "",
        custom_color: jobOrder.custom_color ?? "",
        custom_price: jobOrder.custom_price ?? undefined,
      })
    }
  }, [jobOrder])

  if (!jobOrder) return null

  const mc = jobOrder.manufactured_casket
  const isLocked = !!mc?.carpenter_accepted_at

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!jobOrder) return

    if (isLocked) {
      toast.error("Cannot edit — a carpenter has already accepted this job.")
      return
    }

    try {
      setIsSubmitting(true)

      await updateJobOrder(jobOrder.id, {
        deadline: form.deadline,
        custom_size: form.custom_size || undefined,
        custom_color: form.custom_color || undefined,
        custom_price: form.custom_price,
      })

      toast.success("Job order updated successfully!")
      onOpenChange(false)
      onSuccess?.()
    } catch (error) {
      const axiosError = error as AxiosError<{ message?: string }>
      toast.error(
        axiosError.response?.data?.message || "Failed to update job order."
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Edit Job Order {mc?.serial_num ?? ""}</DialogTitle>
        </DialogHeader>

        {isLocked && (
          <div className="rounded-md border border-yellow-500/50 bg-yellow-500/10 p-3 text-sm">
            ⚠️ This job has been accepted by a carpenter and cannot be edited.
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label>Casket Type</Label>
            <Input value={jobOrder.casket?.type ?? ""} disabled />
          </div>

          <div className="space-y-2">
            <Label>Deadline *</Label>
            <Input
              type="date"
              value={form.deadline}
              onChange={(e) => setForm({ ...form, deadline: e.target.value })}
              disabled={isLocked}
            />
          </div>

          <div className="border-t pt-4">
            <p className="mb-3 text-sm font-semibold text-muted-foreground">
              Client Customizations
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
                  disabled={isLocked}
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
                  disabled={isLocked}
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
                  disabled={isLocked}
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
              disabled={isSubmitting || isLocked}
              className="cursor-pointer"
            >
              {isSubmitting ? "Saving..." : "Save Changes"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export default EditJobOrderDialog