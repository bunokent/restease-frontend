import { useMemo, useState } from "react"
import type { AxiosError } from "axios"
import { toast } from "sonner"
import { AlertTriangle, PackageCheck, Scale, Truck } from "lucide-react"
import { format } from "date-fns"

import { Badge } from "@/components/ui/badge"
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

import { cancelRemainingPurchaseItem } from "@/services/purchasing.service"
import type { PurchaseItem } from "@/types/purchasing.type"
import { cn } from "@/lib/utils"

interface CancelRemainingDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  purchaseOrderId: string
  item: PurchaseItem
  onSuccess?: () => void
}

const number = (value: string | number | null | undefined) => {
  const parsed = Number(value ?? 0)
  return Number.isFinite(parsed) ? parsed : 0
}

const formatQty = (value: number) =>
  Number.isInteger(value) ? String(value) : value.toFixed(2)

/**
 * Closes a purchase-order line early (short fulfilment). When nothing has been
 * delivered it is a simple confirmation; when some quantity did arrive the PC
 * attributes it across the requestors (each with their need and needed-by date)
 * before the line is closed as short.
 */
export function CancelRemainingDialog({
  open,
  onOpenChange,
  purchaseOrderId,
  item,
  onSuccess,
}: CancelRemainingDialogProps) {
  const requestItems = useMemo(
    () => item.request_items ?? [],
    [item]
  )

  // The parent remounts this dialog per purchase item (keyed), so initialising
  // once here is enough — no reset effect needed.
  const [received, setReceived] = useState<Record<number, string>>(() =>
    Object.fromEntries(requestItems.map((ri) => [ri.id, "0"]))
  )
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const ordered = number(item.quantity)
  const delivered = number(item.number_of_deliveries)
  const short = Math.max(ordered - delivered, 0)
  const isZeroDelivered = delivered <= 0

  const allocated = useMemo(
    () => requestItems.reduce((sum, ri) => sum + number(received[ri.id]), 0),
    [requestItems, received]
  )
  const remainingToDistribute = delivered - allocated
  const overAllocated = allocated > delivered + 1e-9

  async function handleSubmit() {
    if (!isZeroDelivered && overAllocated) {
      setError(
        `You can only distribute up to the delivered quantity of ${formatQty(delivered)}.`
      )
      return
    }

    setSubmitting(true)
    setError(null)

    try {
      const payload = isZeroDelivered
        ? {}
        : {
            items: requestItems.map((ri) => ({
              request_item_id: ri.id,
              quantity_received: number(received[ri.id]),
            })),
          }

      const response = await cancelRemainingPurchaseItem(
        purchaseOrderId,
        item.id,
        payload
      )

      toast.success(response?.message ?? "Purchase item closed.")
      onOpenChange(false)
      onSuccess?.()
    } catch (err) {
      const axiosError = err as AxiosError<{
        message?: string
        errors?: Record<string, string[]>
      }>
      const fieldError = axiosError.response?.data?.errors?.items?.[0]
      const message =
        fieldError ??
        axiosError.response?.data?.message ??
        "Failed to close the purchase item."
      setError(message)
      toast.error(message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!submitting) onOpenChange(next)
      }}
    >
      <DialogContent className="flex max-h-[90vh] flex-col gap-0 overflow-hidden p-0 sm:max-w-2xl">
        <DialogHeader className="border-b px-6 py-5">
          <DialogTitle className="flex items-center gap-2 text-lg">
            <AlertTriangle className="h-5 w-5 text-amber-500" />
            Cancel remaining
          </DialogTitle>
          <DialogDescription>
            Close this purchase-order line as short and settle the linked
            requests. Original request quantities are kept for the record.
          </DialogDescription>
        </DialogHeader>

        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain px-6 py-5">
          {/* Summary strip */}
          <div className="grid grid-cols-3 gap-px overflow-hidden rounded-xl border bg-border">
            <div className="bg-background p-3">
              <p className="text-[10px] font-medium tracking-wider text-muted-foreground uppercase">
                Ordered
              </p>
              <p className="mt-1 font-mono text-sm font-semibold tabular-nums">
                {formatQty(ordered)}
              </p>
            </div>
            <div className="bg-background p-3">
              <p className="text-[10px] font-medium tracking-wider text-muted-foreground uppercase">
                Delivered
              </p>
              <p className="mt-1 font-mono text-sm font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">
                {formatQty(delivered)}
              </p>
            </div>
            <div className="bg-background p-3">
              <p className="text-[10px] font-medium tracking-wider text-muted-foreground uppercase">
                Short
              </p>
              <p className="mt-1 font-mono text-sm font-semibold tabular-nums text-destructive">
                {formatQty(short)}
              </p>
            </div>
          </div>

          {requestItems.length === 0 ? (
            <p className="rounded-xl border bg-muted/30 px-4 py-3 text-sm text-muted-foreground">
              This line has no linked requests. Closing it will simply cancel
              the remaining quantity
              {isZeroDelivered ? " (nothing was delivered)" : ""}.
            </p>
          ) : isZeroDelivered ? (
            <div className="flex items-start gap-2.5 rounded-xl border border-amber-500/30 bg-amber-500/5 p-3 text-amber-700 dark:text-amber-400">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <p className="text-xs leading-relaxed">
                Nothing has been delivered. Closing this line as short will mark
                the{" "}
                <span className="font-medium">
                  {requestItems.length} linked request item
                  {requestItems.length !== 1 ? "s" : ""}
                </span>{" "}
                as cancelled and notify each requestor that they need to file a
                new request.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="flex items-center gap-2 text-sm font-semibold">
                  <Scale className="h-4 w-4 text-muted-foreground" />
                  Distribute the delivered quantity
                </h3>
                <Badge
                  variant={overAllocated ? "destructive" : "secondary"}
                  className="font-mono tabular-nums"
                >
                  {formatQty(allocated)} / {formatQty(delivered)}
                </Badge>
              </div>

              <div className="overflow-hidden rounded-xl border">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/50 hover:bg-muted/50">
                      <TableHead className="pl-4">Requestor</TableHead>
                      <TableHead className="text-right">Needed</TableHead>
                      <TableHead>Need by</TableHead>
                      <TableHead className="w-28 pr-4 text-right">
                        Give
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {requestItems.map((ri) => {
                      const employee = ri.request?.employee
                      const name = employee
                        ? [employee.f_name, employee.l_name]
                            .filter(Boolean)
                            .join(" ")
                        : "Requestor"
                      const needed = number(ri.quantity)
                      const allocatedThis = number(received[ri.id])
                      const tooMuch = allocatedThis > needed

                      return (
                        <TableRow key={ri.id}>
                          <TableCell className="pl-4">
                            <p className="text-sm font-medium">{name}</p>
                            {ri.request?.request_number && (
                              <p className="text-[11px] text-muted-foreground">
                                {ri.request.request_number}
                              </p>
                            )}
                          </TableCell>
                          <TableCell className="text-right font-mono text-sm tabular-nums">
                            {formatQty(needed)}
                          </TableCell>
                          <TableCell className="text-xs text-muted-foreground">
                            {ri.needed_at
                              ? format(new Date(ri.needed_at), "MMM d, yyyy")
                              : "—"}
                          </TableCell>
                          <TableCell className="pr-4 text-right">
                            <Input
                              type="number"
                              min="0"
                              max={needed}
                              step="1"
                              value={received[ri.id] ?? ""}
                              onChange={(e) =>
                                setReceived((prev) => ({
                                  ...prev,
                                  [ri.id]: e.target.value,
                                }))
                              }
                              disabled={submitting}
                              aria-invalid={tooMuch}
                              className={cn(
                                "h-9 text-right tabular-nums",
                                tooMuch &&
                                  "border-destructive focus-visible:ring-destructive/30"
                              )}
                            />
                          </TableCell>
                        </TableRow>
                      )
                    })}
                  </TableBody>
                </Table>
              </div>

              <p
                className={cn(
                  "text-xs",
                  overAllocated
                    ? "text-destructive"
                    : "text-muted-foreground"
                )}
              >
                {overAllocated
                  ? `You have over-allocated by ${formatQty(allocated - delivered)}.`
                  : `Unassigned delivered quantity: ${formatQty(
                      Math.max(remainingToDistribute, 0)
                    )}. Requestors who receive less than they need go back to the requestor to file a new request.`}
              </p>
            </div>
          )}

          {error && (
            <p className="rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-xs text-destructive">
              {error}
            </p>
          )}
        </div>

        <DialogFooter className="border-t px-6 py-4 pb-6">
          <Button
            type="button"
            variant="outline"
            className="cursor-pointer"
            onClick={() => onOpenChange(false)}
            disabled={submitting}
          >
            Cancel
          </Button>
          <Button
            type="button"
            onClick={handleSubmit}
            disabled={submitting || overAllocated}
            className="cursor-pointer bg-amber-600 text-white hover:bg-amber-700"
          >
            {submitting ? (
              "Closing…"
            ) : (
              <>
                {isZeroDelivered ? (
                  <Truck className="mr-2 h-4 w-4" />
                ) : (
                  <PackageCheck className="mr-2 h-4 w-4" />
                )}
                Cancel remaining
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export default CancelRemainingDialog
