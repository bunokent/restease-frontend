import { useState, useEffect } from "react"
import type { AxiosError } from "axios"
import { toast } from "sonner"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Checkbox } from "@/components/ui/checkbox"
import { ImagePicker } from "@/components/ui/imagePicker"
import { updateCasket } from "@/services/manufacturing.service" 
import type { Casket } from "@/types/inventory.type" 

interface EditCasketDialogProps {
  open: boolean
  setOpen: (open: boolean) => void
  casket: Casket | null
  onSuccess?: () => void
}

export function EditCasketDialog({ open, setOpen, casket, onSuccess }: EditCasketDialogProps) {
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [image, setImage] = useState<File | null>(null)
  
  const [form, setForm] = useState({
    type: "",
    color: "",
    size: "",
    price: 0,
    is_purchasable: false,
  })

  // Pre-fill the form when the dialog opens
  useEffect(() => {
    if (open && casket) {
      setForm({
        type: casket.type || "",
        color: casket.color || "",
        size: casket.size || "",
        price: casket.price || 0,
        is_purchasable: casket.is_purchasable || false,
      })
      setImage(null) // Reset image selection
    }
  }, [open, casket])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!casket) return
    if (!form.type || !form.color || !form.size || form.price <= 0) {
      toast.error("Please fill in all required fields correctly.")
      return
    }

    try {
      setIsSubmitting(true)
      
      // ✅ Build FormData for the file upload
      const formData = new FormData()
      formData.append("type", form.type)
      formData.append("color", form.color)
      formData.append("size", form.size)
      formData.append("price", form.price.toString())
      formData.append("is_purchasable", form.is_purchasable ? "1" : "0")
      
      // Append image only if a new one was selected
      if (image) {
        formData.append("image", image)
      }
      
      // ✅ Important: Laravel needs _method=PUT to handle file uploads via POST
      formData.append("_method", "PUT")

      // Call the update service (make sure updateCasket in manufacturing.service.ts accepts FormData)
      await updateCasket(casket.id, formData as any)
      
      toast.success(`Casket "${form.type}" updated successfully!`)
      setOpen(false)
      onSuccess?.()
    } catch (error) {
      const axiosError = error as AxiosError<{ message?: string }>
      toast.error(axiosError.response?.data?.message || "Failed to update casket.")
    } finally {
      setIsSubmitting(false)
    }
  }

  if (!casket) return null

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Edit Casket</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label>Type *</Label>
            <Input 
              value={form.type} 
              onChange={(e) => setForm({ ...form, type: e.target.value })} 
              placeholder="e.g., Cherry, Oak..." 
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
              placeholder="e.g., Standard" 
            />
          </div>
          <div className="space-y-2">
            <Label>Price (₱) *</Label>
            <Input 
              type="number" 
              step="0.01" 
              min="0" 
              value={form.price === 0 ? "" : form.price} 
              onChange={(e) => setForm({ ...form, price: parseFloat(e.target.value) || 0 })} 
              placeholder="e.g., 1500.00" 
            />
          </div>
          
          {/* Image Upload Section */}
          <div className="space-y-2 border-t pt-4">
            <Label>Update Image (Optional)</Label>
            <ImagePicker value={image} onChange={setImage} />
            {casket.image_path && !image && (
              <p className="text-xs text-muted-foreground mt-1">
                Leave empty to keep the current image.
              </p>
            )}
          </div>

          <div className="flex flex-row items-center space-x-3 space-y-0 rounded-md border p-4">
            <Checkbox
              id="edit_is_purchasable"
              checked={form.is_purchasable}
              onCheckedChange={(checked) => setForm({ ...form, is_purchasable: checked === true })}
            />
            <div className="space-y-1 leading-none">
              <Label htmlFor="edit_is_purchasable" className="cursor-pointer">Is Purchasable (Imported)</Label>
              <p className="text-[0.8rem] text-muted-foreground">Check this if bought from suppliers.</p>
            </div>
          </div>
          
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Saving..." : "Save Changes"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}