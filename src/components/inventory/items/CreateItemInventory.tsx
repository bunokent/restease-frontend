import * as React from "react"
import { useEffect, useMemo, useState } from "react"
import { Badge } from "@/components/ui/badge"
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Textarea } from "@/components/ui/textarea"
import { Layers, Package, Plus, Trash2 } from "lucide-react"
import type { Item } from "@/types/purchasing.type"
import type { CreateItemRequest } from "@/types/inventory.type"
import { createItem, fetchItemsName } from "@/services/inventory.service"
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
  ["fixed", "Fixed Asset"],
  ["consumable", "Consumable"],
] as const

type NewItem = CreateItemRequest["items"][number]

interface CreateItemInventoryProps {
  open: boolean
  setOpen: (open: boolean) => void
}

function emptyItem(): NewItem {
  return {
    item_id: "",
    item_name: "",
    description: "",
    item_type: null,
    item_unit: "",
    rop: null,
  }
}

export function CreateItemInventory({
  open,
  setOpen,
}: CreateItemInventoryProps) {
  const revalidator = useRevalidator()
  const [availableItems, setAvailableItems] = useState<Item[]>([])
  const [data, setData] = useState<CreateItemRequest>({
    items: [],
  })

  const [current, setCurrent] = useState<NewItem>(emptyItem)

  const [isLoading, setIsLoading] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)

  useEffect(() => {
    if (!open) return

    async function loadItems() {
      setIsLoading(true)

      try {
        const response = await fetchItemsName()
        setAvailableItems(response.data || [])
      } catch (error) {
        toast.error("Failed to load items")
      } finally {
        setIsLoading(false)
      }
    }

    loadItems()
  }, [open])

  /*
   * Find the selected existing item.
   */
  const selectedItem = useMemo(
    function () {
      return availableItems.find(function (item) {
        return item.id === current.item_id
      })
    },
    [availableItems, current.item_id]
  )

  const isExistingItem = Boolean(selectedItem)

  const isNewItem = current.item_id === null

  const canAddItem = useMemo(
    function () {
      const hasRequiredFields = Boolean(
        current.item_type &&
        current.item_unit &&
        current.rop !== null &&
        current.rop !== undefined &&
        current.description?.trim()
      )

      if (isExistingItem) {
        return hasRequiredFields
      }

      if (isNewItem) {
        return Boolean(current.item_name?.trim() && hasRequiredFields)
      }

      return false
    },
    [current, isExistingItem, isNewItem]
  )

  function updateCurrent(field: keyof NewItem, value: string | number | null) {
    setCurrent(function (prev) {
      return {
        ...prev,
        [field]: value,
      }
    })
  }

  /*
   * Handle item selection.
   */
  function handleItemChange(value: string | null) {
    if (!value) return

    /*
     * CREATE NEW ITEM
     *
     * item_id = null
     * item_name will be entered manually.
     */
    if (value === "new") {
      setCurrent(function (prev) {
        return {
          ...prev,
          item_id: null,
          item_name: "",
          item_type: null,
          item_unit: "",
        }
      })

      return
    }

    const item = availableItems.find(function (option) {
      return option.id === value
    })

    if (item) {
      setCurrent(function (prev) {
        return {
          ...prev,
          item_id: item.id,
          item_name: "",
          item_type: item.type,
          item_unit: item.unit,
        }
      })
    }
  }

  function handleItemNameChange(event: React.ChangeEvent<HTMLInputElement>) {
    updateCurrent("item_name", event.target.value)
  }

  function handleTypeChange(value: string | null) {
    updateCurrent("item_type", value)
  }

  function handleUnitChange(value: string | null) {
    updateCurrent("item_unit", value)
  }

  function handleRopChange(event: React.ChangeEvent<HTMLInputElement>) {
    const raw = event.target.value
    updateCurrent("rop", raw === "" ? null : Number(raw))
  }

  function handleDescriptionChange(
    event: React.ChangeEvent<HTMLTextAreaElement>
  ) {
    updateCurrent("description", event.target.value)
  }

  function handleAddItem(event: React.MouseEvent<HTMLButtonElement>) {
    event.preventDefault()

    if (!canAddItem) {
      return
    }

    const itemToAdd: NewItem = {
      ...current,
      item_name: isExistingItem ? "" : current.item_name.trim(),
    }

    setData(function (prev) {
      return {
        items: [...prev.items, itemToAdd],
      }
    })

    setCurrent(emptyItem())
  }

  function removeItem(index: number) {
    setData(function (prev) {
      return {
        items: prev.items.filter(function (_, itemIndex) {
          return itemIndex !== index
        }),
      }
    })
  }

  function handleRemoveByIndex(index: number) {
    return function () {
      removeItem(index)
    }
  }

  function handleOpenChange(nextOpen: boolean) {
    if (!nextOpen) {
      setCurrent(emptyItem())

      setData({
        items: [],
      })
    }

    setOpen(nextOpen)
  }

  async function handleSubmit() {
    if (data.items.length === 0) {
      toast.error("Please add at least one item")
      return
    }

    setIsSubmitting(true)

    try {
      console.log(data)

      const response = await createItem(data)

      toast.success(response.message || "Items created successfully")

      revalidator.revalidate()
      setCurrent(emptyItem())

      setData({
        items: [],
      })

      setOpen(false)
    } catch (error) {
      const axiosError = error as AxiosError<{
        message?: string
      }>

      toast.error(
        axiosError.response?.data?.message || "Failed to create inventory items"
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-h-dvh overflow-hidden sm:max-w-6xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-xl">
            <Package className="h-5 w-5 text-primary" />
            Create Inventory Items
          </DialogTitle>

          <DialogDescription>
            Add items and review everything in a compact table.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-5">
          <div className="grid max-h-[70vh] grid-cols-1 gap-6 overflow-hidden lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
            <div className="rounded-lg border border-border/60 p-5">
              <h3 className="mb-5 text-base font-semibold">Item Details</h3>

              <div className="space-y-4">
                <div className="space-y-2">
                  <Label>Item</Label>

                  <Select
                    value={current.item_id === null ? "new" : current.item_id}
                    onValueChange={handleItemChange}
                    disabled={isLoading}
                  >
                    <SelectTrigger className="w-full">
                      {isLoading ? (
                        <span>Loading items...</span>
                      ) : current.item_id ? (
                        availableItems.find(
                          (item) => item.id === current.item_id
                        )?.name
                      ) : (
                        "New Item"
                      )}
                    </SelectTrigger>

                    <SelectContent>
                      {availableItems.map(function (item) {
                        return (
                          <SelectItem key={item.id} value={item.id}>
                            {item.name}
                          </SelectItem>
                        )
                      })}

                      <SelectItem value="new" className="text-primary">
                        <span className="flex items-center gap-2">
                          <Plus className="h-4 w-4" />
                          Create new item
                        </span>
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {isNewItem && (
                  <div className="space-y-2">
                    <Label htmlFor="item-name">Item Name</Label>

                    <Input
                      id="item-name"
                      value={current.item_name}
                      onChange={handleItemNameChange}
                      placeholder="Enter item name"
                    />
                  </div>
                )}

                <div className="space-y-2">
                  <Label className="flex items-center gap-1.5">
                    <Layers className="h-3.5 w-3.5 text-muted-foreground" />
                    Item Type
                  </Label>

                  <Select
                    value={current.item_type ?? ""}
                    onValueChange={handleTypeChange}
                    disabled={isExistingItem}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Select item type" />
                    </SelectTrigger>

                    <SelectContent>
                      {ITEM_TYPES.map(function (type) {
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

                  <Select
                    value={current.item_unit ?? ""}
                    onValueChange={handleUnitChange}
                    disabled={isExistingItem}
                  >
                    <SelectTrigger className="w-full">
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

                  <Input
                    id="rop"
                    type="number"
                    min="0"
                    step="0.01"
                    inputMode="decimal"
                    required
                    value={current.rop ?? ""}
                    onChange={handleRopChange}
                    placeholder="Enter reorder point"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="description">Description</Label>

                  <Textarea
                    id="description"
                    value={current.description}
                    onChange={handleDescriptionChange}
                    placeholder="Describe this item"
                    rows={4}
                  />
                </div>

                <Button
                  type="button"
                  onClick={handleAddItem}
                  disabled={!canAddItem}
                  className="w-full gap-2"
                  size="lg"
                >
                  <Plus className="h-4 w-4" />
                  Add Item
                </Button>
              </div>
            </div>

            <div className="min-w-0 rounded-lg border border-border/60 p-5">
              <div className="mb-4 flex items-center gap-2">
                <h3 className="text-base font-semibold">Added Items</h3>

                <Badge variant="secondary">{data.items.length}</Badge>
              </div>

              {data.items.length > 0 ? (
                <div className="h-105 overflow-auto rounded-md border">
                  <Table>
                    <TableHeader className="bg-muted/40">
                      <TableRow>
                        <TableHead className="min-w-40">Item Name</TableHead>

                        <TableHead className="min-w-44">Description</TableHead>

                        <TableHead className="min-w-24">Unit</TableHead>

                        <TableHead className="min-w-20 text-right">
                          ROP
                        </TableHead>

                        <TableHead className="w-14 text-right">
                          Action
                        </TableHead>
                      </TableRow>
                    </TableHeader>

                    <TableBody>
                      {data.items.map(function (item, index) {
                        return (
                          <TableRow key={`${item.item_id ?? "new"}-${index}`}>
                            <TableCell className="font-medium">
                              <div className="flex flex-col gap-1.5">
                                <span>
                                  {item.item_id
                                    ? availableItems.find(
                                        (i) => i.id === item.item_id
                                      )?.name
                                    : item.item_name}
                                </span>

                                {item.item_type && (
                                  <Badge
                                    variant="outline"
                                    className="w-fit capitalize"
                                  >
                                    {item.item_type}
                                  </Badge>
                                )}
                              </div>
                            </TableCell>

                            <TableCell className="max-w-md wrap-break-word whitespace-normal">
                              {item.description}
                            </TableCell>

                            <TableCell>{item.item_unit}</TableCell>

                            <TableCell className="text-right tabular-nums">
                              {item.rop}
                            </TableCell>

                            <TableCell className="text-right">
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                onClick={handleRemoveByIndex(index)}
                                className="h-8 w-8 text-muted-foreground hover:text-destructive"
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </TableCell>
                          </TableRow>
                        )
                      })}
                    </TableBody>
                  </Table>
                </div>
              ) : (
                <div className="flex h-105 items-center justify-center rounded-md border border-dashed text-sm text-muted-foreground">
                  No items added yet.
                </div>
              )}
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
              disabled={data.items.length === 0 || isSubmitting}
            >
              {isSubmitting ? "Submitting..." : "Submit"}
            </Button>
          </DialogFooter>
        </div>
      </DialogContent>
    </Dialog>
  )
}

export default CreateItemInventory
