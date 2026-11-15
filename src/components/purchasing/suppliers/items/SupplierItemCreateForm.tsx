import * as React from "react"
import { useEffect, useMemo, useState } from "react"
import { useParams, useRevalidator } from "react-router-dom"
import type {
  CreateSupplierItemRequest,
  Item,
  ItemDetail,
} from "@/types/purchasing.type"
import type { ApiItems } from "@/pages/roles/pc/supplier/items/Index"

import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from "@/components/ui/combobox"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Layers, Package, PhilippinePeso, Plus, X } from "lucide-react"
import { toast } from "sonner"
import {
  createSupplierItem,
  fetchRemainingItems,
} from "@/services/purchasing.service.ts"
import type { AxiosError } from "axios"

interface Props {
  open: boolean
  setOpen: React.Dispatch<React.SetStateAction<boolean>>
}

interface SelectedItem {
  id: ApiItems["id"]
  name: string
  detail: string
  price: number
}

/** Case-insensitive "contains" matcher shared by both comboboxes. */
function caseInsensitiveContains(
  item: unknown,
  query: string,
  itemToString?: (value: unknown) => string
) {
  const label = itemToString?.(item) ?? ""
  return label.toLowerCase().includes(query.trim().toLowerCase())
}

const SupplierItemCreateForm = ({ open, setOpen }: Props) => {
  const [itemStorage, setItemStorage] = useState<ApiItems[]>([])

  const params = useParams()
  const revalidator = useRevalidator()
  const [selectedItems, setSelectedItems] = useState<SelectedItem[]>([])

  const [data, setData] = useState<{
    items: {
      item_id: Item["id"]
      item_detail_id: ItemDetail["id"]
      price: number | undefined
    }[]
  }>({
    items: [],
  })

  const [currentInput, setCurrentInput] = useState<{
    item_id: Item["id"]
    item_detail_id: ItemDetail["id"]
    price: number | undefined
  }>({
    item_id: "",
    item_detail_id: "",
    price: undefined,
  })

  // ── Fetch remaining items when dialog opens ──
  useEffect(() => {
    if (!open) return

    let cancelled = false

    const load = async () => {
      try {
        const response = await fetchRemainingItems(params.id ?? "")
        if (!cancelled) {
          setItemStorage((response?.data ?? []) as ApiItems[])
        }
      } catch (error) {
        console.error(error)
      }
    }

    load()

    return () => {
      cancelled = true
    }
  }, [open, params.id])

  const items = useMemo<ApiItems[]>(() => {
    if (data.items.length === 0)
      return [...itemStorage].sort((a, b) => a.name.localeCompare(b.name))

    return [...itemStorage]
      .map((item) => {
        const itemDetailIds = new Set(
          data.items.map((datum) => datum.item_detail_id)
        )

        return {
          ...item,
          item_details: item.item_details.filter(
            (detail) => !itemDetailIds.has(detail.id)
          ),
        }
      })
      .sort((a, b) => a.name.localeCompare(b.name))
  }, [itemStorage, data])

  const itemDetailsList: ItemDetail[] = useMemo(() => {
    if (currentInput.item_id === "") return []
    return (
      items.find((item) => item.id === currentInput.item_id)?.item_details ?? []
    )
  }, [items, currentInput.item_id])

  // Resolved selected entities for the comboboxes (objects, never raw ids)
  const selectedItem = useMemo(() => {
    if (!currentInput.item_id) return null
    return items.find((item) => item.id === currentInput.item_id) ?? null
  }, [items, currentInput.item_id])

  const selectedDetail = useMemo(() => {
    if (!currentInput.item_detail_id) return null
    return (
      itemDetailsList.find(
        (detail) => detail.id === currentInput.item_detail_id
      ) ?? null
    )
  }, [itemDetailsList, currentInput.item_detail_id])

  const isItemSelected = currentInput.item_id !== ""

  function handleAddBtn(e: React.MouseEvent<HTMLButtonElement>) {
    e.preventDefault()

    if (!currentInput.item_id) {
      toast.info("Please select an item")
      return
    }

    if (!currentInput.item_detail_id) {
      toast.info("Please select a description")
      return
    }

    if (!currentInput.price) {
      toast.info("Please enter a price")
      return
    }

    setData((prev) => ({
      items: [
        ...prev.items,
        {
          item_id: currentInput.item_id,
          item_detail_id: currentInput.item_detail_id,
          price: currentInput.price,
        },
      ],
    }))

    const foundItem = items.find((item) => item.id === currentInput.item_id)
    const foundDetail = foundItem?.item_details.find(
      (detail) => detail.id === currentInput.item_detail_id
    )

    if (foundItem && foundDetail) {
      setSelectedItems((prev) => [
        ...prev,
        {
          id: foundItem.id,
          name: foundItem.name,
          detail: foundDetail.description,
          price: currentInput.price ?? 0,
        },
      ])
    }

    // Reset the form fields (both comboboxes return to their placeholder)
    setCurrentInput({
      item_id: "",
      item_detail_id: "",
      price: undefined,
    })
  }

  function handleRemoveItem(index: number) {
    setData((prev) => ({
      items: prev.items.filter((_, i) => i !== index),
    }))
    setSelectedItems((prev) => [...prev.filter((_, i) => i !== index)])
  }

  function handleSelectedItem(value: string | null) {
    setCurrentInput((prev) => ({
      ...prev,
      item_id: value ?? "",
      item_detail_id: "",
    }))
  }

  function handleSelectedDetail(value: string | null) {
    setCurrentInput((prev) => ({
      ...prev,
      item_detail_id: value ?? "",
    }))
  }

  function handlePriceChange(e: React.ChangeEvent<HTMLInputElement>) {
    const value = e.target.value
    setCurrentInput((prev) => ({
      ...prev,
      price: value ? parseFloat(value) : undefined,
    }))
  }

  async function handleSubmit(e: React.SubmitEvent<HTMLFormElement>) {
    e.preventDefault()

    try {
      const formData: CreateSupplierItemRequest = {
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        items: data.items.map(({ item_id, ...rest }) => rest),
      }

      const response = await createSupplierItem(params.id ?? "", formData)

      // Refetch remaining items
      const remaining = await fetchRemainingItems(params.id ?? "")
      setItemStorage((remaining?.data ?? []) as ApiItems[])

      // Reset local form state
      setData({ items: [] })
      setSelectedItems([])
      setCurrentInput({
        item_id: "",
        item_detail_id: "",
        price: undefined,
      })

      toast.success(response.message ?? "Items added successfully.")
      setOpen(false)

      // Refresh the parent page loader
      revalidator.revalidate()
    } catch (error) {
      const axiosError = error as AxiosError

      if (axiosError.response?.status === 400) {
        // eslint-disable-next-line @typescript-eslint/ban-ts-comment
        // @ts-expect-error
        toast.error(axiosError.response?.data.message ?? "")
      }
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="flex max-h-[90vh] flex-col gap-0 p-0 sm:max-w-5xl">
        <DialogHeader className="border-b px-6 py-5">
          <DialogTitle className="flex items-center gap-2 text-lg">
            <Package className="h-5 w-5 text-primary" />
            Add Supplier Items
          </DialogTitle>
          <DialogDescription>
            Select items, add details, and set prices. You can add multiple
            items before saving.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          <div className="min-h-0 flex-1 overflow-y-auto px-6 py-6">
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              {/* ── Left: Form ── */}
              <Card className="gap-0 py-0">
                <CardHeader className="border-b px-5 py-4">
                  <CardTitle className="text-base font-semibold">
                    Item Details
                  </CardTitle>
                  <p className="text-sm text-muted-foreground">
                    Fill in the fields below to add an item
                  </p>
                </CardHeader>

                <CardContent className="space-y-5 p-5">
                  {/* Item Selection */}
                  <div className="space-y-2">
                    <Label className="text-sm font-medium">
                      Item <span className="text-destructive">*</span>
                    </Label>
                    <Combobox
                      items={items}
                      itemToStringValue={(item) => (item as ApiItems).name}
                      value={selectedItem}
                      onValueChange={(item) =>
                        handleSelectedItem((item as ApiItems | null)?.id ?? "")
                      }
                      filter={caseInsensitiveContains}
                      autoHighlight
                    >
                      <ComboboxInput
                        placeholder="Search item name..."
                        className="w-full"
                      />
                      <ComboboxContent sideOffset={4}>
                        <ComboboxEmpty>No item found.</ComboboxEmpty>
                        <ComboboxList>
                          {(item) => (
                            <ComboboxItem key={item.id} value={item}>
                              {item.name}
                            </ComboboxItem>
                          )}
                        </ComboboxList>
                      </ComboboxContent>
                    </Combobox>
                  </div>

                  {/* Description Selection */}
                  <div className="space-y-2">
                    <Label className="flex items-center gap-1.5 text-sm font-medium">
                      <Layers className="h-3.5 w-3.5 text-muted-foreground" />
                      Description <span className="text-destructive">*</span>
                    </Label>
                    <Combobox
                      items={itemDetailsList}
                      itemToStringValue={(detail) =>
                        (detail as ItemDetail).description
                      }
                      value={selectedDetail}
                      onValueChange={(detail) =>
                        handleSelectedDetail(
                          (detail as ItemDetail | null)?.id ?? ""
                        )
                      }
                      filter={caseInsensitiveContains}
                      disabled={!isItemSelected}
                      autoHighlight
                    >
                      <ComboboxInput
                        placeholder="Select Description"
                        className="w-full"
                        disabled={!isItemSelected}
                      />
                      <ComboboxContent sideOffset={4}>
                        <ComboboxEmpty>No description found.</ComboboxEmpty>
                        <ComboboxList>
                          {(detail) => (
                            <ComboboxItem key={detail.id} value={detail}>
                              {detail.description}
                            </ComboboxItem>
                          )}
                        </ComboboxList>
                      </ComboboxContent>
                    </Combobox>
                    {!isItemSelected && (
                      <p className="text-xs text-muted-foreground">
                        Please select an item first
                      </p>
                    )}
                  </div>

                  {/* Price Input */}
                  <div className="space-y-2">
                    <Label className="flex items-center gap-1.5 text-sm font-medium">
                      <PhilippinePeso className="h-3.5 w-3.5 text-muted-foreground" />
                      Price <span className="text-destructive">*</span>
                    </Label>
                    <div className="relative">
                      <span className="absolute top-1/2 left-3 -translate-y-1/2 text-muted-foreground">
                        ₱
                      </span>
                      <Input
                        type="number"
                        value={currentInput.price ?? ""}
                        onChange={handlePriceChange}
                        disabled={!isItemSelected}
                        placeholder={
                          isItemSelected ? "0.00" : "Select an item first"
                        }
                        className="w-full pl-7"
                        step="0.01"
                        min="0"
                      />
                    </div>
                    {!isItemSelected && (
                      <p className="text-xs text-muted-foreground">
                        Please select an item first
                      </p>
                    )}
                  </div>

                  <Button
                    type="button"
                    onClick={handleAddBtn}
                    disabled={
                      !isItemSelected ||
                      !currentInput.item_detail_id ||
                      !currentInput.price
                    }
                    className="w-full cursor-pointer gap-2"
                    size="lg"
                  >
                    <Plus className="h-4 w-4" />
                    Add to List
                  </Button>
                </CardContent>
              </Card>

              {/* ── Right: Added items / empty state ── */}
              {data.items.length > 0 ? (
                <Card className="flex flex-col gap-0 py-0">
                  <CardHeader className="border-b px-5 py-4">
                    <CardTitle className="flex items-center gap-2 text-base font-semibold">
                      Added Items
                      <Badge variant="secondary">{data.items.length}</Badge>
                    </CardTitle>
                  </CardHeader>

                  <CardContent className="min-h-0 flex-1 space-y-3 overflow-y-auto p-5">
                    {selectedItems?.map((item, index) => (
                      <div
                        key={index}
                        className="flex items-start justify-between gap-3 rounded-lg border bg-card p-3 transition-colors hover:bg-accent/40"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium">
                            {item.name}
                          </p>
                          <Badge
                            variant="outline"
                            className="mt-1 max-w-full truncate text-xs font-normal"
                          >
                            {item.detail}
                          </Badge>
                          <p className="mt-1.5 font-mono text-sm font-semibold text-primary tabular-nums">
                            ₱{item.price?.toFixed(2)}
                          </p>
                        </div>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => handleRemoveItem(index)}
                          className="h-8 w-8 shrink-0 cursor-pointer text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    ))}
                  </CardContent>

                  <CardFooter className="border-t px-5 py-4">
                    <Button
                      type="submit"
                      className="w-full cursor-pointer gap-2"
                      size="lg"
                    >
                      Create {data.items.length} Supplier Item
                      {data.items.length > 1 ? "s" : ""}
                    </Button>
                  </CardFooter>
                </Card>
              ) : (
                <Card className="flex h-full min-h-[280px] flex-col items-center justify-center gap-0 border-dashed py-0">
                  <CardContent className="flex flex-col items-center justify-center gap-3 p-8 text-center">
                    <div className="rounded-full bg-muted p-3">
                      <Package className="h-6 w-6 text-muted-foreground/60" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-foreground">
                        No items added yet
                      </p>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        Fill out the form on the left and click "Add to List".
                      </p>
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export default SupplierItemCreateForm
