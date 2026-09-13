import { useState } from "react"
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

interface BulkEditDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  selectedIds: number[]
  onSuccess?: () => void
}

const BulkEditDialog = ({
  open,
  onOpenChange,
  selectedIds,
  onSuccess,
}: BulkEditDialogProps) => {
  const [isSubmitting, setIsSubmitting] = useState(false)

  const [form, setForm] = useState({
    deadline: "",
    custom_size: "",
    custom_color: "",
    custom_price: undefined as number | undefined,
  })

  function resetForm() {
    setForm({
      deadline: "",
      custom_size: "",
      custom_color: "",
      custom_price: undefined,
    })
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()

    const payload: any = {}
    if (form.deadline) payload.deadline = form.deadline
    if (form.custom_size) payload.custom_size = form.custom_size
    if (form.custom_color) payload.custom_color = form.custom_color
    if (form.custom_price !== undefined)
      payload.custom_price = form.custom_price

    if (Object.keys(payload).length === 0) {
      toast.error("Fill at least one field to update.")
      return
    }

    try {
      setIsSubmitting(true)

      await Promise.all(selectedIds.map((id) => updateJobOrder(id, payload)))

      toast.success(`${selectedIds.length} job order(s) updated!`)
      onOpenChange(false)
      resetForm()
      onSuccess?.()
    } catch (error) {
      const axiosError = error as AxiosError<{ message?: string }>
      toast.error(
        axiosError.response?.data?.message ||
          "Some updates failed. Please try again."
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>
            Bulk Edit — {selectedIds.length} job order(s)
          </DialogTitle>
        </DialogHeader>

        <div className="rounded-md border border-blue-500/30 bg-blue-500/10 p-3 text-sm">
          ℹ️ Leave a field empty to keep it unchanged.
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label>Deadline</Label>
            <Input
              type="date"
              value={form.deadline}
              onChange={(e) => setForm({ ...form, deadline: e.target.value })}
            />
          </div>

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
                ? "Updating..."
                : `Update ${selectedIds.length} Job(s)`}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export default BulkEditDialog