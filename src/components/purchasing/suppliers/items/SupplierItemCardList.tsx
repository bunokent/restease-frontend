import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card"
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
import { Separator } from "@/components/ui/separator"
import { Edit, Inbox, Plus, Trash2 } from "lucide-react"
import type { SupplierItems } from "@/pages/roles/pc/supplier/items/Index.tsx"
import type {
  SupplierItem,
  UpdateSupplierItemRequest,
} from "@/types/purchasing.type.ts"
import { type AxiosError } from "axios"
import {
  destroySupplierItem,
  updateSupplierItemPrice,
} from "@/services/purchasing.service.ts"
import { Link, useParams } from "react-router-dom"
import { toast } from "sonner"
import { useState } from "react"
import * as React from "react"

export function SupplierItemCardList({
  apiItems,
}: {
  apiItems: SupplierItems[]
}) {
  const params = useParams()
  const [items, setItems] = useState<SupplierItems[]>(apiItems)

  const [data, setData] = useState<UpdateSupplierItemRequest>({
    supplier_item_id: "",
    price: undefined,
  })
  const [isEditDialogOpen, setIsEditDialogOpen] = useState<boolean>(false)
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState<boolean>(false)
  const [deleteIndex, setDeleteIndex] = useState<number>(0)
  const [errors, setErrors] = useState<Record<string, string[]> | null>()

  async function handleDelete(supplierItemId: SupplierItem["id"]) {
    try {
      const response = await destroySupplierItem(
        params.id ?? "",
        supplierItemId
      )

      toast.success(response.message ?? "Success.")
    } catch (error) {
      const axiosError = error as AxiosError

      if (axiosError.response) {
        if (axiosError.response.status >= 400) {
          // eslint-disable-next-line @typescript-eslint/ban-ts-comment
          // @ts-expect-error
          toast.error(axiosError.response?.data.messsage)
        }
      }
    }
  }

  const handleEditClick = (id: string, currentPrice: number) => {
    setData({ supplier_item_id: id, price: currentPrice })
    setIsEditDialogOpen(true)
    setErrors(null)
  }

  function handlePriceInput(e: React.ChangeEvent<HTMLInputElement>) {
    const { name, value } = e.target

    setData((prev) => ({ ...prev, [name]: value }))
  }

  async function handleSave() {
    try {
      const response = await updateSupplierItemPrice(params.id ?? "", data)

      toast.success(response.message ?? "Success.")
      setItems(response.data)
      setErrors(null)
      setIsEditDialogOpen(false)
    } catch (error) {
      const axiosError = error as AxiosError

      if (axiosError.response) {
        if (axiosError.response.status === 404) {
          toast.error(
            // eslint-disable-next-line @typescript-eslint/ban-ts-comment
            // @ts-expect-error
            axiosError.response?.data.messsage ?? "Something went wrong."
          )
        }

        if (axiosError.response.status === 422) {
          // eslint-disable-next-line @typescript-eslint/ban-ts-comment
          // @ts-expect-error
          setErrors(axiosError.response?.data.errors)
        }
      }
    }
  }

  const currentItem = items.find(
    (item) => item.supplier_item.id === data.supplier_item_id
  )
  const currentItemDelete = items.find((_, index) => index === deleteIndex)

  if (items.length <= 0)
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-gray-200 bg-gray-50/50 px-6 py-16 text-center dark:border-gray-700 dark:bg-gray-800/30">
        <div className="mb-5 rounded-full bg-blue-50 p-4 dark:bg-blue-900/20">
          <Inbox
            className="h-12 w-12 text-blue-500 dark:text-blue-400"
            strokeWidth={1.5}
          />
        </div>
        <h3 className="mb-2 text-lg font-semibold text-gray-900 dark:text-white">
          No items found
        </h3>

        <p className="mb-6 text-sm text-gray-500 dark:text-gray-400">
          Get started by adding your first item
        </p>

        <Link to="create">
          <Button className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white transition-all hover:bg-blue-700 focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 focus:outline-none dark:focus:ring-offset-gray-900">
            <Plus className="h-4 w-4" />
            Add New Item
          </Button>
        </Link>
      </div>
    )

  return (
    <>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {items &&
          items.map((itemData, index) => {
            const { item, supplier_item, description, id } = itemData

            return (
              <Card
                key={id}
                className="group flex flex-col overflow-hidden border bg-card text-card-foreground transition-all duration-200 hover:-translate-y-1 hover:border-primary/50 hover:shadow-lg"
              >
                <CardHeader className="space-y-2 p-4 pb-0">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-col">
                      <span className="text-base leading-tight font-semibold">
                        {item.name}
                      </span>
                    </div>
                    <div className="text-right">
                      <span className="text-lg font-bold text-primary">
                        ₱{supplier_item.price}
                      </span>
                      <span className="ml-1 text-xs text-muted-foreground">
                        / {item.unit}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Badge
                      variant={
                        item.type === "consumable" ? "default" : "secondary"
                      }
                      className="capitalize"
                    >
                      {item.type}
                    </Badge>
                    <Badge variant="outline" className="text-xs">
                      Unit: {item.unit}
                    </Badge>
                  </div>
                </CardHeader>

                <CardContent className="flex-1 p-4 pt-3">
                  <p className="line-clamp-2 text-sm text-muted-foreground">
                    {description || "No description"}
                  </p>
                </CardContent>

                <CardFooter className="flex justify-end gap-2 p-3">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="cursor-pointer text-muted-foreground hover:text-orange-500"
                    onClick={() =>
                      handleEditClick(
                        supplier_item.id,
                        parseFloat(supplier_item.price)
                      )
                    }
                  >
                    <Edit className="mr-1 h-3.5 w-3.5" />
                    Edit Price
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="cursor-pointer text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                    onClick={() => {
                      setIsDeleteDialogOpen(true)
                      setDeleteIndex(index)
                      // setItems((item) => item.filter((_, i) => i !== index))
                    }}
                  >
                    <Trash2 className="mr-1 h-3.5 w-3.5" />
                    Delete
                  </Button>
                </CardFooter>
              </Card>
            )
          })}
      </div>

      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="sm:max-w-106.25">
          <DialogHeader>
            <DialogTitle>Edit Price</DialogTitle>
            <DialogDescription>
              Update the price for this supplier item.
            </DialogDescription>
          </DialogHeader>

          {currentItem && (
            <div className="my-2 rounded-md border bg-muted/50 p-4">
              <div className="flex items-center justify-between">
                <span className="font-medium">{currentItem.item.name}</span>
                <span className="text-sm text-muted-foreground">
                  ₱{currentItem.supplier_item.price}
                </span>
              </div>
              <p className="mt-1 text-sm text-muted-foreground">
                {currentItem.description || "No description"}
              </p>
            </div>
          )}

          <Separator className="my-2" />

          <div className="grid gap-4 py-2">
            <div className="flex flex-col justify-start gap-2">
              <Label htmlFor="edit-price" className="text-right">
                New Price
              </Label>
              {errors?.price && (
                <p className="text-sm text-red-400">{errors.price}</p>
              )}
              <Input
                id="edit-price"
                name="price"
                type="number"
                step="0.01"
                min="0"
                value={data.price}
                onChange={handlePriceInput}
                className="col-span-3"
              />
            </div>
          </div>

          <DialogFooter className="flex gap-2 sm:gap-0">
            <Button
              variant="outline"
              onClick={() => setIsEditDialogOpen(false)}
            >
              Cancel
            </Button>
            <Button
              onClick={handleSave}
              disabled={currentItem?.supplier_item.price == data.price}
            >
              Save changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <DialogContent className="sm:max-w-106.25">
          <DialogHeader>
            <DialogTitle>Confirm Delete</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete this item?
            </DialogDescription>
          </DialogHeader>
          {currentItemDelete && (
            <div className="my-2 rounded-md border bg-muted/50 p-4">
              <div className="flex items-center justify-between">
                <span className="font-medium">
                  {currentItemDelete.item.name}
                </span>
                <span className="text-sm text-muted-foreground">
                  ₱{currentItemDelete.supplier_item.price}
                </span>
              </div>
              <p className="mt-1 text-sm text-muted-foreground">
                {currentItemDelete.description || "No description"}
              </p>
            </div>
          )}
          <DialogFooter>
            <div className="flex gap-4">
              <Button
                variant="outline"
                className="cursor-pointer"
                onClick={() => setIsEditDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button
                className="cursor-pointer"
                onClick={() => {
                  setItems((item) =>
                    item.filter((_, index) => index !== deleteIndex)
                  )
                  handleDelete(currentItemDelete?.supplier_item.id ?? "")
                  setIsDeleteDialogOpen(false)
                }}
              >
                Confirm
              </Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
