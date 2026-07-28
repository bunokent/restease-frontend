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
import { Edit, Trash2 } from "lucide-react"
import type { SupplierItems } from "@/pages/roles/pc/supplier/items/Index.tsx"
import type { SupplierItem } from "@/types/purchasing.type.ts"
import type { AxiosError } from "axios"
import { destroySupplierItem } from "@/services/purchasing.service.ts"
import { useParams } from "react-router-dom"
import { toast } from "sonner"
import { useState } from "react"

export function SupplierItemCardList({
  apiItems,
}: {
  apiItems: SupplierItems[]
}) {
  const params = useParams()
  const [items, setItems] = useState<SupplierItems[]>(apiItems)

  // Dialog state
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editingPrice, setEditingPrice] = useState<number>(0)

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
    setEditingId(id)
    setEditingPrice(currentPrice)
    setIsEditDialogOpen(true)
  }

  const handleSave = () => {
    setIsEditDialogOpen(false)
  }

  const currentItem = items.find((item) => item.id === editingId)

  if (items.length === 0) {
    return (
      <div className="flex h-48 items-center justify-center rounded-lg border border-dashed border-muted-foreground/20 bg-muted/10">
        <p className="text-sm text-muted-foreground">
          No supplier items found.
        </p>
      </div>
    )
  }

  return (
    <>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {items.map((itemData, index) => {
          const { item, pivot, description, id } = itemData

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
                      ₱{pivot.price}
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
                  onClick={() => handleEditClick(id, pivot.price)}
                >
                  <Edit className="mr-1 h-3.5 w-3.5" />
                  Edit Price
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="cursor-pointer text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                  onClick={() => {
                    handleDelete(pivot.id)
                    setItems((item) => item.filter((_, i) => i !== index))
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
        <DialogContent className="sm:max-w-[425px]">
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
                  ₱{currentItem.pivot.price}
                </span>
              </div>
              <p className="mt-1 text-sm text-muted-foreground">
                {currentItem.description || "No description"}
              </p>
            </div>
          )}

          <Separator className="my-2" />

          <div className="grid gap-4 py-2">
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="edit-price" className="text-right">
                New Price
              </Label>
              <Input
                id="edit-price"
                type="number"
                step="0.01"
                min="0"
                value={editingPrice}
                onChange={(e) =>
                  setEditingPrice(parseFloat(e.target.value) || 0)
                }
                className="col-span-3"
              />
            </div>
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              variant="outline"
              onClick={() => setIsEditDialogOpen(false)}
            >
              Cancel
            </Button>
            <Button onClick={handleSave}>Save changes</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
