import * as React from "react"
import { useEffect, useState } from "react"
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
import { Textarea } from "@/components/ui/textarea"
import type { Casket } from "@/types/inventory.type"
import type { CreateItemRequest } from "@/types/inventory.type"
import { createItem } from "@/services/inventory.service"
import type { AxiosError } from "axios"
import { toast } from "sonner"
import { useRevalidator } from "react-router-dom"

const UNITS = [
  ["piece", "Piece (pc)"],
  ["box", "Box"],
  ["set", "Set"],
] as const

interface LinkCasketToItemDialogProps {
  open: boolean
  setOpen: (open: boolean) => void
  casket: Casket | null
}

export function LinkCasketToItemDialog({
  open,
  setOpen,
  casket,
}: LinkCasketToItemDialogProps) {
  const revalidator = useRevalidator()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [itemName, setItemName] = useState("")
  const [description, setDescription] = useState("")
  const [unit, setUnit] = useState("piece")
  const [rop, setRop] = useState<number | string>("0")

  useEffect(() => {
    if (open && casket) {
      const name = casket.type ? `Casket - ${casket.type}` : "Casket"
      const descParts = [
        casket.type,
        casket.color,
        casket.size,
        casket.price ? `PHP ${casket.price}` : null,
      ].filter(Boolean)
      setItemName(name)
      setDescription(descParts.join(" - "))
      setUnit("piece")
      setRop("0")
    }
  }, [open, casket])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!casket) return

    setIsSubmitting(true)

    try {
      const data: CreateItemRequest = {
        items: [
          {
            item_id: null,
            item_name: itemName.trim(),
            description: description.trim(),
            item_type: "casket",
            rop: Number(rop) || 0,
            item_unit: unit,
            casket_id: casket.id,
          },
        ],
      }

      await createItem(data)
      toast.success("Casket linked as item successfully")
      setOpen(false)
      revalidator.revalidate()
    } catch (error) {
      const axiosError = error as AxiosError
      const errorData = axiosError.response?.data as any
      const errorMessage =
        errorData?.message || "Failed to link casket as item"
      toast.error(errorMessage)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>Link Casket to Item</DialogTitle>
            <DialogDescription>
              Create an item record that represents this casket.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="item-name">Item Name</Label>
                <Input
                  id="item-name"
                  value={itemName}
                  onChange={(e) => setItemName(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="unit">Unit</Label>
                <select
                  id="unit"
                  value={unit}
                  onChange={(e) => setUnit(e.target.value)}
                  className="border-input bg-background ring-offset-background placeholder:text-muted-foreground focus-visible:ring-ring flex h-10 w-full rounded-md border px-3 py-2 text-sm file:border-0 file:bg-transparent file:text-sm file:font-medium focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50"
                  required
                >
                  {UNITS.map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                required
                rows={3}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="rop">Reorder Point (ROP)</Label>
              <Input
                id="rop"
                type="number"
                min="0"
                step="0.01"
                value={rop}
                onChange={(e) => setRop(e.target.value)}
                required
              />
            </div>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting || !casket}>
              {isSubmitting ? "Linking..." : "Link Casket"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
