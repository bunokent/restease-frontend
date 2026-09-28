import { useEffect, useState } from "react"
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
import { Label } from "@/components/ui/label"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { DateTimePicker } from "@/components/ui/datetime-picker"
import {
  Package,
  Truck,
  AlertCircle,
  Loader2,
  RotateCcw,
  Undo2,
} from "lucide-react"
import { toast } from "sonner"
import { type AxiosError } from "axios"
import {
  fetchUpdateDeliveryIndex,
  updateDelivery,
  fetchDeliveriesByPo,
} from "@/services/purchasing.service"
import type {
  Delivery,
  PurchaseOrder,
  UpdateDeliveryRequest,
  ReturnItem,
} from "@/types/purchasing.type"
import { cn } from "@/lib/utils"
import { useRevalidator } from "react-router-dom"

interface Props {
  delivery_id: string
  open: boolean
  setOpen: (v: boolean) => void
}

type Resolution = "pending" | "refunded" | "replaced"

interface DeliveryItemRow {
  purchase_item_id: number
  quantity: number
  include: boolean
  number_of_return: number
  reason: string
  returnedAt: string
  resolution: Resolution
  receiptNumber: string
  refundedAmount: string
  replacementDeliveryId: string
}

const BORDERED =
  "border-collapse [&_th]:border [&_th]:border-border [&_td]:border [&_td]:border-border"

export function UpdateDeliveryFormDialog({
  delivery_id,
  open,
  setOpen,
}: Props) {
  const [purchaseOrder, setPurchaseOrder] = useState<PurchaseOrder | null>(null)
  const [replacementOptions, setReplacementOptions] = useState<Delivery[]>([])
  const [loading, setLoading] = useState(false)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [errors, setErrors] = useState<Record<string, string[]> | null>(null)

  const [deliveryPerson, setDeliveryPerson] = useState("")
  const [deliveredAt, setDeliveredAt] = useState("")
  const [deliveryNumber, setDeliveryNumber] = useState("")
  const [rows, setRows] = useState<DeliveryItemRow[]>([])

  const revalidator = useRevalidator()

  useEffect(() => {
    if (!open || !delivery_id) return
    let cancelled = false

    const load = async () => {
      setLoading(true)
      setLoadError(null)

      try {
        const res = await fetchUpdateDeliveryIndex(delivery_id)
        if (cancelled) return

        const d = res.data.delivery as Delivery
        const po = res.data.purchase_order as PurchaseOrder

        setPurchaseOrder(po)
        setDeliveryPerson(d.delivery_person ?? "")
        setDeliveredAt(d.delivered_at ?? "")
        setDeliveryNumber(d.delivery_number ?? "")

        setRows(
          (d.delivery_items ?? []).map((di) => {
            const ret = di.return_item as ReturnItem | null | undefined

            return {
              purchase_item_id: di.purchase_item_id,
              quantity: Number(di.quantity ?? 0),
              include: true,
              number_of_return: Number(ret?.quantity ?? 0),
              reason: ret?.reason ?? "",
              returnedAt: ret?.returned_at ?? new Date().toISOString(),
              resolution: (ret?.resolution as Resolution) ?? "pending",
              receiptNumber: ret?.receipt_number ?? "",
              refundedAmount:
                ret?.refunded_amount != null ? String(ret.refunded_amount) : "",
              replacementDeliveryId: ret?.replacement_delivery_id ?? "",
            }
          })
        )

        const poId = d.purchase_order_id ?? po?.id
        if (poId) {
          const repRes = await fetchDeliveriesByPo(poId)
          if (cancelled) return
          setReplacementOptions(
            ((repRes?.data ?? []) as Delivery[]).filter((x) => x.id !== d.id)
          )
        }
      } catch (err) {
        if (cancelled) return
        const axiosError = err as AxiosError<{ message?: string }>
        const msg =
          axiosError.response?.data?.message ?? "Failed to load delivery."
        setLoadError(msg)
        toast.error(msg)
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    load()
    return () => {
      cancelled = true
    }
  }, [open, delivery_id])

  const info = (purchaseItemId: number) => {
    const pi = purchaseOrder?.purchase_items?.find(
      (p) => p.id === purchaseItemId
    )
    return {
      name: pi?.item_detail?.item?.name ?? "—",
      description: pi?.item_detail?.description ?? "—",
      unit: pi?.item_detail?.item?.unit ?? "",
      ordered: Number(pi?.quantity ?? 0),
      remaining: Number(pi?.remaining_quantity ?? pi?.quantity ?? 0),
    }
  }

  const close = (v: boolean) => {
    setOpen(v)
    if (!v) {
      setPurchaseOrder(null)
      setReplacementOptions([])
      setErrors(null)
      setLoadError(null)
    }
  }

  const updateRow = (id: number, patch: Partial<DeliveryItemRow>) =>
    setRows((prev) =>
      prev.map((r) => (r.purchase_item_id === id ? { ...r, ...patch } : r))
    )

  const includedRows = rows.filter((r) => r.include)
  const allIncluded = rows.length > 0 && rows.every((r) => r.include)
  const totalReturns = rows.reduce(
    (sum, r) => sum + (r.include ? r.number_of_return || 0 : 0),
    0
  )

  const hasRowError = (row: DeliveryItemRow) => {
    if (!row.include) return false
    if (row.quantity < 1) return true
    if (row.number_of_return < 0) return true
    if (row.number_of_return > row.quantity) return true
    if (row.number_of_return > 0) {
      if (!row.reason.trim()) return true
      if (row.resolution === "replaced" && !row.replacementDeliveryId)
        return true
      if (row.resolution === "refunded") {
        if (!row.refundedAmount || Number(row.refundedAmount) <= 0) return true
        if (!row.receiptNumber.trim()) return true
      }
    }
    return false
  }

  const anyIncomplete = includedRows.some(hasRowError)

  const handleSubmit = async () => {
    if (includedRows.length === 0) {
      toast.error("Include at least one delivery item.")
      return
    }
    if (anyIncomplete) {
      toast.error("Complete all required fields for included items.")
      return
    }

    const payload: UpdateDeliveryRequest = {
      delivery_person: deliveryPerson,
      delivered_at: deliveredAt,
      delivery_number: deliveryNumber,
      delivery_items: includedRows.map((r) => {
        const hasReturn = r.number_of_return > 0
        const base = {
          purchase_item_id: r.purchase_item_id,
          quantity: r.quantity,
          number_of_return: r.number_of_return,
          reason: hasReturn ? r.reason.trim() : "",
          returned_at: hasReturn ? r.returnedAt || null : null,
          resolution: hasReturn ? r.resolution : null,
        }

        if (hasReturn && r.resolution === "replaced") {
          return {
            ...base,
            replacement_delivery_id: r.replacementDeliveryId,
            refunded_amount: null,
            receipt_number: null,
          }
        }

        if (hasReturn && r.resolution === "refunded") {
          return {
            ...base,
            replacement_delivery_id: null,
            refunded_amount: Number(r.refundedAmount),
            receipt_number: r.receiptNumber.trim(),
          }
        }

        return {
          ...base,
          replacement_delivery_id: null,
          refunded_amount: null,
          receipt_number: null,
        }
      }),
    }

    setSubmitting(true)
    try {
      const res = await updateDelivery(delivery_id, payload)
      toast.success(res?.message ?? "Delivery updated.")
      setErrors(null)
      close(false)
      revalidator.revalidate()
    } catch (err) {
      const axiosError = err as AxiosError<{
        errors?: Record<string, string[]>
      }>

      if (axiosError.response?.status === 422) {
        setErrors(axiosError.response.data.errors ?? null)
      } else if (
        axiosError.response?.status &&
        axiosError.response.status >= 400
      ) {
        toast.error("Something went wrong.")
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent className="gap-0 overflow-hidden p-0 sm:max-w-7xl">
        {loading || !purchaseOrder ? (
          <div className="flex h-64 flex-col items-center justify-center gap-3">
            {loadError ? (
              <>
                <AlertCircle className="h-8 w-8 text-destructive" />
                <p className="text-sm text-muted-foreground">{loadError}</p>
                <Button variant="outline" onClick={() => close(false)}>
                  Close
                </Button>
              </>
            ) : (
              <>
                <Loader2 className="h-6 w-6 animate-spin text-primary" />
                <p className="text-sm text-muted-foreground">
                  Loading delivery…
                </p>
              </>
            )}
          </div>
        ) : (
          <>
            <DialogHeader className="space-y-0 border-b bg-muted/30 px-6 py-5 text-left">
              <div className="flex items-start gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-primary/10 ring-1 ring-primary/20">
                  <Truck className="h-5 w-5 text-primary" />
                </div>
                <div className="min-w-0 flex-1">
                  <DialogTitle className="text-lg font-semibold tracking-tight">
                    Update Delivery
                  </DialogTitle>
                  <DialogDescription className="mt-0.5 text-sm text-muted-foreground">
                    Adjust quantities and manage returns in the same form.
                  </DialogDescription>
                </div>
              </div>
            </DialogHeader>

            <div className="max-h-[65vh] space-y-6 overflow-y-auto px-6 py-5">
              {/* Delivery info */}
              <div className="space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="dn">
                      Delivery Number{" "}
                      <span className="text-destructive">*</span>
                    </Label>
                    <Input
                      id="dn"
                      value={deliveryNumber}
                      onChange={(e) => {
                        setErrors(null)
                        setDeliveryNumber(e.target.value)
                      }}
                      aria-invalid={!!errors?.delivery_number}
                      className={cn(
                        errors?.delivery_number &&
                          "border-destructive focus-visible:ring-destructive/30"
                      )}
                      placeholder="e.g., DR-12345"
                    />
                    {errors?.delivery_number?.[0] && (
                      <p className="text-[12px] text-destructive">
                        {errors.delivery_number[0]}
                      </p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="da">
                      Delivered At <span className="text-destructive">*</span>
                    </Label>
                    <DateTimePicker
                      id="da"
                      value={deliveredAt}
                      invalid={!!errors?.delivered_at}
                      disabled={submitting}
                      onChange={(iso) => {
                        setErrors(null)
                        setDeliveredAt(iso)
                      }}
                    />
                    {errors?.delivered_at?.[0] && (
                      <p className="text-[12px] text-destructive">
                        {errors.delivered_at[0]}
                      </p>
                    )}
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="dp">
                    Delivery Person <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    id="dp"
                    value={deliveryPerson}
                    onChange={(e) => {
                      setErrors(null)
                      setDeliveryPerson(e.target.value)
                    }}
                    aria-invalid={!!errors?.delivery_person}
                    className={cn(
                      errors?.delivery_person &&
                        "border-destructive focus-visible:ring-destructive/30"
                    )}
                    placeholder="Name of the person who delivered"
                  />
                  {errors?.delivery_person?.[0] && (
                    <p className="text-[12px] text-destructive">
                      {errors.delivery_person[0]}
                    </p>
                  )}
                </div>
              </div>

              <Separator />

              {/* Delivery items */}
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <Package className="h-4 w-4 text-primary" />
                  <h3 className="text-sm font-semibold">Delivery Items</h3>
                  <Badge variant="secondary">
                    {includedRows.length} of {rows.length} included
                  </Badge>
                  {totalReturns > 0 && (
                    <Badge variant="outline" className="gap-1 text-primary">
                      <Undo2 className="h-3 w-3" />
                      {totalReturns} return{totalReturns === 1 ? "" : "s"}
                    </Badge>
                  )}
                </div>

                <div className="overflow-x-auto rounded-md border">
                  <Table className={cn(BORDERED, "min-w-[1100px]")}>
                    <TableHeader>
                      <TableRow className="bg-muted/40 hover:bg-muted/40">
                        <TableHead className="w-[64px] pr-6 pl-4">
                          <Checkbox
                            disabled={rows.length === 0}
                            checked={allIncluded}
                            onCheckedChange={(v) =>
                              setRows((prev) =>
                                prev.map((r) => ({
                                  ...r,
                                  include: v === true,
                                }))
                              )
                            }
                            aria-label="Include all items"
                          />
                        </TableHead>
                        <TableHead className="min-w-[240px] px-4">
                          Item Details
                        </TableHead>
                        <TableHead className="w-[100px] px-4 text-center">
                          Ordered
                        </TableHead>
                        <TableHead className="w-[110px] px-4 text-center">
                          Remaining
                        </TableHead>
                        <TableHead className="w-[160px] px-4">
                          Delivered
                        </TableHead>
                        <TableHead className="w-[160px] px-4">
                          <span className="inline-flex items-center gap-1">
                            <RotateCcw className="h-3 w-3" />
                            Return
                          </span>
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {rows.length === 0 ? (
                        <TableRow className="hover:bg-transparent">
                          <TableCell colSpan={6} className="py-12">
                            <div className="flex flex-col items-center justify-center gap-2 text-center">
                              <Package className="h-8 w-8 text-muted-foreground/50" />
                              <p className="text-sm font-medium text-muted-foreground">
                                No items in this delivery
                              </p>
                            </div>
                          </TableCell>
                        </TableRow>
                      ) : (
                        rows.flatMap((row, index) => {
                          const i = info(row.purchase_item_id)
                          const qtyError =
                            errors?.[`delivery_items.${index}.quantity`]?.[0]
                          const retError =
                            errors?.[
                              `delivery_items.${index}.number_of_return`
                            ]?.[0]
                          const isReturning = row.number_of_return > 0

                          const mainRow = (
                            <TableRow
                              key={`${row.purchase_item_id}-main`}
                              className={cn(
                                "hover:bg-transparent",
                                !row.include && "opacity-50",
                                isReturning && "border-b-0"
                              )}
                            >
                              <TableCell className="pr-6 pl-4 align-middle">
                                <Checkbox
                                  checked={row.include}
                                  onCheckedChange={(v) =>
                                    updateRow(row.purchase_item_id, {
                                      include: v === true,
                                      number_of_return:
                                        v === true ? row.number_of_return : 0,
                                    })
                                  }
                                  aria-label={`Include ${i.name}`}
                                />
                              </TableCell>

                              <TableCell className="px-4 py-3 align-top">
                                <div className="font-medium">{i.name}</div>
                                <div className="mt-0.5 text-xs text-muted-foreground">
                                  {i.description}
                                </div>
                              </TableCell>

                              <TableCell className="px-4 text-center align-top">
                                <div className="font-semibold text-muted-foreground tabular-nums">
                                  {i.ordered}
                                </div>
                                <div className="text-[10px] tracking-wide text-muted-foreground/70 uppercase">
                                  {i.unit}
                                </div>
                              </TableCell>

                              <TableCell className="bg-primary/5 px-4 text-center align-top">
                                <div className="font-semibold text-primary tabular-nums">
                                  {i.remaining}
                                </div>
                                <div className="text-[10px] tracking-wide text-primary/70 uppercase">
                                  {i.unit}
                                </div>
                              </TableCell>

                              <TableCell className="px-4 align-top">
                                <Input
                                  type="number"
                                  min={1}
                                  max={i.remaining}
                                  disabled={!row.include}
                                  value={row.quantity}
                                  onChange={(e) => {
                                    setErrors(null)
                                    const q = Number(e.target.value)
                                    updateRow(row.purchase_item_id, {
                                      quantity: q,
                                      number_of_return: Math.min(
                                        row.number_of_return,
                                        Math.max(q, 0)
                                      ),
                                    })
                                  }}
                                  aria-invalid={!!qtyError}
                                  className={cn(
                                    "h-9 w-full text-right tabular-nums",
                                    qtyError &&
                                      "border-destructive focus-visible:ring-destructive/30"
                                  )}
                                />
                                {qtyError && (
                                  <p className="mt-1 text-[11px] leading-tight text-destructive">
                                    {qtyError}
                                  </p>
                                )}
                              </TableCell>

                              <TableCell className="px-4 align-top">
                                <Input
                                  type="number"
                                  min={0}
                                  max={row.quantity}
                                  disabled={!row.include || row.quantity === 0}
                                  value={row.number_of_return}
                                  onChange={(e) => {
                                    setErrors(null)
                                    const n = Math.min(
                                      Math.max(0, Number(e.target.value) || 0),
                                      row.quantity
                                    )
                                    updateRow(row.purchase_item_id, {
                                      number_of_return: n,
                                    })
                                  }}
                                  aria-invalid={!!retError}
                                  className={cn(
                                    "h-9 w-full text-right tabular-nums",
                                    isReturning && "text-primary",
                                    retError &&
                                      "border-destructive focus-visible:ring-destructive/30"
                                  )}
                                />
                                {retError && (
                                  <p className="mt-1 text-[11px] leading-tight text-destructive">
                                    {retError}
                                  </p>
                                )}
                              </TableCell>
                            </TableRow>
                          )

                          if (!isReturning) return [mainRow]

                          const detailRow = (
                            <TableRow
                              key={`${row.purchase_item_id}-detail`}
                              className="hover:bg-transparent"
                            >
                              <TableCell
                                colSpan={6}
                                className="border-t-0 bg-muted/20 px-4 py-3"
                              >
                                <div className="flex items-center gap-1.5 pb-3 text-[10px] font-medium tracking-wider text-muted-foreground uppercase">
                                  <Undo2 className="h-3 w-3" />
                                  Return details ·{" "}
                                  <span className="text-primary">
                                    {row.number_of_return} of {row.quantity}
                                  </span>
                                </div>

                                <div className="flex flex-wrap items-start gap-3">
                                  {/* Reason */}
                                  <div className="min-w-[260px] flex-[2] space-y-1">
                                    <Label
                                      htmlFor={`reason-${row.purchase_item_id}`}
                                      className="text-[11px]"
                                    >
                                      Reason{" "}
                                      <span className="text-destructive">
                                        *
                                      </span>
                                    </Label>
                                    <Input
                                      id={`reason-${row.purchase_item_id}`}
                                      value={row.reason}
                                      onChange={(e) =>
                                        updateRow(row.purchase_item_id, {
                                          reason: e.target.value,
                                        })
                                      }
                                      placeholder="e.g. Damaged"
                                      className="h-9"
                                    />
                                  </div>

                                  {/* Resolution */}
                                  <div className="w-[170px] shrink-0 space-y-1">
                                    <Label className="text-[11px]">
                                      Resolution
                                    </Label>
                                    <Select
                                      value={row.resolution}
                                      onValueChange={(v) =>
                                        updateRow(row.purchase_item_id, {
                                          resolution: v as Resolution,
                                          replacementDeliveryId: "",
                                          receiptNumber: "",
                                          refundedAmount: "",
                                        })
                                      }
                                    >
                                      <SelectTrigger className="h-9 w-full">
                                        <SelectValue placeholder="Select resolution" />
                                      </SelectTrigger>
                                      <SelectContent>
                                        <SelectItem value="pending">
                                          Pending
                                        </SelectItem>
                                        <SelectItem value="replaced">
                                          Replaced
                                        </SelectItem>
                                        <SelectItem value="refunded">
                                          Refunded
                                        </SelectItem>
                                      </SelectContent>
                                    </Select>
                                  </div>

                                  {/* Replacement */}
                                  {row.resolution === "replaced" && (
                                    <div className="w-[220px] shrink-0 space-y-1">
                                      <Label className="text-[11px]">
                                        Replacement Delivery{" "}
                                        <span className="text-destructive">
                                          *
                                        </span>
                                      </Label>
                                      <Select
                                        value={row.replacementDeliveryId}
                                        onValueChange={(v) =>
                                          updateRow(row.purchase_item_id, {
                                            replacementDeliveryId: v ?? "",
                                          })
                                        }
                                      >
                                        <SelectTrigger className="h-9 w-full">
                                          <SelectValue placeholder="Select delivery">
                                            {row.replacementDeliveryId ? (
                                              <span>
                                                {replacementOptions.find(
                                                  (d) =>
                                                    d.id ===
                                                    row.replacementDeliveryId
                                                )?.delivery_number ??
                                                  row.replacementDeliveryId}
                                              </span>
                                            ) : undefined}
                                          </SelectValue>
                                        </SelectTrigger>
                                        <SelectContent>
                                          {replacementOptions.length === 0 ? (
                                            <SelectItem
                                              value="__none__"
                                              disabled
                                            >
                                              No deliveries available
                                            </SelectItem>
                                          ) : (
                                            replacementOptions.map((d) => (
                                              <SelectItem
                                                key={d.id}
                                                value={d.id}
                                              >
                                                {d.delivery_number}
                                              </SelectItem>
                                            ))
                                          )}
                                        </SelectContent>
                                      </Select>
                                    </div>
                                  )}

                                  {/* Refund + Receipt */}
                                  {row.resolution === "refunded" && (
                                    <>
                                      <div className="w-[150px] shrink-0 space-y-1">
                                        <Label
                                          htmlFor={`amt-${row.purchase_item_id}`}
                                          className="text-[11px]"
                                        >
                                          Refund Amount{" "}
                                          <span className="text-destructive">
                                            *
                                          </span>
                                        </Label>
                                        <div className="relative">
                                          <span className="pointer-events-none absolute top-1/2 left-2 -translate-y-1/2 text-xs text-muted-foreground">
                                            ₱
                                          </span>
                                          <Input
                                            id={`amt-${row.purchase_item_id}`}
                                            type="number"
                                            min={0}
                                            step="0.01"
                                            value={row.refundedAmount}
                                            onChange={(e) =>
                                              updateRow(row.purchase_item_id, {
                                                refundedAmount: e.target.value,
                                              })
                                            }
                                            placeholder="0.00"
                                            className="h-9 pl-6 text-right tabular-nums"
                                          />
                                        </div>
                                      </div>

                                      <div className="w-[170px] shrink-0 space-y-1">
                                        <Label
                                          htmlFor={`rcpt-${row.purchase_item_id}`}
                                          className="text-[11px]"
                                        >
                                          Receipt #{" "}
                                          <span className="text-destructive">
                                            *
                                          </span>
                                        </Label>
                                        <Input
                                          id={`rcpt-${row.purchase_item_id}`}
                                          value={row.receiptNumber}
                                          onChange={(e) =>
                                            updateRow(row.purchase_item_id, {
                                              receiptNumber: e.target.value,
                                            })
                                          }
                                          placeholder="e.g. RFN-001"
                                          className="h-9"
                                        />
                                      </div>
                                    </>
                                  )}

                                  {/* Returned At */}
                                  <div className="min-w-[260px] flex-1 space-y-1">
                                    <Label className="text-[11px]">
                                      Returned At
                                    </Label>
                                    <DateTimePicker
                                      value={row.returnedAt}
                                      onChange={(iso) =>
                                        updateRow(row.purchase_item_id, {
                                          returnedAt: iso,
                                        })
                                      }
                                    />
                                  </div>
                                </div>
                              </TableCell>
                            </TableRow>
                          )

                          return [mainRow, detailRow]
                        })
                      )}
                    </TableBody>
                  </Table>
                </div>
              </div>
            </div>

            <DialogFooter className="border-t bg-muted/30 px-6 pt-4 pb-8 sm:justify-between">
              <div className="text-xs text-muted-foreground">
                {anyIncomplete ? (
                  <span className="font-medium text-amber-600 dark:text-amber-500">
                    Complete the highlighted rows before submitting.
                  </span>
                ) : totalReturns > 0 ? (
                  <>
                    {includedRows.length} item
                    {includedRows.length > 1 ? "s" : ""} · {totalReturns} return
                    unit{totalReturns === 1 ? "" : "s"}
                  </>
                ) : (
                  `${includedRows.length} item${
                    includedRows.length > 1 ? "s" : ""
                  }`
                )}
              </div>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  onClick={() => close(false)}
                  disabled={submitting}
                >
                  Cancel
                </Button>
                <Button
                  onClick={handleSubmit}
                  disabled={
                    submitting || includedRows.length === 0 || anyIncomplete
                  }
                >
                  {submitting ? "Saving…" : "Save Changes"}
                </Button>
              </div>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}

export default UpdateDeliveryFormDialog
