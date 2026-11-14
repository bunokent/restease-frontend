import { useMemo, useState } from "react"
import { Check, Package, Search } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { cn } from "@/lib/utils"
import type { PurchaseOrder } from "@/types/purchasing.type"

type SelectPODialogProps = {
  data: PurchaseOrder[]
  setOpen: React.Dispatch<React.SetStateAction<boolean>>
  setOpenCreate: React.Dispatch<React.SetStateAction<boolean>>
  setSelectedId: React.Dispatch<
    React.SetStateAction<PurchaseOrder["id"] | null>
  >
  selectedId: PurchaseOrder["id"] | null
  open: boolean
}

const formatCurrency = (value?: string | number) =>
  new Intl.NumberFormat("en-PH", {
    style: "currency",
    currency: "PHP",
    minimumFractionDigits: 2,
  }).format(Number(value ?? 0))

const formatDate = (value?: string | null) => {
  if (!value) return "—"
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return "—"
  return date.toLocaleDateString("en-PH", {
    month: "short",
    day: "numeric",
    year: "numeric",
  })
}

const SelectPODialog = ({
  data,
  setOpen,
  open,
  setSelectedId,
  selectedId,
  setOpenCreate,
}: SelectPODialogProps) => {
  const [query, setQuery] = useState("")

  const filteredData = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return data
    return data.filter((po) => po.po_number?.toLowerCase().includes(q))
  }, [data, query])

  const handleOpenChange = (value: boolean) => {
    setOpen(value)
    if (!value) {
      setSelectedId(null)
      setQuery("")
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="gap-0 overflow-hidden p-0 sm:max-w-3xl">
        <DialogHeader className="border-b px-6 py-5">
          <DialogTitle className="text-lg">Select Purchase Order</DialogTitle>
          <DialogDescription>
            Choose an approved purchase order to create a delivery for.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 px-6 py-5">
          <div className="relative">
            <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by PO number..."
              className="h-10 pl-9"
            />
          </div>

          <div className="max-h-[360px] overflow-auto rounded-lg border">
            <Table>
              <TableHeader className="sticky top-0 z-10 bg-muted/50 backdrop-blur">
                <TableRow className="hover:bg-transparent">
                  <TableHead className="w-12" />
                  <TableHead>PO Number</TableHead>
                  <TableHead className="text-center">Items</TableHead>
                  <TableHead>Needed At</TableHead>
                  <TableHead className="text-right">Total</TableHead>
                </TableRow>
              </TableHeader>

              <TableBody>
                {filteredData.length === 0 ? (
                  <TableRow className="hover:bg-transparent">
                    <TableCell colSpan={5} className="h-32">
                      <div className="flex flex-col items-center justify-center gap-2 text-sm text-muted-foreground">
                        <Package className="size-8 opacity-40" />
                        <span>No approved purchase orders found.</span>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredData.map((po) => {
                    const isSelected = selectedId === po.id
                    const itemCount =
                      po.purchase_items_count ?? po.purchase_items?.length ?? 0

                    return (
                      <TableRow
                        key={po.id}
                        role="button"
                        tabIndex={0}
                        aria-selected={isSelected}
                        data-state={isSelected ? "selected" : undefined}
                        onClick={() => setSelectedId(po.id)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault()
                            setSelectedId(po.id)
                          }
                        }}
                        className={cn(
                          "cursor-pointer transition-colors",
                          isSelected && "bg-primary/5 hover:bg-primary/5"
                        )}
                      >
                        <TableCell>
                          <span
                            className={cn(
                              "flex size-5 items-center justify-center rounded-full border transition-all",
                              isSelected
                                ? "border-primary bg-primary text-primary-foreground"
                                : "border-muted-foreground/30"
                            )}
                          >
                            {isSelected && <Check className="size-3.5" />}
                          </span>
                        </TableCell>

                        <TableCell className="font-medium">
                          {po.po_number}
                        </TableCell>

                        <TableCell className="text-center text-muted-foreground">
                          {itemCount}
                        </TableCell>

                        <TableCell className="text-muted-foreground">
                          {formatDate(po.needed_at)}
                        </TableCell>

                        <TableCell className="text-right font-semibold tabular-nums">
                          {formatCurrency(po.total)}
                        </TableCell>
                      </TableRow>
                    )
                  })
                )}
              </TableBody>
            </Table>
          </div>
        </div>

        <DialogFooter className="border-t bg-muted/30 px-6 pb-8">
          <Button
            variant="outline"
            className="cursor-pointer"
            onClick={() => handleOpenChange(false)}
          >
            Cancel
          </Button>

          <Button
            className="cursor-pointer"
            disabled={!selectedId}
            onClick={() => {
              setSelectedId(selectedId)
              setOpenCreate(true)
              setOpen(false)
            }}
          >
            Proceed
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export default SelectPODialog
