import * as React from "react"
import { useMemo, useState } from "react"
import type {
  CreateSupplierItemRequest,
  Item,
  ItemDetail,
} from "@/types/purchasing.type"
import type { ApiItems } from "@/pages/roles/pc/supplier/items/Create"

import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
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
import { useParams } from "react-router-dom"
import type { AxiosError } from "axios"

interface Props {
  apiItems: ApiItems[]
}

interface SelectedItem {
  id: ApiItems["id"]
  name: string
  detail: string
  price: number
}

const SupplierItemCreateForm = ({ apiItems }: Props) => {
  const [itemStorage, setItemStorage] = useState<ApiItems[]>(apiItems)
  const [data, setData] = useState<{
    items: {
      item_id: Item["id"]
      item_detail_id: ItemDetail["id"]
      price: number | undefined
    }[]
  }>({
    items: [],
  })

  const items = useMemo<ApiItems[]>(() => {
    if (data.items.length === 0)
      return itemStorage.sort((a, b) => a.name.localeCompare(b.name))

    return itemStorage
      .map((item) => {
        const itemDetailIds = new Set(
          data.items.map((datum) => datum.item_detail_id)
        )

        return {
          ...item,
          details: item.item_details.filter(
            (detail) => !itemDetailIds.has(detail.id)
          ),
        }
      })
      .sort((a, b) => a.name.localeCompare(b.name))
  }, [itemStorage, data])

  const params = useParams()
  const [selectedItems, setSelectedItems] = useState<SelectedItem[]>([])

  const [currentInput, setCurrentInput] = useState<{
    item_id: Item["id"]
    item_detail_id: ItemDetail["id"]
    price: number | undefined
  }>({
    item_id: "",
    item_detail_id: "",
    price: undefined,
  })

  const selectedItemName = useMemo(() => {
    if (!currentInput.item_id) return ""
    return items.find((item) => item.id === currentInput.item_id)?.name ?? ""
  }, [items, currentInput.item_id])

  const selectedDetailDescription = useMemo(() => {
    if (!currentInput.item_detail_id) return ""
    const item = items.find((i) => i.id === currentInput.item_id)
    return (
      item?.item_details?.find((d) => d.id === currentInput.item_detail_id)
        ?.description ?? ""
    )
  }, [items, currentInput.item_id, currentInput.item_detail_id])

  const itemDetailsList: ItemDetail[] = useMemo(() => {
    if (currentInput.item_id === "") return []
    return (
      items.find((item) => item.id === currentInput.item_id)?.item_details ?? []
    )
  }, [items, currentInput.item_id])

  const isItemSelected = currentInput.item_id !== ""

  function handleAddBtn(e: React.MouseEvent<HTMLButtonElement>) {
    e.preventDefault()

    if (!currentInput.item_id) {
      toast.info("Please select an item")
      return
    }

    if (!currentInput.item_detail_id) {
      toast.info("Please select a detail")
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
      const itemsResponse = await fetchRemainingItems(params.id ?? "")

      setData({ items: [] })
      setSelectedItems([])
      setItemStorage(itemsResponse?.data)

      toast.message(response.message ?? "")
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
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Responsive grid: 1 column on small, 2 columns on md+ */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        {/* Main Form Card - spans full width when no items added */}
        <div>
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-xl">
                <Package className="h-5 w-5 text-primary" />
                Add Supplier Items
              </CardTitle>
              <p className="text-sm text-muted-foreground">
                Select items, add details, and set prices
              </p>
            </CardHeader>
            <CardContent className="space-y-5">
              {/* Item Selection */}
              <div className="space-y-2">
                <Label className="text-sm font-medium">
                  Item <span className="text-destructive">*</span>
                </Label>
                <Select
                  value={selectedItemName}
                  onValueChange={handleSelectedItem}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Select an item" />
                  </SelectTrigger>
                  <SelectContent className="w-full">
                    <SelectGroup>
                      {items?.map((item) => (
                        <SelectItem key={item.id} value={item.id}>
                          {item.name}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </div>

              {/* Detail Selection */}
              <div className="space-y-2">
                <Label className="flex items-center gap-1.5 text-sm font-medium">
                  <Layers className="h-3.5 w-3.5 text-muted-foreground" />
                  Detail <span className="text-destructive">*</span>
                </Label>
                <Select
                  value={selectedDetailDescription}
                  onValueChange={handleSelectedDetail}
                  disabled={!isItemSelected}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue
                      placeholder={
                        !isItemSelected
                          ? "Select an item first"
                          : "Select a detail"
                      }
                    />
                  </SelectTrigger>
                  <SelectContent className="w-full">
                    <SelectGroup>
                      {itemDetailsList.map((detail) => (
                        <SelectItem key={detail.id} value={detail.id}>
                          {detail.description}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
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

              {/* Add Button */}
              <Button
                type="button"
                onClick={handleAddBtn}
                disabled={
                  !isItemSelected ||
                  !currentInput.item_detail_id ||
                  !currentInput.price
                }
                className="w-full gap-2"
                size="lg"
              >
                <Plus className="h-4 w-4" />
                Add Item
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* Added Items Card - only visible when items exist */}
        {data.items.length > 0 ? (
          <div>
            <Card>
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="flex items-center gap-2 text-lg">
                    Added Items
                    <Badge variant="secondary" className="ml-2">
                      {data.items.length}
                    </Badge>
                  </CardTitle>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                {selectedItems?.map((item, index) => (
                  <div
                    key={index}
                    className="flex items-center justify-between rounded-lg border bg-card p-3 transition-colors hover:bg-accent/50"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <p className="truncate text-sm font-medium">
                          {item.name}
                        </p>
                        <Badge
                          variant="outline"
                          className="text-xs font-normal"
                        >
                          {item.detail}
                        </Badge>
                      </div>
                      <p className="mt-0.5 text-sm text-muted-foreground">
                        ₱{item.price?.toFixed(2)}
                      </p>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => handleRemoveItem(index)}
                      className="h-8 w-8 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
              </CardContent>
              <CardFooter>
                <Button type="submit" className="w-full gap-2" size="lg">
                  Create {data.items.length} Supplier Item
                  {data.items.length > 1 ? "s" : ""}
                </Button>
              </CardFooter>
            </Card>
          </div>
        ) : (
          <Card className="flex h-full flex-col items-center justify-center border-dashed text-center">
            <CardHeader className="w-full">
              <Package className="mx-auto h-12 w-12 text-muted-foreground/50" />
              <CardTitle className="text-lg text-muted-foreground">
                No Items Added
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                Use the form on the left to add items.
              </p>
            </CardContent>
          </Card>
        )}
      </div>
    </form>
  )
}

export default SupplierItemCreateForm
