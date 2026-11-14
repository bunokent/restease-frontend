import * as React from "react"
import { useEffect, useMemo, useState } from "react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { Checkbox } from "@/components/ui/checkbox"
import { ImagePicker } from "@/components/ui/imagePicker"
import { ItemImage } from "@/components/inventory/items/ItemImage"
import { Info, Layers, Package } from "lucide-react"
import type { ItemDetail } from "@/types/purchasing.type"
import type { UpdateItemRequest } from "@/types/inventory.type"
import { fetchItemDetail, updateItem } from "@/services/inventory.service"
import type { AxiosError } from "axios"
import { toast } from "sonner"
import { useRevalidator } from "react-router-dom"

const UNITS = [
  ["piece", "Piece (pc)"],
  ["kg", "Kilogram (kg)"],
  ["g", "Gram (g)"],
  ["lb", "Pound (lb)"],
  ["oz", "Ounce (oz)"],
  ["liter", "Liter (L)"],
  ["ml", "Milliliter (mL)"],
  ["gallon", "Gallon (gal)"],
  ["meter", "Meter (m)"],
  ["cm", "Centimeter (cm)"],
  ["inch", "Inch (in)"],
  ["ft", "Foot (ft)"],
  ["box", "Box"],
  ["pack", "Pack"],
  ["set", "Set"],
  ["roll", "Roll"],
  ["sheet", "Sheet"],
  ["bundle", "Bundle"],
] as const

const ITEM_TYPES = [
  ["standard", "Standard"],
  ["casket", "Casket"],
] as const

// Units counted in whole numbers — a fractional reorder point is not allowed.
const DISCRETE_UNITS = [
  "piece",
  "box",
  "pack",
  "set",
  "roll",
  "sheet",
  "bundle",
]

interface UpdateItemInventoryProps {
  open: boolean
  setOpen: React.Dispatch<React.SetStateAction<boolean>>
  item_detail_id?: string | null
}

function emptyData(): UpdateItemRequest {
  return {
    item_detail_id: null,
    name: "",
    description: "",
    type: null,
    rop: null,
    unit: "",
    is_wake_item: false,
  }
}

export function UpdateItemInventory({
  open,
  setOpen,
  item_detail_id,
}: UpdateItemInventoryProps) {
  const revalidator = useRevalidator()
  const [data, setData] = useState<UpdateItemRequest>(emptyData)
  const [errors, setErrors] = useState<Record<string, string[]> | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [image, setImage] = useState<File | null>(null)
  const [existingImage, setExistingImage] = useState<string | null>(null)
  const [removeImage, setRemoveImage] = useState(false)

  // Casket is only shown while updating a casket-linked item; it is never a selectable option.
  const itemTypes = ITEM_TYPES.filter(
    (type) => type[0] !== "casket" || data.type === "casket"
  )

  const isDiscreteUnit = DISCRETE_UNITS.includes(
    (data.unit ?? "").toLowerCase()
  )

  useEffect(() => {
    if (!open || !item_detail_id) return

    let active = true

    const load = async () => {
      try {
        const res = await fetchItemDetail(item_detail_id)
        const item: ItemDetail | null = res?.data || null

        // Bail out if the dialog closed (or the target item changed) while the
        // request was in flight, and never touch the user's selected image so a
        // slow response cannot wipe a freshly picked file.
        if (!item || !active) return

        setData({
          item_detail_id: item.id,
          name: item.item?.name ?? "",
          description: item.description ?? "",
          type: item.item?.type ?? null,
          rop: item.rop ?? null,
          unit: item.item?.unit ?? "",
          is_wake_item: item.item?.is_wake_item ?? false,
        })
        setExistingImage(item.image ?? null)
      } catch {
        // leave the form empty when the item cannot be loaded
      }
    }

    load()

    return () => {
      active = false
    }
  }, [open, item_detail_id])

  const canSubmit = useMemo(
    function () {
      return Boolean(
        data.name?.trim() &&
        data.type &&
        data.unit &&
        data.rop !== null &&
        data.rop !== undefined &&
        data.description?.trim()
      )
    },
    [data]
  )

  function updateData(
    field: keyof UpdateItemRequest,
    value: string | number | boolean | null
  ) {
    setData(function (prev) {
      return {
        ...prev,
        [field]: value,
      }
    })
  }

  function handleNameChange(event: React.ChangeEvent<HTMLInputElement>) {
    updateData("name", event.target.value)
  }

  function handleTypeChange(value: string | null) {
    updateData("type", value)
  }

  function handleUnitChange(value: string | null) {
    updateData("unit", value)
  }

  function handleRopChange(event: React.ChangeEvent<HTMLInputElement>) {
    const raw = event.target.value
    updateData("rop", raw === "" ? null : Number(raw))
  }

  function handleDescriptionChange(
    event: React.ChangeEvent<HTMLTextAreaElement>
  ) {
    updateData("description", event.target.value)
  }

  function handleImageChange(file: File | null) {
    setImage(file)

    if (file) {
      setRemoveImage(false)
    }
  }

  function handleOpenChange(nextOpen: boolean) {
    if (!nextOpen) {
      setData(emptyData())
      setErrors(null)
      setImage(null)
      setExistingImage(null)
      setRemoveImage(false)
    }

    setOpen(nextOpen)
  }

  async function handleSubmit() {
    if (!canSubmit) return

    setIsSubmitting(true)

    try {
      const formData = new FormData()
      formData.append("item_detail_id", data.item_detail_id ?? "")
      formData.append("name", data.name)
      formData.append("description", data.description)

      if (data.type) {
        formData.append("type", data.type)
      }

      formData.append("rop", String(data.rop ?? 0))

      if (data.unit) {
        formData.append("unit", data.unit)
      }

      formData.append("is_wake_item", data.is_wake_item ? "1" : "0")

      if (image) {
        formData.append("image", image)
      } else if (removeImage) {
        formData.append("remove_image", "1")
      }

      const response = await updateItem(formData)

      toast.success(response.message || "Item updated successfully")

      revalidator.revalidate()
      setData(emptyData())
      setErrors(null)
      setImage(null)
      setExistingImage(null)
      setRemoveImage(false)
      setOpen(false)
    } catch (error) {
      const axiosError = error as AxiosError<{
        message?: string
        errors?: Record<string, string[]>
      }>

      if (axiosError.response && axiosError.response.status === 422) {
        setErrors(axiosError.response.data.errors ?? null)
      } else {
        toast.error(
          axiosError.response?.data?.message || "Failed to update item"
        )
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-xl">
            <Package className="h-5 w-5 text-primary" />
            Update Inventory Item
          </DialogTitle>

          <DialogDescription>
            Edit the details of this inventory item.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {data.type === "casket" && (
            <div className="flex items-start gap-2 rounded-md border border-border/60 bg-muted/50 p-3 text-xs text-muted-foreground">
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <p>
                Type and unit are fixed for casket-linked items. Only item name,
                description, and ROP can be updated.
              </p>
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="item-name">Item Name</Label>

            {errors?.name && (
              <p className="text-sm text-red-400">{errors?.name}</p>
            )}

            <Input
              id="item-name"
              value={data.name}
              onChange={handleNameChange}
              placeholder="Enter item name"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>

            {errors?.description && (
              <p className="text-sm text-red-400">{errors?.description}</p>
            )}

            <Textarea
              id="description"
              value={data.description}
              onChange={handleDescriptionChange}
              placeholder="Describe this item"
              rows={4}
            />
          </div>

          {data.type !== "casket" && (
          <div className="space-y-2 rounded-lg border border-border/60 bg-muted/20 p-3.5">
            <Label>Item Image (Optional)</Label>

            {errors?.image && (
              <p className="text-sm text-red-400">{errors.image}</p>
            )}

            {existingImage && !removeImage && !image && (
              <div className="relative overflow-hidden rounded-md border">
                <div className="h-44 w-full bg-muted">
                  <ItemImage
                    path={existingImage}
                    alt={data.name || "Item image"}
                    className="object-contain"
                  />
                </div>

                <Button
                  type="button"
                  variant="destructive"
                  size="sm"
                  className="absolute top-2 right-2 h-7 px-2"
                  onClick={() => setRemoveImage(true)}
                >
                  Remove
                </Button>
              </div>
            )}

            {removeImage && !image && (
              <div className="flex items-center justify-between gap-2 rounded-md border border-dashed bg-background px-3 py-2 text-xs text-muted-foreground">
                <span>The current image will be removed when you save.</span>

                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-7 px-2"
                  onClick={() => setRemoveImage(false)}
                >
                  Undo
                </Button>
              </div>
            )}

            <ImagePicker
              value={image}
              onChange={handleImageChange}
              showCamera={false}
            />

            <p className="text-xs text-muted-foreground">
              JPG, PNG, GIF or WebP, up to 5MB. Leave empty to keep the current
              image.
            </p>
          </div>
          )}

          {data.type !== "casket" && (
            <div className="flex items-center space-x-3 rounded-lg border border-border/60 p-3.5 bg-muted/20">
              <Checkbox
                id="update-is-wake-item"
                checked={data.is_wake_item ?? false}
                onCheckedChange={(checked) => updateData("is_wake_item", Boolean(checked))}
              />
              <div className="space-y-0.5">
                <Label htmlFor="update-is-wake-item" className="text-sm font-medium cursor-pointer">
                  Is wake item?
                </Label>
                <p className="text-xs text-muted-foreground">
                  Check if this item is used during wakes and funerals.
                </p>
              </div>
            </div>
          )}

          <div className="space-y-2">
            <Label className="flex items-center gap-1.5">
              <Layers className="h-3.5 w-3.5 text-muted-foreground" />
              Item Type
            </Label>

            {errors?.type && (
              <p className="text-sm text-red-400">{errors?.type}</p>
            )}

            <Select
              value={data.type ?? ""}
              onValueChange={handleTypeChange}
              disabled={data.type === "casket"}
            >
              <SelectTrigger className="w-full disabled:cursor-not-allowed disabled:opacity-50">
                <SelectValue placeholder="Select item type" />
              </SelectTrigger>

              <SelectContent>
                {itemTypes.map(function (type) {
                  return (
                    <SelectItem key={type[0]} value={type[0]}>
                      {type[1]}
                    </SelectItem>
                  )
                })}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>Unit</Label>

            {errors?.unit && (
              <p className="text-sm text-red-400">{errors?.unit}</p>
            )}

            <Select
              value={data.unit ?? ""}
              onValueChange={handleUnitChange}
              disabled={data.type === "casket"}
            >
              <SelectTrigger className="w-full disabled:cursor-not-allowed disabled:opacity-50">
                <SelectValue placeholder="Select unit" />
              </SelectTrigger>

              <SelectContent className="max-h-50">
                {UNITS.map(function (unit) {
                  return (
                    <SelectItem key={unit[0]} value={unit[0]}>
                      {unit[1]}
                    </SelectItem>
                  )
                })}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="rop">Reorder Point (ROP)</Label>

            {errors?.rop && (
              <p className="text-sm text-red-400">{errors?.rop}</p>
            )}

            <Input
              id="rop"
              type="number"
              min="0"
              step={isDiscreteUnit ? "1" : "0.01"}
              inputMode={isDiscreteUnit ? "numeric" : "decimal"}
              required
              value={data.rop ?? ""}
              onChange={handleRopChange}
              placeholder="Enter reorder point"
            />
          </div>
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={function () {
              handleOpenChange(false)
            }}
            disabled={isSubmitting}
          >
            Close
          </Button>

          <Button
            type="button"
            onClick={handleSubmit}
            disabled={!canSubmit || isSubmitting}
          >
            {isSubmitting ? "Saving..." : "Save Changes"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export default UpdateItemInventory
