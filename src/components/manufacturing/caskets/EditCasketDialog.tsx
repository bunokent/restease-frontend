import { useState, useMemo, useEffect } from "react"
import { useRevalidator } from "react-router-dom"
import type { AxiosError } from "axios"
import { toast } from "sonner"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogClose, DialogFooter } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Checkbox } from "@/components/ui/checkbox"
import { X } from "lucide-react"
import { updateCasket } from "@/services/manufacturing.service"
import type { Casket } from "@/types/inventory.type"
import { MultiImagePicker } from "@/components/ui/multiImagePicker"

// ✅ Helper to generate the image URL
const getImageUrl = (path: string | null | undefined) => {
  if (!path) return null
  const backendUrl = import.meta.env.VITE_API_URL || "http://localhost:8000"
  return `${backendUrl}/storage/${path}`
}

interface ImagePreview {
  url: string
  path: string
}

interface EditCasketDialogProps {
  open: boolean
  setOpen: (open: boolean) => void
  casket: Casket | null
  onSuccess?: () => void
}

const MAX_IMAGES = 5

export function EditCasketDialog({ open, setOpen, casket, onSuccess }: EditCasketDialogProps) {
  const revalidator = useRevalidator()
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Newly selected files to upload (managed by MultiImagePicker)
  const [newImages, setNewImages] = useState<File[]>([])
  // Paths of existing images the user has removed
  const [removedExistingPaths, setRemovedExistingPaths] = useState<string[]>([])

  const [form, setForm] = useState({
    type: "",
    color: "",
    size: "",
    price: 0,
    is_purchasable: false,
  })

  // ✅ Initialize form fields from the casket data so they are not empty
  useEffect(() => {
    if (casket) {
      setForm({
        type: casket.type,
        color: casket.color,
        size: casket.size,
        price: casket.price,
        is_purchasable: casket.is_purchasable,
      })
      setNewImages([])
      setRemovedExistingPaths([])
    }
  }, [casket, open])

  // Existing images from the server — derived from casket prop (not state)
  const existingImages: ImagePreview[] = useMemo(() => {
    if (!casket) return []
    const paths = casket.image_paths?.length ? casket.image_paths : casket.image_path ? [casket.image_path] : []
    return paths.map((p) => ({ url: getImageUrl(p) ?? "", path: p }))
  }, [casket])

  // Existing images that are NOT removed (still kept)
  const keptExisting = useMemo(
    () => existingImages.filter((img) => !removedExistingPaths.includes(img.path)),
    [existingImages, removedExistingPaths]
  )

  // Remaining slots for new images (kept existing + new must not exceed 5)
  const remainingSlots = Math.max(0, MAX_IMAGES - keptExisting.length - newImages.length)

  /** Sync the parent's open state when user closes via backdrop/Escape. */
  function handleOpenChange(val: boolean) {
    setOpen(val)
  }

  /** Remove an existing image from the kept set (marks it for deletion on save). */
  function removeExistingImage(path: string) {
    setRemovedExistingPaths((prev) => {
      if (prev.includes(path)) return prev
      return [...prev, path]
    })
    toast.info("Image marked for removal. It will be deleted when you save.")
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!casket) return
    if (!form.type || !form.color || !form.size || form.price <= 0) {
      toast.error("Please fill in all required fields correctly.")
      return
    }

    try {
      setIsSubmitting(true)

      const formData = new FormData()
      formData.append("type", form.type)
      formData.append("color", form.color)
      formData.append("size", form.size)
      formData.append("price", form.price.toString())
      formData.append("is_purchasable", form.is_purchasable ? "1" : "0")

      // ✅ Tell the backend which existing image paths to delete
      removedExistingPaths.forEach((path) => {
        formData.append("remove_images[]", path)
      })

      // ✅ Append newly selected images (up to remaining slots)
      newImages.forEach((image) => {
        formData.append("images[]", image)
      })

      // ✅ Laravel needs _method=PUT to handle file uploads via POST
      formData.append("_method", "PUT")

      await updateCasket(casket.id, formData)

      toast.success(`Casket "${form.type}" updated successfully!`)
      setOpen(false)
      // Refresh the underlying route loaders in place instead of a full reload.
      revalidator.revalidate()
      onSuccess?.()
    } catch (error) {
      const axiosError = error as AxiosError<{ message?: string }>
      toast.error(axiosError.response?.data?.message || "Failed to update casket.")
    } finally {
      setIsSubmitting(false)
    }
  }

  if (!casket) return null

  const totalImages = keptExisting.length + newImages.length
  const atLimit = totalImages >= MAX_IMAGES

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Edit Casket</DialogTitle>
          <DialogClose />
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

          {/* ✅ Image Upload Section (up to 5 images) */}
          <div className="space-y-2 border-t pt-4">
            <div className="flex items-center gap-2">
              <Label>Casket Images</Label>
              <span className="text-xs text-muted-foreground">
                {totalImages} of {MAX_IMAGES}{atLimit ? " (max reached)" : ""}
              </span>
            </div>

            {/* Existing images preview with remove buttons */}
            {keptExisting.length > 0 && (
              <div className="flex gap-2 mb-3">
                {keptExisting.map((img, index) => (
                  <div key={img.path} className="relative aspect-square h-20 w-20 overflow-hidden rounded-md border">
                    <img src={img.url} alt={`Existing ${index + 1}`} className="h-full w-full object-cover" />
                    <button
                      type="button"
                      onClick={() => removeExistingImage(img.path)}
                      className="absolute right-0 top-0 h-6 w-6 flex items-center justify-center rounded-full bg-black/60 text-white hover:bg-black/80 transition"
                      aria-label={`Remove existing image ${index + 1}`}
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
                <p className="text-xs text-muted-foreground mt-1">
                  Click X on an existing image to remove it. Add new images below to replace.
                </p>
              </div>
            )}

            {/* Add new images (MultiImagePicker handles its own previews & removal) */}
            <MultiImagePicker value={newImages} onChange={setNewImages} max={remainingSlots} showCamera={false} />

            {keptExisting.length === 0 && newImages.length === 0 && (
              <p className="text-xs text-muted-foreground mt-1">
                No images yet. Upload up to {MAX_IMAGES} images.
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
