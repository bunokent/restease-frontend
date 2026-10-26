import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Link2, Lock, Truck, Unlink } from "lucide-react"
import type {
  PaymentMethod,
  PaymentTerms,
  PurchaseOrder,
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
interface ConvertToPOAttachedCardProps {
  supplierId: string
  group: SupplierGroup
  attachedPo: PurchaseOrder
  neededAt: string
  paymentMethod: PaymentMethod
  paymentTerms: PaymentTerms
  shippingCharge: number
  taxPercentage: number
  onDetach: () => void
}

export default function ConvertToPOAttachedCard({
  supplierId,
  group,
  attachedPo,
  neededAt,
  paymentMethod,
  paymentTerms,
  shippingCharge,
  taxPercentage,
  onDetach,
}: ConvertToPOAttachedCardProps) {
  const existingSubtotal = Number(
    (attachedPo as unknown as { sub_total?: number | string }).sub_total ?? 0
  )
  const existingTaxRate = Number(
    (attachedPo as unknown as { tax_percentage?: number | string })
      .tax_percentage ?? taxPercentage
  )
  const existingShipping = Number(shippingCharge ?? 0)
  const combinedSubtotal = existingSubtotal + group.subtotal
  const combinedTaxAmount = combinedSubtotal * (existingTaxRate / 100)
  const combinedTotal = combinedSubtotal + combinedTaxAmount + existingShipping

  return (
    <Card className="border-primary/10">
      <CardHeader className="pb-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <CardTitle className="flex items-center gap-2 text-lg">
            <Truck className="h-4 w-4 text-primary" />
            {group.supplier.name}
          </CardTitle>
          <div className="flex items-center gap-1.5">
            <Badge
              variant="outline"
              className="gap-1 border-blue-400 text-blue-600 dark:text-blue-400"
            >
              <Link2 className="h-3 w-3" />
              Attached: {attachedPo.po_number}
            </Badge>
            <Button
              variant="ghost"
              size="sm"
              onClick={onDetach}
              className="h-8 w-8 p-0 text-muted-foreground hover:text-red-500"
              title="Detach"
            >
              <Unlink className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-start gap-2 rounded-md border border-blue-200 bg-blue-50/60 px-3 py-2 text-xs text-blue-800 dark:border-blue-900 dark:bg-blue-950/20 dark:text-blue-300">
          <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>
            Attaching to <strong>{attachedPo.po_number}</strong>. Existing PO
            settings (tax, payment, needed date, shipping) are locked. Only the
            new line items below will be added.
          </span>
        </div>
        <div className="grid grid-cols-2 gap-3 rounded-md border bg-muted/30 p-3 text-sm sm:grid-cols-4">
          <div className="flex flex-col">
            <span className="text-xs text-muted-foreground">Needed At</span>
            <span className="font-medium">{neededAt || "—"}</span>
          </div>
          <div className="flex flex-col">
            <span className="text-xs text-muted-foreground">
              Payment Method
            </span>
            <span className="font-medium capitalize">{paymentMethod}</span>
          </div>
          <div className="flex flex-col">
            <span className="text-xs text-muted-foreground">
              Payment Terms
            </span>
            <span className="font-medium">
              {paymentTerms === "on_purchase" ? "Pay on Purchase" : "Credit"}
            </span>
          </div>
          <div className="flex flex-col">
            <span className="text-xs text-muted-foreground">Tax Rate</span>
            <span className="font-medium">{existingTaxRate}%</span>
          </div>
        </div>
        <div className="overflow-x-auto">
          <p className="mb-2 text-xs font-medium text-muted-foreground">
            New items to add:
          </p>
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
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1 rounded-md border bg-muted/20 p-3">
            <p className="mb-2 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
              Existing PO
            </p>
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Subtotal:</span>
              <span className="font-medium">
                ₱{existingSubtotal.toFixed(2)}
              </span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">
                Tax ({existingTaxRate}%):
              </span>
              <span className="font-medium">
                ₱{(existingSubtotal * (existingTaxRate / 100)).toFixed(2)}
              </span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Shipping Charge:</span>
              <span className="font-medium">₱{existingShipping.toFixed(2)}</span>
            </div>
            <Separator className="my-1" />
            <div className="flex justify-between text-sm font-semibold">
              <span>Current Total:</span>
              <span>
                ₱
                {(
                  existingSubtotal +
                  existingSubtotal * (existingTaxRate / 100) +
                  existingShipping
                ).toFixed(2)}
              </span>
            </div>
          </div>
          <div className="space-y-1 rounded-md border border-blue-200 bg-blue-50/40 p-3 dark:border-blue-900 dark:bg-blue-950/20">
            <p className="mb-2 text-xs font-semibold tracking-wide text-blue-700 uppercase dark:text-blue-300">
              After Update
            </p>
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Existing Subtotal:</span>
              <span className="font-medium">
                ₱{existingSubtotal.toFixed(2)}
              </span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">+ New Items:</span>
              <span className="font-medium">₱{group.subtotal.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Combined Subtotal:</span>
              <span className="font-medium">
                ₱{combinedSubtotal.toFixed(2)}
              </span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">
                Tax ({existingTaxRate}%):
              </span>
              <span className="font-medium">
                ₱{combinedTaxAmount.toFixed(2)}
              </span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Shipping Charge:</span>
              <span className="font-medium">₱{existingShipping.toFixed(2)}</span>
            </div>
            <Separator className="my-1" />
            <div className="flex justify-between text-base font-bold">
              <span>Combined Total:</span>
              <span>₱{combinedTotal.toFixed(2)}</span>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
