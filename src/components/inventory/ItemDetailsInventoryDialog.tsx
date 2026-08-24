"use client"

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
import { Separator } from "@/components/ui/separator"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  Package,
  AlertCircle,
  Loader2,
  History,
  ChevronDown,
  ChevronRight,
  Plus,
  Minus,
} from "lucide-react"
import type { ItemDetail } from "@/types/purchasing.type.ts"
import type {
  ItemDetailPagination,
  UpdateItemInventoryRequest,
} from "@/types/inventory.type"
import type { AxiosError } from "axios"
import { toast } from "sonner"
import { updateItem } from "@/services/inventory.service"
import { format } from "date-fns"

interface UpdateItemDialogProps {
  open: boolean
  setOpen: React.Dispatch<React.SetStateAction<boolean>>
  currentItem: ItemDetail
  setItems: React.Dispatch<React.SetStateAction<ItemDetailPagination>>
  setCurrentItem: React.Dispatch<React.SetStateAction<ItemDetail | null>>
}

export function UpdateItemInventoryDialog({
  open,
  setOpen,
  currentItem,
  setItems,
  setCurrentItem,
}: UpdateItemDialogProps) {
  const [data, setData] = useState<UpdateItemInventoryRequest>({
    item_detail_id: currentItem.id,
    quantity_change: null,
    note: null,
  })
  const [errors, setErrors] = useState<Record<string, string[]> | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [showLogs, setShowLogs] = useState(false)

  function handleChange(
    e:
      | React.ChangeEvent<HTMLInputElement>
      | React.ChangeEvent<HTMLTextAreaElement>
  ) {
    const { name, value } = e.target

    if (name === "quantity_change") {
      if (value === "" || /^-?\d*\.?\d*$/.test(value)) {
        setData((prev) => ({
          ...prev,
          [name]: value === "" ? null : Number(value),
        }))
      }
      return
    }

    setData((prev) => ({ ...prev, [name]: value }))
  }

  const currentStock = Number(currentItem?.stock || 0)
  const newStock = data.quantity_change
    ? currentStock + Number(data.quantity_change)
    : currentStock

  // ✅ Get logs
  const logs = currentItem?.item_inventory_logs || []
  const sortedLogs = [...logs].sort(
    (a, b) =>
      new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  )

  const getTypeBadgeVariant = (type: string) => {
    switch (type?.toLowerCase()) {
      case "purchase":
        return "default"
      case "sale":
        return "destructive"
      case "adjustment":
        return "secondary"
      case "return":
        return "outline"
      default:
        return "outline"
    }
  }

  const getChangeColor = (change: number) => {
    if (change > 0) return "text-green-600"
    if (change < 0) return "text-red-600"
    return "text-muted-foreground"
  }

  const getChangeIcon = (change: number) => {
    if (change > 0) return <Plus className="h-3.5 w-3.5" />
    if (change < 0) return <Minus className="h-3.5 w-3.5" />
    return null
  }

  const formatDate = (date: string) => {
    try {
      return format(new Date(date), "MMM d, yyyy h:mm a")
    } catch {
      return date
    }
  }

  async function handleSubmit() {
    if (!data.quantity_change || data.quantity_change === 0) {
      toast.error("Please enter a valid quantity change")
      return
    }

    setIsSubmitting(true)
    setErrors(null)

    try {
      const response = await updateItem(data)

      setItems((prev) => ({
        ...prev,
        data: prev.data.map((itemDetail) =>
          itemDetail.id === response.data.id
            ? { ...itemDetail, stock: response.data.stock }
            : itemDetail
        ),
      }))

      toast.success(response.message || "Stock updated successfully!")
      setOpen(false)
      setData({ item_detail_id: null, note: null, quantity_change: null })
      setCurrentItem(null)
    } catch (error) {
      const axiosError = error as AxiosError

      if (axiosError.response && axiosError.response.status === 422) {
        setErrors(axiosError.response?.data?.errors)
        toast.error("Please fix the validation errors")
      } else if (axiosError.response && axiosError.response.status >= 400) {
        toast.error(
          axiosError.response?.data?.message || "Failed to update stock"
        )
        setErrors(null)
      } else {
        toast.error("An unexpected error occurred")
        setErrors(null)
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  const hasErrors = errors && Object.keys(errors).length > 0

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {/* ✅ Responsive width: small → large screens */}
      <DialogContent className="max-h-[95vh] w-[95vw] max-w-[95vw] overflow-y-auto sm:max-w-[600px] lg:max-w-[800px] xl:max-w-[900px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-xl font-semibold">
            <Package className="h-5 w-5 text-primary" />
            Adjust Inventory
          </DialogTitle>
          <DialogDescription>
            Update the stock quantity for this item variant
          </DialogDescription>
        </DialogHeader>

        {/* ✅ Two-column layout on larger screens */}
        <div className="grid gap-4 lg:grid-cols-5">
          {/* Left Column: Item Info + Form (3/5 on large screens) */}
          <div className="space-y-4 lg:col-span-3">
            {/* Item Info Card */}
            {currentItem && (
              <div className="space-y-3 rounded-lg border bg-gradient-to-br from-muted/40 to-muted/10 p-4">
                <div className="flex items-start justify-between">
                  <div className="space-y-0.5">
                    <p className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
                      Item
                    </p>
                    <p className="text-base font-semibold">
                      {currentItem.item?.name || "N/A"}
                    </p>
                  </div>
                  <Badge
                    variant={
                      currentItem.item?.type === "fixed"
                        ? "default"
                        : "secondary"
                    }
                    className="capitalize"
                  >
                    {currentItem.item?.type || "N/A"}
                  </Badge>
                </div>

                <Separator className="my-2" />

                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <p className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
                      Variant
                    </p>
                    <p className="text-sm text-foreground/90">
                      {currentItem.description || "N/A"}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
                      Current Stock
                    </p>
                    <p className="text-xl font-bold text-primary">
                      {currentStock.toFixed(2)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-4 pt-1 text-xs text-muted-foreground">
                  <span>Unit: {currentItem.item?.unit || "N/A"}</span>
                  <span className="text-muted-foreground/30">|</span>
                  <span>ID: {currentItem.id}</span>
                  <span className="text-muted-foreground/30">|</span>
                  <span>
                    {logs.length} transaction{logs.length !== 1 ? "s" : ""}
                  </span>
                </div>
              </div>
            )}

            {/* Error Banner */}
            {hasErrors && (
              <div className="flex items-start gap-2 rounded-md border border-destructive/50 bg-destructive/10 p-3 text-sm text-destructive">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <div className="space-y-1">
                  <p className="font-medium">
                    Please fix the following errors:
                  </p>
                  <ul className="list-inside list-disc space-y-0.5 text-xs">
                    {Object.entries(errors).map(([key, messages]) => (
                      <li key={key}>
                        <span className="capitalize">
                          {key.replace("_", " ")}
                        </span>
                        : {messages.join(", ")}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )}

            {/* Quantity Change */}
            <div className="space-y-2">
              <Label htmlFor="quantity" className="flex items-center gap-2">
                Quantity Change
                <span className="text-xs font-normal text-muted-foreground">
                  (positive = add, negative = subtract)
                </span>
              </Label>

              <Input
                name="quantity_change"
                id="quantity"
                type="text"
                inputMode="numeric"
                placeholder="e.g. 10 or -5"
                value={data.quantity_change ?? ""}
                onChange={handleChange}
                className={
                  errors?.quantity_change
                    ? "border-destructive focus-visible:ring-destructive"
                    : ""
                }
              />

              {data.quantity_change && data.quantity_change !== 0 && (
                <div className="flex flex-wrap items-center gap-2 rounded-md bg-muted/50 px-3 py-2 text-sm">
                  <span className="text-muted-foreground">
                    New stock will be:
                  </span>
                  <span className="font-bold text-primary">
                    {newStock.toFixed(2)}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    (
                    {data.quantity_change < 0 ? (
                      <span className="text-destructive">decrease</span>
                    ) : (
                      <span className="text-green-600">increase</span>
                    )}{" "}
                    by {Math.abs(data.quantity_change).toFixed(2)})
                  </span>
                </div>
              )}
            </div>

            {/* Note */}
            <div className="space-y-2">
              <Label htmlFor="note" className="flex items-center gap-2">
                Note
                <span className="text-xs font-normal text-muted-foreground">
                  (optional)
                </span>
              </Label>
              <Textarea
                name="note"
                id="note"
                placeholder="Add a reason for this adjustment..."
                value={data.note ?? ""}
                onChange={handleChange}
                className="resize-none"
                rows={3}
              />
            </div>
          </div>

          {/* Right Column: Inventory History (2/5 on large screens) */}
          <div className="space-y-3 lg:col-span-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <History className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm font-medium">History</span>
                <Badge variant="secondary" className="text-xs">
                  {logs.length}
                </Badge>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowLogs(!showLogs)}
                className="h-7 gap-1 px-2 text-xs"
              >
                {showLogs ? (
                  <>
                    <ChevronDown className="h-3.5 w-3.5" />
                    Hide
                  </>
                ) : (
                  <>
                    <ChevronRight className="h-3.5 w-3.5" />
                    View
                  </>
                )}
              </Button>
            </div>

            {showLogs && (
              <div className="max-h-[300px] overflow-y-auto rounded-md border">
                {logs.length === 0 ? (
                  <div className="flex flex-col items-center gap-2 py-6 text-center text-muted-foreground">
                    <History className="h-8 w-8 opacity-30" />
                    <p className="text-sm">No logs found</p>
                  </div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-muted/30">
                        <TableHead className="text-xs">Date</TableHead>
                        <TableHead className="text-xs">Change</TableHead>
                        <TableHead className="text-xs">Type</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {sortedLogs.slice(0, 10).map((log) => {
                        const change = Number(log.quantity_change)
                        return (
                          <TableRow key={log.id} className="hover:bg-muted/30">
                            <TableCell className="text-xs whitespace-nowrap">
                              {formatDate(log.created_at)}
                            </TableCell>
                            <TableCell>
                              <span
                                className={`flex items-center gap-0.5 text-xs font-medium ${getChangeColor(change)}`}
                              >
                                {getChangeIcon(change)}
                                {change > 0 ? "+" : ""}
                                {change.toFixed(2)}
                              </span>
                              {log.note && (
                                <p className="max-w-[80px] truncate text-[10px] text-muted-foreground">
                                  {log.note}
                                </p>
                              )}
                            </TableCell>
                            <TableCell>
                              <Badge
                                variant={getTypeBadgeVariant(log.type)}
                                className="px-1.5 py-0 text-[10px] capitalize"
                              >
                                {log.type || "N/A"}
                              </Badge>
                            </TableCell>
                          </TableRow>
                        )
                      })}
                    </TableBody>
                  </Table>
                )}
                {logs.length > 10 && (
                  <div className="border-t px-3 py-2 text-center text-xs text-muted-foreground">
                    Showing 10 of {logs.length} logs
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        <DialogFooter className="gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              setOpen(false)
              setCurrentItem(null)
              setData({
                item_detail_id: null,
                note: null,
                quantity_change: null,
              })
            }}
            disabled={isSubmitting}
          >
            Cancel
          </Button>
          <Button
            type="button"
            onClick={handleSubmit}
            className="min-w-[130px]"
            disabled={isSubmitting}
          >
            {isSubmitting ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Updating...
              </>
            ) : (
              "Update Stock"
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
