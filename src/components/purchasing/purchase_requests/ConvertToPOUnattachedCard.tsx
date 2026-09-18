import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Separator } from "@/components/ui/separator"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from "@/components/ui/select"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Button } from "@/components/ui/button"
import { Link2, PlusCircle, Truck } from "lucide-react"
import type { Supplier } from "@/types/purchasing.type"

interface PurchaseLine {
  key: string
  itemName: string
  description: string
  quantity: number
  unitPrice: number
  total: number
}

interface SupplierGroup {
  supplier: Supplier
  items: PurchaseLine[]
  subtotal: number
}

interface ConvertToPOUnattachedCardProps {
  supplierId: string
  group: SupplierGroup
  taxPercentage: number
  paymentMode: "cash" | "credit" | "cod"
  dueDate: string
  status: "draft" | "pending"
  onStatusChange: (value: "draft" | "pending") => void
  onDueDateChange: (value: string) => void
  onTaxChange: (value: string) => void
  onPaymentModeChange: (value: "cash" | "credit" | "cod") => void
  onAttach: () => void
}

export default function ConvertToPOUnattachedCard({
  supplierId,
  group,
  taxPercentage,
  paymentMode,
  dueDate,
  status,
  onStatusChange,
  onDueDateChange,
  onTaxChange,
  onPaymentModeChange,
  onAttach,
}: ConvertToPOUnattachedCardProps) {
  const taxAmount = group.subtotal * (taxPercentage / 100)
  const total = group.subtotal + taxAmount

  return (
    <Card className="border-primary/10">
      <CardHeader className="pb-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <CardTitle className="flex items-center gap-2 text-lg">
            <Truck className="h-4 w-4 text-primary" />
            {group.supplier.name}
          </CardTitle>
          <div className="flex flex-wrap items-center gap-2">
            <Select
              value={status}
              onValueChange={(value) =>
                onStatusChange(value as "draft" | "pending")
              }
            >
              <SelectTrigger className="h-8 w-28">
                <span className="capitalize">{status}</span>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="draft">Draft</SelectItem>
              </SelectContent>
            </Select>
            <Button
              variant="outline"
              size="sm"
              onClick={onAttach}
              className="h-8 gap-1"
            >
              <Link2 className="h-3.5 w-3.5" />
              Attach to PO
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Item</TableHead>
                <TableHead>Description</TableHead>
                <TableHead className="text-right">Qty</TableHead>
                <TableHead className="text-right">Unit Price</TableHead>
                <TableHead className="text-right">Subtotal</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {group.items.map((item) => (
                <TableRow key={item.key}>
                  <TableCell className="font-medium">{item.itemName}</TableCell>
                  <TableCell className="max-w-xs wrap-break-word">
                    {item.description || "—"}
                  </TableCell>
                  <TableCell className="text-right">{item.quantity}</TableCell>
                  <TableCell className="text-right">
                    ₱{item.unitPrice.toFixed(2)}
                  </TableCell>
                  <TableCell className="text-right font-medium">
                    ₱{item.total.toFixed(2)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
          <div className="flex items-center gap-2">
            <Label
              htmlFor={`due-date-${supplierId}`}
              className="text-sm whitespace-nowrap"
            >
              Due Date
            </Label>
            <Input
              id={`due-date-${supplierId}`}
              type="date"
              value={dueDate}
              onChange={(event) => onDueDateChange(event.target.value)}
              className="h-8 w-36"
            />
          </div>
          <div className="flex items-center gap-2">
            <Label
              htmlFor={`tax-${supplierId}`}
              className="text-sm whitespace-nowrap"
            >
              Tax %
            </Label>
            <Input
              id={`tax-${supplierId}`}
              type="number"
              min={0}
              max={100}
              value={taxPercentage}
              onChange={(event) => onTaxChange(event.target.value)}
              className="h-8 w-20"
            />
          </div>
          <div className="flex items-center gap-2">
            <Label
              htmlFor={`payment-${supplierId}`}
              className="text-sm whitespace-nowrap"
            >
              Payment
            </Label>
            <Select
              value={paymentMode}
              onValueChange={(value) =>
                onPaymentModeChange(value as "cash" | "credit" | "cod")
              }
            >
              <SelectTrigger className="h-8 w-32">
                <span className="capitalize">
                  {paymentMode.replace("_", " ")}
                </span>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="cash">Cash</SelectItem>
                <SelectItem value="credit">Credit</SelectItem>
                <SelectItem value="cod">COD</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="flex flex-col items-end space-y-1">
            <div className="flex w-full justify-between gap-6 text-sm">
              <span className="text-muted-foreground">Subtotal:</span>
              <span className="font-medium">₱{group.subtotal.toFixed(2)}</span>
            </div>
            <div className="flex w-full justify-between gap-6 text-sm">
              <span className="text-muted-foreground">
                Tax ({taxPercentage}%):
              </span>
              <span className="font-medium">₱{taxAmount.toFixed(2)}</span>
            </div>
            <Separator className="my-1" />
            <div className="flex w-full justify-between gap-6 text-base font-bold">
              <span>Total:</span>
              <span>₱{total.toFixed(2)}</span>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
