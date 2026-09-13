import { useState } from "react"
import type { AxiosError } from "axios"
import { toast } from "sonner"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import CasketTypeCombobox from "./CasketTypeCombobox"
import { createCasket } from "@/services/manufacturing.service"
import type { CreateCasketRequest } from "@/types/manufacturing.type"

interface AddCasketDialogProps {
  existingTypes: string[]
  onSuccess?: () => void
}

const AddCasketDialog = ({ existingTypes, onSuccess }: AddCasketDialogProps) => {
  const [open, setOpen] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const [form, setForm] = useState<CreateCasketRequest>({
    type: "",
    color: "",
    size: "",
    price: 0,
  })

  function resetForm() {
    setForm({ type: "", color: "", size: "", price: 0 })
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()

    if (!form.type || !form.color || !form.size || form.price <= 0) {
      toast.error("Please fill in all fields correctly.")
      return
    }

    try {
      setIsSubmitting(true)
      await createCasket(form)
      toast.success(`Casket "${form.type}" created successfully!`)
      setOpen(false)
      resetForm()
      onSuccess?.()
    } catch (error) {
      const axiosError = error as AxiosError<{ message?: string }>
      toast.error(
        axiosError.response?.data?.message || "Failed to create casket."
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger>
        <Button className="cursor-pointer">+ Add New Casket</Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Add New Casket</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label>Type *</Label>
            <CasketTypeCombobox
              types={existingTypes}
              value={form.type}
              onChange={(value) => setForm({ ...form, type: value })}
              placeholder="Select or type new type..."
              allowCreate
            />
          </div>

          <div className="space-y-2">
            <Label>Color *</Label>
            <Input
              value={form.color}
              onChange={(e) => setForm({ ...form, color: e.target.value })}
              placeholder="e.g., Dark Red"
            />
          </div>

          <div className="space-y-2">
            <Label>Size *</Label>
            <Input
              value={form.size}
              onChange={(e) => setForm({ ...form, size: e.target.value })}
              placeholder="e.g., Standard, Large"
            />
          </div>

          <div className="space-y-2">
            <Label>Price (₱) *</Label>
            <Input
              type="number"
              step="0.01"
              min="0"
              value={form.price}
              onChange={(e) =>
                setForm({ ...form, price: parseFloat(e.target.value) || 0 })
              }
              placeholder="e.g., 1500.00"
            />
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
              className="cursor-pointer"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting}
              className="cursor-pointer"
            >
              {isSubmitting ? "Saving..." : "Save Casket"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export default AddCasketDialog