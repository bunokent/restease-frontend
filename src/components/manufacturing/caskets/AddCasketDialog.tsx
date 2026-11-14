import { useState } from "react"
import type { AxiosError } from "axios"
import { toast } from "sonner"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { createCasket } from "@/services/manufacturing.service"
import type { CreateCasketRequest } from "@/types/manufacturing.type"
import { MultiImagePicker } from "@/components/ui/multiImagePicker" // ✅ Up to 5 images

interface AddCasketDialogProps {
  onSuccess?: () => void
}

const MAX_IMAGES = 5

const AddCasketDialog = ({ onSuccess }: AddCasketDialogProps) => {
  const [open, setOpen] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)

  // ✅ Added image state (up to 5 images)
  const [images, setImages] = useState<File[]>([])

  const [form, setForm] = useState<Omit<CreateCasketRequest, "mfg_point">>({
    type: "",
    color: "",
    size: "",
    price: 0,
  })

  function resetForm() {
    setForm({ type: "", color: "", size: "", price: 0 })
    setImages([])
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!form.type || !form.color || !form.size || form.price <= 0) {
      toast.error("Please fill in all required fields correctly.")
      return
    }

    try {
      setIsSubmitting(true)
      
      // ✅ Build FormData instead of raw JSON
      const formData = new FormData()
      formData.append("type", form.type)
      formData.append("color", form.color)
      formData.append("size", form.size)
      formData.append("price", form.price.toString())
      
      // ✅ Append images if selected (max 5)
      images.forEach((image) => {
        formData.append("images[]", image)
      })

      await createCasket(formData as any) // The 'as any' handles the CreateCasketRequest type difference
      toast.success(`Casket "${form.type}" created successfully!`)
      setOpen(false)
      resetForm()
      onSuccess?.()
    } catch (error) {
      const axiosError = error as AxiosError<{ message?: string }>
      toast.error(axiosError.response?.data?.message || "Failed to create casket.")
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={(val) => {
      setOpen(val)
      if (!val) resetForm() // ✅ Reset when closed
    }}>
      <DialogTrigger asChild>
        <Button>+ Add New Casket</Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Add New Casket</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label>Type *</Label>
            <Input value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} placeholder="e.g., Cherry, Oak..." />
          </div>
          <div className="space-y-2">
            <Label>Color *</Label>
            <Input value={form.color} onChange={(e) => setForm({ ...form, color: e.target.value })} placeholder="e.g., Dark Red" />
          </div>
          <div className="space-y-2">
            <Label>Size *</Label>
            <Input value={form.size} onChange={(e) => setForm({ ...form, size: e.target.value })} placeholder="e.g., Standard" />
          </div>
          <div className="space-y-2">
            <Label>Price (₱) *</Label>
            <Input type="number" step="0.01" min="0" value={form.price === 0 ? "" : form.price} onChange={(e) => setForm({ ...form, price: parseFloat(e.target.value) || 0 })} placeholder="e.g., 1500.00" />
          </div>
          
          {/* ✅ ADDED IMAGE UPLOAD (up to 5 images) */}
          <div className="space-y-2 border-t pt-4">
            <Label>Casket Images (Optional, max {MAX_IMAGES})</Label>
            <MultiImagePicker value={images} onChange={setImages} max={MAX_IMAGES} />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={isSubmitting}>{isSubmitting ? "Saving..." : "Save Casket"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export default AddCasketDialog