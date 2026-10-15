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
import type { AxiosError } from "axios"
import { toast } from "sonner"
import { useRevalidator } from "react-router-dom"
import { adjustCasket } from "@/services/inventory.service"
import type {
  AdjustCasketInventoryRequest,
  Casket,
} from "@/types/inventory.type"

interface AdjustCasketInventoryDialogProps {
  open: boolean
  setOpen: React.Dispatch<React.SetStateAction<boolean>>
  currentCasket: Casket | null
}

export function AdjustCasketInventoryDialog({
  open,
  setOpen,
  currentCasket,
}: AdjustCasketInventoryDialogProps) {
  const [data, setData] = useState<AdjustCasketInventoryRequest>({
    casket_id: currentCasket?.id ?? null,
    quantity_change: null,
    note: null,
  })
  const [errors, setErrors] = useState<Record<string, string[]> | null>(null)
  const revalidator = useRevalidator()

  function handleChange(
    event:
      | React.ChangeEvent<HTMLInputElement>
      | React.ChangeEvent<HTMLTextAreaElement>
  ) {
    const { name, value } = event.target
    setData((previous) => ({ ...previous, [name]: value }))
  }

  const currentStock = Number(currentCasket?.stock ?? 0)
  const newStock = data.quantity_change
    ? currentStock + Number(data.quantity_change)
    : currentStock

  async function handleSubmit() {
    if (currentCasket?.id == null) {
      toast.error("No casket was selected.")
      return
    }

    if (newStock < 0) {
      setErrors({
        quantity_change: [
          "The quantity change cannot reduce stock below zero.",
        ],
      })
      return
    }

    const payload: AdjustCasketInventoryRequest = {
      ...data,
      casket_id: currentCasket.id,
    }

    try {
      const response = await adjustCasket(payload)
      setData({
        casket_id: currentCasket.id,
        note: null,
        quantity_change: null,
      })
      setErrors(null)
      setOpen(false)
      revalidator.revalidate()
      toast.success(response.message)
    } catch (error) {
      const axiosError = error as AxiosError<{
        errors?: Record<string, string[]>
        message?: string
      }>

      if (axiosError.response?.status === 422) {
        setErrors(axiosError.response.data?.errors ?? null)
      } else if (axiosError.response && axiosError.response.status >= 400) {
        toast.error(axiosError.response.data?.message)
        setErrors(null)
      } else {
        setErrors(null)
        toast.error("Unable to update casket stock.")
      }
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        setOpen(nextOpen)
        if (!nextOpen) setErrors(null)
      }}
    >
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="text-xl font-semibold">
            Adjust Casket Stock
          </DialogTitle>
          <DialogDescription>
            Add or subtract stock for this casket and record the reason.
          </DialogDescription>
        </DialogHeader>

        {currentCasket && (
          <div className="space-y-2 rounded-lg border bg-muted/30 p-4">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">
                  Casket
                </p>
                <p className="text-base font-semibold capitalize">
                  {currentCasket.type}
                </p>
              </div>
              <Badge variant="outline" className="capitalize">
                {currentCasket.size}
              </Badge>
            </div>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">
                  Details
                </p>
                <p className="text-sm text-foreground/90 capitalize">
                  {currentCasket.color} · {currentCasket.size}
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
          <div className="space-y-2">
            <Label htmlFor="casket-quantity-change">
              Quantity Change
              <span className="ml-2 text-xs text-muted-foreground">
                (positive = add, negative = subtract)
              </span>
            </Label>
            {errors?.quantity_change && (
              <p className="text-sm text-red-400">
                {errors.quantity_change.join(", ")}
              </p>
            )}
            <Input
              name="quantity_change"
              id="casket-quantity-change"
              type="number"
              min={-currentStock}
              step="1"
              inputMode="numeric"
              placeholder="Enter quantity change"
              value={data.quantity_change ?? ""}
              onChange={handleChange}
            />
            {data.quantity_change !== null && (
              <p className="text-sm text-muted-foreground">
                New stock will be:{" "}
                <span className="font-semibold text-foreground">
                  {newStock}
                </span>
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="casket-adjustment-note">Note</Label>
            {errors?.note && (
              <p className="text-sm text-red-400">{errors.note.join(", ")}</p>
            )}
            <Textarea
              name="note"
              id="casket-adjustment-note"
              placeholder="Enter a note or reason for this adjustment..."
              value={data.note ?? ""}
              onChange={handleChange}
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
