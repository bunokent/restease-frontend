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
import { Link2, Truck } from "lucide-react"
import type {
  PaymentMethod,
  PaymentTerms,
  Supplier,
} from "@/types/purchasing.type"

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
  paymentMethod: PaymentMethod
  paymentTerms: PaymentTerms
  neededAt: string
  shippingCharge: number
  status: "draft" | "pending"
  onStatusChange: (value: "draft" | "pending") => void
  onNeededAtChange: (value: string) => void
  onTaxChange: (value: string) => void
  onPaymentMethodChange: (value: PaymentMethod) => void
  onPaymentTermsChange: (value: PaymentTerms) => void
  onShippingChargeChange: (value: string) => void
  onAttach: () => void
}

export default function ConvertToPOUnattachedCard({
  supplierId,
  group,
  taxPercentage,
  paymentMethod,
  paymentTerms,
  neededAt,
  shippingCharge,
  status,
  onStatusChange,
  onNeededAtChange,
  onTaxChange,
  onPaymentMethodChange,
  onPaymentTermsChange,
  onShippingChargeChange,
  onAttach,
}: ConvertToPOUnattachedCardProps) {
  const taxAmount = group.subtotal * (taxPercentage / 100)
  const total = group.subtotal + taxAmount + shippingCharge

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
                  <TableCell className="max-w-xs wrap-break-word whitespace-normal">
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

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          <div className="space-y-1">
            <Label
              htmlFor={`needed-${supplierId}`}
              className="text-xs text-muted-foreground"
            >
              Needed At <span className="text-destructive">*</span>
            </Label>
            <Input
              id={`needed-${supplierId}`}
              type="date"
              value={neededAt}
              onChange={(event) => onNeededAtChange(event.target.value)}
              className="h-8"
            />
          </div>

          <div className="space-y-1">
            <Label
              htmlFor={`tax-${supplierId}`}
              className="text-xs text-muted-foreground"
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
              className="h-8"
            />
          </div>

          <div className="space-y-1">
            <Label
              htmlFor={`shipping-${supplierId}`}
              className="text-xs text-muted-foreground"
            >
              Shipping Charge
            </Label>
            <Input
              id={`shipping-${supplierId}`}
              type="number"
              min={0}
              step="0.01"
              value={shippingCharge}
              onChange={(event) => onShippingChargeChange(event.target.value)}
              className="h-8"
            />
          </div>

          <div className="space-y-1">
            <Label
              htmlFor={`payment-method-${supplierId}`}
              className="text-xs text-muted-foreground"
            >
              Payment Method
            </Label>
            <Select
              value={paymentMethod}
              onValueChange={(value) =>
                onPaymentMethodChange(value as PaymentMethod)
              }
            >
              <SelectTrigger className="h-8 w-full">
                <span className="capitalize">{paymentMethod}</span>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="cash">Cash</SelectItem>
                {paymentTerms === "net_15" && (
                  <SelectItem value="cheque">Cheque</SelectItem>
                )}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1">
            <Label
              htmlFor={`payment-terms-${supplierId}`}
              className="text-xs text-muted-foreground"
            >
              Payment Terms
            </Label>
            <Select
              value={paymentTerms}
              onValueChange={(value) =>
                onPaymentTermsChange(value as PaymentTerms)
              }
            >
              <SelectTrigger className="h-8 w-full">
                <span>{paymentTerms === "on_purchase" ? "Pay on Purchase" : "Net 15"}</span>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="on_purchase">Pay on Purchase</SelectItem>
                <SelectItem value="net_15">Net 15</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="flex flex-col items-end space-y-1">
          <div className="flex w-full max-w-xs justify-between gap-6 text-sm">
            <span className="text-muted-foreground">Subtotal:</span>
            <span className="font-medium">₱{group.subtotal.toFixed(2)}</span>
          </div>
          <div className="flex w-full max-w-xs justify-between gap-6 text-sm">
            <span className="text-muted-foreground">
              Tax ({taxPercentage}%):
            </span>
            <span className="font-medium">₱{taxAmount.toFixed(2)}</span>
          </div>
          <div className="flex w-full max-w-xs justify-between gap-6 text-sm">
            <span className="text-muted-foreground">Shipping Charge:</span>
            <span className="font-medium">₱{shippingCharge.toFixed(2)}</span>
          </div>
          <Separator className="my-1 max-w-xs" />
          <div className="flex w-full max-w-xs justify-between gap-6 text-base font-bold">
            <span>Total:</span>
            <span>₱{total.toFixed(2)}</span>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
