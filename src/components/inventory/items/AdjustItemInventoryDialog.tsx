import React, { useState } from "react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import type { ItemDetail } from "@/types/purchasing.type.ts"
import type { AdjustItemInventoryRequest } from "@/types/inventory.type"
import type { AxiosError } from "axios"
import { toast } from "sonner"
import { useRevalidator } from "react-router-dom"
import { adjustItem } from "@/services/inventory.service"

// Units counted in whole numbers — fractional adjustments are not allowed.
const DISCRETE_UNITS = [
  "piece",
  "box",
  "pack",
  "set",
  "roll",
  "sheet",
  "bundle",
]

interface AdjustItemDialogProps {
  open: boolean
  setOpen: React.Dispatch<React.SetStateAction<boolean>>
  currentItem: ItemDetail | null
  page: "details" | "index"
  setCurrentItem: React.Dispatch<React.SetStateAction<ItemDetail | null>>
}

export function AdjustItemInventoryDialog({
  open,
  setOpen,
  currentItem,
  page,
  setCurrentItem,
}: AdjustItemDialogProps) {
  const [data, setData] = useState<AdjustItemInventoryRequest>({
    item_detail_id: currentItem?.id ?? null,
    quantity_change: null,
    note: null,
  })
  const [errors, setErrors] = useState<Record<string, string[]> | null>(null)
  const revalidator = useRevalidator()

  function handleChange(
    e:
      | React.ChangeEvent<HTMLInputElement>
      | React.ChangeEvent<HTMLTextAreaElement>
  ) {
    const { name, value } = e.target

    setData((prev) => ({ ...prev, [name]: value }))
  }

  const currentStock = Number(currentItem?.stock || 0)
  const newStock = data.quantity_change
    ? currentStock + Number(data.quantity_change)
    : currentStock

  // Discrete units (piece, box, ...) only accept whole quantities.
  const isDiscreteUnit = DISCRETE_UNITS.includes(
    (currentItem?.item?.unit ?? "").toLowerCase()
  )

  async function handleSubmit() {
    try {
      const response = await adjustItem(data)

      if (page === "index") {
        setCurrentItem(null)
        setData({ item_detail_id: null, note: null, quantity_change: null })
      }

      if (page === "details") {
        setData((prev) => ({ ...prev, note: null, quantity_change: null }))
      }

      revalidator.revalidate()
      setErrors(null)
      setOpen(false)
      toast.success(response.message)
    } catch (error) {
      const axiosError = error as AxiosError<{
        errors?: Record<string, string[]>
        message?: string
      }>

      if (axiosError.response && axiosError.response.status === 422) {
        setErrors(axiosError.response.data?.errors ?? null)
      } else if (axiosError.response && axiosError.response.status >= 400) {
        toast.error(axiosError.response.data?.message)
        setErrors(null)
      } else {
        setErrors(null)
      }
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={() => {
        setOpen((prev) => !prev)
        setErrors(null)
      }}
    >
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="text-xl font-semibold">
            Adjust Inventory
          </DialogTitle>
          <DialogDescription>
            Update the stock quantity for this item variant
          </DialogDescription>
        </DialogHeader>

        {/* ✅ Item Info Card */}
        {currentItem && (
          <div className="space-y-2 rounded-lg border bg-muted/30 p-4">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">
                  Item
                </p>
                <p className="text-base font-semibold">
                  {currentItem.item?.name || "N/A"}
                </p>
              </div>
              <Badge
                variant="outline"
                className={
                  "capitalize" +
                  " " +
                  ((currentItem.item?.type as string) === "fixed" && "bg-primary")
                }
              >
                {currentItem.item?.type || "N/A"}
              </Badge>
            </div>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">
                  Description
                </p>
                <p className="text-sm text-foreground/90">
                  {currentItem.description || "N/A"}
                </p>
              </div>
              <div className="text-right">
                <p className="text-sm font-medium text-muted-foreground">
                  Current Stock
                </p>
                <p className="text-xl font-bold text-primary">{currentStock}</p>
              </div>
            </div>
          </div>
        )}

        <div className="space-y-4 py-2">
          {/* ✅ Quantity Change */}
          <div className="space-y-2">
            <Label htmlFor="quantity" className="flex items-center gap-2">
              Quantity Change
              <span className="text-xs text-muted-foreground">
                (positive = add, negative = subtract)
              </span>
            </Label>
            {errors?.quantity_change && (
              <p className="text-sm text-red-400">{errors?.quantity_change}</p>
            )}

            <div>
              <Input
                name="quantity_change"
                id="quantity"
                type="number"
                step={isDiscreteUnit ? "1" : "0.01"}
                inputMode={isDiscreteUnit ? "numeric" : "decimal"}
                placeholder="Enter quantity change"
                value={data.quantity_change ?? ""}
                onChange={(e) => handleChange(e)}
              />
            </div>

            {data.quantity_change && (
              <div className="flex items-center gap-2 text-sm">
                <span className="text-muted-foreground">
                  New stock will be:
                </span>
                <span className="font-semibold">{newStock}</span>
                <span className="text-muted-foreground">
                  ({data.quantity_change < 0 ? "decrease" : "increase"} by{" "}
                  {Math.abs(data.quantity_change)})
                </span>
              </div>
            )}
          </div>

          {/* ✅ Note */}
          <div className="space-y-2">
            <Label htmlFor="note">Note</Label>
            {errors?.note && (
              <p className="text-sm text-red-400">{errors?.note}</p>
            )}

            <Textarea
              name="note"
              id="note"
              placeholder="Enter a note or reason for this adjustment..."
              value={data.note ?? ""}
              onChange={(e) => handleChange(e)}
              className="resize-none"
              rows={3}
            />
          </div>
        </div>

        <DialogFooter className="flex gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => setOpen(false)}
          >
            Cancel
          </Button>
          <Button
            type="button"
            onClick={handleSubmit}
            className="min-w-[120px]"
          >
            Update Stock
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
