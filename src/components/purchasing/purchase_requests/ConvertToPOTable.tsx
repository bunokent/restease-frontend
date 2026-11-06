import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { AlertCircle, RefreshCw, Trash2 } from "lucide-react"
import { cn } from "@/lib/utils"
import { isDiscreteUnit, quantityError } from "@/lib/quantity"
import type { ItemDetail, ItemOption, Supplier } from "@/types/purchasing.type"

interface ConvertToPOTableProps {
  itemsWithOptions: (ItemOption & {
    index: number
    originalQuantity: number
    totalQuantity: number
    originalDescriptions: string[]
    hasOriginalSupplier: boolean
    selectedItem: string
    selectedDetail: string
    selectedSupplier: string
  })[]
  suppliers: Supplier[]
  included: Record<number, boolean>
  quantities: Record<number, number>
  rejectedItems: Record<number, { supplierId: string; reason: string }>
  getCurrentSupplier: (index: number) => Supplier | undefined
  getCurrentDetail: (index: number) => ItemDetail | undefined
  getPrice: (index: number) => number
  getQuantity: (index: number) => number
  isItemTakenByOtherRow: (itemId: string, currentIdx: number) => boolean
  onToggle: (index: number) => void
  onQuantityChange: (index: number, value: string) => void
  onItemChange: (index: number, itemId: string) => void
  onDetailChange: (index: number, detailId: string | null) => void
  onSupplierChange: (index: number, supplierId: string) => void
  onAddSupplier: (index: number) => void
  onReject: (index: number) => void
  onUndoReject: (index: number) => void
}

function formatNumber(value: number | string | null | undefined): string {
  if (value === null || value === undefined || value === "") return "—"
  const number = Number(value)
  return Number.isNaN(number) ? "—" : number.toString()
}

export default function ConvertToPOTable({
  itemsWithOptions,
  suppliers,
  included,
  quantities,
  rejectedItems,
  getCurrentSupplier,
  getCurrentDetail,
  getPrice,
  getQuantity,
  isItemTakenByOtherRow,
  onToggle,
  onQuantityChange,
  onItemChange,
  onDetailChange,
  onSupplierChange,
  onReject,
  onUndoReject,
}: ConvertToPOTableProps) {
  return (
    <div className="w-full overflow-x-auto rounded-md border">
      <Table>
        <TableHeader className="bg-muted/50">
          <TableRow>
            <TableHead className="w-12.5">Include</TableHead>
            <TableHead>Requested Item</TableHead>
            <TableHead className="min-w-80">Requested Description</TableHead>
            <TableHead className="text-center">Stock</TableHead>
            <TableHead className="text-center">Requested Qty</TableHead>
            <TableHead className="text-center">Remaining</TableHead>
            <TableHead className="text-center">Quantity</TableHead>
            <TableHead>Purchase Item</TableHead>
            <TableHead>Purchase Description</TableHead>
            <TableHead>Supplier</TableHead>
            <TableHead className="text-right">Price</TableHead>
            <TableHead className="text-right">Subtotal</TableHead>
            <TableHead className="text-right">Action</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {itemsWithOptions.map((item) => {
            // IMPORTANT: use the ORIGINAL index everywhere, not the array
            // position. The parent sorts `itemsWithOptions` for display, but
            // all state (`included`, `quantities`, `selectedItemId`, etc.) is
            // keyed by the original `item.index`. Using the array position
            // here would make rows read each other's state after sorting.
            const idx = item.index

            const isIncluded = included[idx] ?? false
            const isRejected = !!rejectedItems[idx]
            const supplier = getCurrentSupplier(idx)
            const detail = getCurrentDetail(idx)
            const price = getPrice(idx)
            const quantity = getQuantity(idx)
            const subtotal = price * quantity
            const noOriginalSupplier = !item.hasOriginalSupplier
            const disabled = !isIncluded || isRejected
            const options = item.itemOptions.filter(
              (option) => !isItemTakenByOtherRow(option.id, idx)
            )
            const currentItem = item.itemOptions.find(
              (option) => option.id === item.selectedItem
            )
            // Whole-number units cannot take a fractional quantity.
            const unit = currentItem?.unit ?? item.unit
            const qtyError = quantityError(unit, quantity)
            const details = currentItem?.details || []
            const supplierOptions =
              details.find((option) => option.id === item.selectedDetail)
                ?.suppliers || []
            const originalDescription = Array.from(
              new Set(
                item.originalDescriptions
                  .map((description) => description.trim())
                  .filter(Boolean)
              )
            ).join(" / ")

            return (
              <TableRow
                key={item.index}
                className={cn(
                  "transition-colors duration-150",
                  !isIncluded &&
                    !isRejected &&
                    !noOriginalSupplier &&
                    "opacity-50",
                  isRejected && [
                    "border-l-4 border-l-red-500 bg-red-50/60 dark:bg-red-950/20",
                    "text-muted-foreground",
                  ],
                  noOriginalSupplier &&
                    !isIncluded &&
                    !isRejected &&
                    "bg-yellow-50/40 dark:bg-yellow-950/5"
                )}
              >
                <TableCell>
                  <Checkbox
                    checked={isIncluded}
                    onCheckedChange={() => onToggle(idx)}
                    disabled={isRejected}
                  />
                </TableCell>
                <TableCell className="font-medium">
                  <div>{item.itemName}</div>
                  <div className="text-xs text-muted-foreground">
                    {item.unit}
                  </div>
                  {noOriginalSupplier && (
                    <div className="mt-1 flex flex-wrap items-center gap-2">
                      <Badge
                        variant="outline"
                        className="border-red-400 bg-red-50 text-red-600 dark:bg-red-950/20"
                      >
                        <AlertCircle className="mr-1 h-3 w-3" />
                        No supplier for this item
                      </Badge>
                    </div>
                  )}
                  {isRejected && (
                    <div className="mt-2 text-xs text-red-600 dark:text-red-400">
                      <span className="font-semibold">Rejected:</span>{" "}
                      {rejectedItems[idx]?.reason}
                    </div>
                  )}
                </TableCell>
                <TableCell className="wrap-break-word whitespace-normal">
                  {originalDescription || "—"}
                </TableCell>
                <TableCell className="text-center">
                  <span className="text-sm text-muted-foreground">
                    {formatNumber(detail?.stock)}
                  </span>
                </TableCell>
                <TableCell className="text-center">
                  <span className="text-sm text-muted-foreground">
                    {formatNumber(item.originalQuantity)}
                  </span>
                </TableCell>
                <TableCell className="text-center">
                  <span className="text-sm font-medium">
                    {formatNumber(item.totalQuantity)}
                  </span>
                </TableCell>
                <TableCell className="text-center align-middle">
                  <div className="flex flex-col items-center">
                    <Input
                      type="number"
                      min={1}
                      step={isDiscreteUnit(unit) ? "1" : "0.01"}
                      inputMode={isDiscreteUnit(unit) ? "numeric" : "decimal"}
                      value={quantities[idx] ?? item.totalQuantity}
                      onChange={(event) =>
                        onQuantityChange(idx, event.target.value)
                      }
                      disabled={isRejected}
                      title={qtyError ?? undefined}
                      aria-invalid={qtyError ? true : undefined}
                      className={cn(
                        "h-8 w-20 text-center",
                        qtyError && "border-red-500 focus-visible:ring-red-500"
                      )}
                    />
                    {/* Height is always reserved so an error never shifts the
                        row. */}
                    <span
                      className={cn(
                        "w-20 text-[10px] leading-[0.875rem]",
                        qtyError ? "text-red-500" : "invisible"
                      )}
                    >
                      Whole number
                    </span>
                  </div>
                </TableCell>
                <TableCell>
                  <Select
                    value={item.selectedItem}
                    onValueChange={(value) => onItemChange(idx, value)}
                    disabled={disabled}
                  >
                    <SelectTrigger className="w-40">
                      <span className="truncate">
                        {currentItem?.name || "Select item"}
                      </span>
                    </SelectTrigger>
                    <SelectContent>
                      {options.map((option) => (
                        <SelectItem key={option.id} value={option.id}>
                          {option.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </TableCell>
                <TableCell className="max-w-xs wrap-break-word whitespace-normal">
                  {details.length > 0 ? (
                    <Select
                      value={item.selectedDetail}
                      onValueChange={(value) => onDetailChange(idx, value)}
                      disabled={disabled || !item.selectedItem}
                    >
                      <SelectTrigger className="w-40">
                        <span className="truncate">
                          {details.find(
                            (option) => option.id === item.selectedDetail
                          )?.description || "Select"}
                        </span>
                      </SelectTrigger>
                      <SelectContent>
                        {details.map((option) => (
                          <SelectItem key={option.id} value={String(option.id)}>
                            <span className="truncate">
                              {option.description}
                            </span>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  ) : (
                    <span className="text-muted-foreground">No options</span>
                  )}
                </TableCell>
                <TableCell>
                  {supplierOptions.length > 0 ? (
                    <Select
                      value={item.selectedSupplier}
                      onValueChange={(value) => onSupplierChange(idx, value)}
                      disabled={disabled || !item.selectedDetail}
                    >
                      <SelectTrigger className="w-40">
                        <span className="truncate">
                          {item.selectedSupplier
                            ? suppliers.find(
                                (entry) => entry.id === item.selectedSupplier
                              )?.name
                            : "Select supplier"}
                        </span>
                      </SelectTrigger>
                      <SelectContent>
                        {supplierOptions.map((option) => (
                          <SelectItem
                            key={option.supplierId}
                            value={option.supplierId}
                          >
                            {
                              suppliers.find(
                                (entry) => entry.id === option.supplierId
                              )?.name
                            }{" "}
                            (₱{option.price.toFixed(2)})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  ) : (
                    <span className="text-muted-foreground">No suppliers</span>
                  )}
                </TableCell>
                <TableCell className="text-right">
                  {!isRejected && supplier && detail
                    ? `₱${price.toFixed(2)}`
                    : "—"}
                </TableCell>
                <TableCell className="text-right">
                  {!isRejected && supplier && detail
                    ? `₱${subtotal.toFixed(2)}`
                    : "—"}
                </TableCell>
                <TableCell className="text-right">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() =>
                      isRejected ? onUndoReject(idx) : onReject(idx)
                    }
                    className={cn(
                      "h-8 w-8 p-0 text-muted-foreground",
                      isRejected ? "hover:text-green-600" : "hover:text-red-500"
                    )}
                  >
                    {isRejected ? (
                      <RefreshCw className="h-4 w-4" />
                    ) : (
                      <Trash2 className="h-4 w-4" />
                    )}
                  </Button>
                </TableCell>
              </TableRow>
            )
          })}
        </TableBody>
      </Table>
    </div>
  )
}
