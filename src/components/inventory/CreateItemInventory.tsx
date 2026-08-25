import * as React from "react"
import { useEffect, useMemo, useState } from "react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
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
import { fetchItemsName } from "@/services/inventory.service"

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
  }
}

export function CreateItemInventory({
  open,
  setOpen,
}: CreateItemInventoryProps) {
  const [availableItems, setAvailableItems] = useState<Item[]>([])
  const [data, setData] = useState<CreateItemRequest>({ items: [] })
  const [current, setCurrent] = useState<NewItem>(emptyItem)
  const [isLoading, setIsLoading] = useState(false)

  useEffect(() => {
    if (!open) return

    async function loadItems() {
      setIsLoading(true)
      try {
        const response = await fetchItemsName()
        setAvailableItems(response.data || [])
      } finally {
        setIsLoading(false)
      }
    }

    loadItems()
  }, [open])

  const selectedItem = useMemo(
    function () {
      return availableItems.find(function (item) {
        return item.id === current.item_id
      })
    },
    [availableItems, current.item_id]
  )

  const isExistingItem = Boolean(selectedItem)

  const canAddItem = useMemo(
    function () {
      return Boolean(
        current.item_name &&
        current.item_type &&
        current.item_unit &&
        current.description
      )
    },
    [current]
  )

  const currentItemLabel = isExistingItem
    ? selectedItem?.name || ""
    : current.item_name

  function updateCurrent(field: keyof NewItem, value: string | null) {
    setCurrent(function (prev) {
      return { ...prev, [field]: value }
    })
  }

  function handleItemChange(value: string | null) {
    if (!value) return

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
          item_name: item.name,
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

  function handleDescriptionChange(
    event: React.ChangeEvent<HTMLTextAreaElement>
  ) {
    updateCurrent("description", event.target.value)
  }

  function handleAddItem(event: React.MouseEvent<HTMLButtonElement>) {
    event.preventDefault()
    if (!canAddItem) return

    setData(function (prev) {
      return { items: [...prev.items, current] }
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
      setData({ items: [] })
    }
    setOpen(nextOpen)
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

        <div className="space-y-4">
          <div className="grid max-h-[70vh] grid-cols-1 gap-4 overflow-hidden lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Item Details</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label>Item</Label>
                  <Select
                    value={current.item_id ?? ""}
                    onValueChange={handleItemChange}
                    disabled={isLoading}
                  >
                    <SelectTrigger className="w-full">
                      {selectedItem ? (
                        <span>{selectedItem.name}</span>
                      ) : isLoading ? (
                        "Loading items..."
                      ) : (
                        "Select an item"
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

                <div className="space-y-2">
                  <Label htmlFor="item-name">Item Name</Label>
                  <Input
                    id="item-name"
                    value={currentItemLabel}
                    onChange={handleItemNameChange}
                    disabled={isExistingItem}
                    placeholder="Enter item name"
                  />
                </div>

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
              </CardContent>
            </Card>

            <Card className="overflow-hidden">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-base">
                  Added Items
                  <Badge variant="secondary">{data.items.length}</Badge>
                </CardTitle>
              </CardHeader>
              <CardContent className="h-full overflow-hidden">
                {data.items.length > 0 ? (
                  <div className="h-105 overflow-auto rounded-md border">
                    <Table>
                      <TableHeader className="bg-muted/40">
                        <TableRow>
                          <TableHead className="min-w-40">Item Name</TableHead>
                          <TableHead className="min-w-44">
                            Description
                          </TableHead>
                          <TableHead className="min-w-28">Type</TableHead>
                          <TableHead className="min-w-24">Unit</TableHead>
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
                                {item.item_name}
                              </TableCell>
                              <TableCell className="max-w-md wrap-break-word whitespace-normal">
                                {item.description}
                              </TableCell>
                              <TableCell>
                                <Badge variant="outline">
                                  {item.item_type}
                                </Badge>
                              </TableCell>
                              <TableCell>{item.item_unit}</TableCell>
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
              </CardContent>
            </Card>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={function () {
                handleOpenChange(false)
              }}
            >
              Close
            </Button>
          </DialogFooter>
        </div>
      </DialogContent>
    </Dialog>
  )
}

export default CreateItemInventory
