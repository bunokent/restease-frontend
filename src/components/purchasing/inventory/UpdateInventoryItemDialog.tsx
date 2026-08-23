import { useState } from "react"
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
  SelectValue,
} from "@/components/ui/select"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Loader2 } from "lucide-react"
import type { ItemDetail } from "@/types/purchasing.type.ts"
import type { UpdateItemRequest } from "@/types/inventory.type.ts"

interface UpdateItemDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  itemDetail: ItemDetail
  onSubmit: (data: UpdateItemRequest) => Promise<void>
  isSubmitting?: boolean
}

const log_type = ["purchase", "sale", "adjustment", "return", "transfer"]

export function UpdateInventoryItemDialog({
  open,
  onOpenChange,
  itemDetail,
  onSubmit,
  isSubmitting = false,
}: UpdateItemDialogProps) {
  const [error, setError] = useState<string | null>(null)
  const [errors, setErrors] = useState<Record<string, string>>({})

  const [data, setData] = useState<UpdateItemRequest>({
    item_detail_id: itemDetail.id,
    quantity_change: null,
    note: null,
    type: null,
  })

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {}

    if (data.quantity_change === null || data.quantity_change === undefined) {
      newErrors.quantity_change = "Quantity change is required"
    } else if (isNaN(data.quantity_change)) {
      newErrors.quantity_change = "Quantity must be a number"
    } else if (data.quantity_change === 0) {
      newErrors.quantity_change = "Quantity change must be a non-zero number"
    }

    if (!data.type) {
      newErrors.type = "Type is required"
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleChange = (
    field: keyof UpdateItemRequest,
    value: string | number | null
  ) => {
    setData((prev) => ({
      ...prev,
      [field]: value,
    }))

    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: "" }))
    }
  }

  const handleSubmit = async () => {
    if (!validateForm()) return

    setError(null)
    try {
      await onSubmit({
        item_detail_id: data.item_detail_id,
        quantity_change: data.quantity_change as number,
        type: data.type as string,
        note: data.note || null,
      })
      onOpenChange(false)
      // Reset form
      setData({
        item_detail_id: itemDetail.id,
        quantity_change: null,
        note: null,
        type: null,
      })
      setErrors({})
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update stock")
    }
  }

  const handleOpenChange = (open: boolean) => {
    if (!open) {
      setData({
        item_detail_id: itemDetail.id,
        quantity_change: null,
        note: null,
        type: null,
      })
      setErrors({})
      setError(null)
    }
    onOpenChange(open)
  }
  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="text-xl font-semibold">
            Update Stock
          </DialogTitle>
          <DialogDescription>
            Adjust stock for: {itemDetail.description}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2">
          {/* Item Detail (Read-only) */}
          <div className="space-y-1.5">
            <label className="text-sm leading-none font-medium">
              Item Detail
            </label>
            <Input
              value={itemDetail.description}
              disabled
              className="bg-muted"
            />
          </div>

          {/* Current Stock (Read-only) */}
          <div className="space-y-1.5">
            <label className="text-sm leading-none font-medium">
              Current Stock
            </label>
            <Input
              value={Number(itemDetail.stock).toFixed(2)}
              disabled
              className="bg-muted"
            />
          </div>

          {/* Quantity Change */}
          <div className="space-y-1.5">
            <label className="text-sm leading-none font-medium">
              Quantity Change
              <span className="ml-1 text-sm font-normal text-muted-foreground">
                (positive = add, negative = subtract)
              </span>
            </label>
            <Input
              type="number"
              placeholder="Enter quantity change"
              value={data.quantity_change ?? ""}
              onChange={(e) =>
                handleChange(
                  "quantity_change",
                  e.target.value === "" ? null : Number(e.target.value)
                )
              }
              className={errors.quantity_change ? "border-destructive" : ""}
            />
            {errors.quantity_change && (
              <p className="text-sm text-destructive">
                {errors.quantity_change}
              </p>
            )}
          </div>

          {/* Type (Select) */}
          <div className="space-y-1.5">
            <label className="text-sm leading-none font-medium">Type</label>
            <Select
              onValueChange={(value) => handleChange("type", value)}
              value={data.type || undefined}
            >
              <SelectTrigger
                className={errors.type ? "border-destructive" : ""}
              >
                <SelectValue placeholder="Select adjustment type" />
              </SelectTrigger>
              <SelectContent>
                {log_type.map((option) => (
                  <SelectItem key={option} value={option}>
                    {option.toUpperCase()}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.type && (
              <p className="text-sm text-destructive">{errors.type}</p>
            )}
          </div>

          {/* Note */}
          <div className="space-y-1.5">
            <label className="text-sm leading-none font-medium">
              Note
              <span className="ml-1 text-sm font-normal text-muted-foreground">
                (optional)
              </span>
            </label>
            <Textarea
              placeholder="Enter any additional notes..."
              className="resize-none"
              rows={3}
              value={data.note || ""}
              onChange={(e) => handleChange("note", e.target.value || null)}
            />
          </div>

          {/* Error Message */}
          {error && (
            <div className="rounded-md bg-destructive/15 p-3 text-sm text-destructive">
              {error}
            </div>
          )}
        </div>

        <DialogFooter className="gap-2 sm:gap-0">
          <Button
            type="button"
            variant="outline"
            onClick={() => handleOpenChange(false)}
            disabled={isSubmitting}
          >
            Cancel
          </Button>
          <Button
            type="button"
            onClick={handleSubmit}
            disabled={isSubmitting}
            className="min-w-[100px]"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Saving...
              </>
            ) : (
              "Save Changes"
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
