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
import { Info } from "lucide-react"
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

const ITEM_TYPES = [
  ["fixed", "Fixed Asset"],
  ["consumable", "Consumable"],
  ["casket", "Casket"],
] as const

const SELECT_CLASSES =
  "border-input bg-background ring-offset-background placeholder:text-muted-foreground focus-visible:ring-ring flex h-10 w-full rounded-md border px-3 py-2 text-sm file:border-0 file:bg-transparent file:text-sm file:font-medium focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50"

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
  const [errors, setErrors] = useState<Record<string, string[]> | null>(null)

  useEffect(() => {
    if (open && casket) {
      const name = casket.type ? `Casket - ${casket.type}` : "Casket"
      const descParts = [
        casket.type,
        casket.color,
        casket.size,
        casket.price ? `PHP ${casket.price}` : null,
      ].filter(Boolean)
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setItemName(name)
      setDescription(descParts.join(" - "))
      setUnit("piece")
      setRop("0")
      setErrors(null)
    }
  }, [open, casket])

  const fieldError = (field: string) => errors?.[`items.0.${field}`]?.[0]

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
      setErrors(null)
      setOpen(false)
      revalidator.revalidate()
    } catch (error) {
      const axiosError = error as AxiosError<{
        message?: string
        errors?: Record<string, string[]>
      }>

      if (axiosError.response && axiosError.response.status === 422) {
        setErrors(axiosError.response.data.errors ?? null)
      } else {
        toast.error(
          axiosError.response?.data?.message || "Failed to link casket as item"
        )
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>Link Casket to Item</DialogTitle>
            <DialogDescription>
              Create an item record that represents this casket.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="flex items-start gap-2 rounded-md border border-border/60 bg-muted/50 p-3 text-xs text-muted-foreground">
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <p>
                Type and unit are fixed for casket-linked items. Only item name,
                description, and ROP can be updated.
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="item-name">Item Name</Label>
              {fieldError("item_name") && (
                <p className="text-sm text-red-400">
                  {fieldError("item_name")}
                </p>
              )}
              <Input
                id="item-name"
                value={itemName}
                onChange={(e) => setItemName(e.target.value)}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              {fieldError("description") && (
                <p className="text-sm text-red-400">
                  {fieldError("description")}
                </p>
              )}
              <Textarea
                id="description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                required
                rows={3}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="item-type">Item Type</Label>
              <select
                id="item-type"
                value="casket"
                disabled
                className={SELECT_CLASSES}
              >
                {ITEM_TYPES.map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="unit">Unit</Label>
              <select
                id="unit"
                value={unit}
                disabled
                className={SELECT_CLASSES}
              >
                {UNITS.map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="rop">Reorder Point (ROP)</Label>
              {fieldError("rop") && (
                <p className="text-sm text-red-400">{fieldError("rop")}</p>
              )}
              <Input
                id="rop"
                type="number"
                min="0"
                step="1"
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
