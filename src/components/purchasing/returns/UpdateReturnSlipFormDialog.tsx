import { useEffect, useMemo, useState } from "react"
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
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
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
import {
  isBeforeDeliveryWindowInput,
  isFutureDateTimeInput,
  nowLocalDateTimeInput,
  oneDayAgoLocalDateTimeInput,
  toLocalDateTimeInput,
} from "@/lib/datetime"
import { FieldError } from "@/components/hris/EmployeeFormFields.tsx"
import {
  Building2,
  CalendarIcon,
  Loader2,
  Package,
  Pencil,
  Receipt,
  RotateCcw,
} from "lucide-react"
import { toast } from "sonner"
import type { AxiosError } from "axios"
import { useRevalidator } from "react-router-dom"
import type {
  Delivery,
  ReturnSlip,
  UpdateReturnSlipRequest,
} from "@/types/purchasing.type"
import {
  updateReturnSlip,
  updateReturnSlipIndex,
} from "@/services/purchasing.service"

interface Props {
  returnSlipID: ReturnSlip["id"]
  open: boolean
  onOpenChange: (open: boolean) => void
}

type FormReturnItem = UpdateReturnSlipRequest["return_items"][number]

type FormState = Omit<UpdateReturnSlipRequest, "return_items"> & {
  return_items: FormReturnItem[]
}

/**
 * Serialize a form state to a comparable string. Field order and whitespace
 * on `reason` are normalized so trivial differences don't mark the form dirty.
 */
function serializeForm(state: FormState): string {
  return JSON.stringify({
    returned_at: state.returned_at,
    note: (state.note ?? "").trim(),
    return_items: state.return_items.map((item) => ({
      delivery_item_id: item.delivery_item_id,
      quantity: Number(item.quantity),
      reason: item.reason.trim(),
      resolution: item.resolution,
    })),
  })
}

export function UpdateReturnSlipFormDialog({
  returnSlipID,
  open,
  onOpenChange,
}: Props) {
  const [slip, setSlip] = useState<ReturnSlip | null>(null)
  const [data, setData] = useState<FormState | null>(null)
  const [pristine, setPristine] = useState<FormState | null>(null)
  const [errors, setErrors] = useState<Record<string, string[]> | null>(null)
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const revalidator = useRevalidator()

  useEffect(() => {
    if (!open) return

    let cancelled = false

    async function getReturnSlip() {
      setLoading(true)
      setSlip(null)
      setData(null)
      setPristine(null)
      setErrors(null)

      try {
        const response = await updateReturnSlipIndex(returnSlipID)
        if (cancelled) return

        const loaded = response.data as ReturnSlip
        const initial: FormState = {
          returned_at: toLocalDateTimeInput(loaded.returned_at),
          note: loaded.note ?? "",
          return_items: (loaded.return_items ?? []).map((item) => ({
            delivery_item_id: item.delivery_item_id,
            quantity: item.quantity,
            reason: item.reason ?? "",
            resolution: item.resolution === "refund" ? "refund" : "replace",
          })),
        }

        setSlip(loaded)
        setData(initial)
        setPristine(initial)
      } catch (error) {
        if (cancelled) return
        console.error(error)
        toast.error("Unable to load this return slip.")
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    getReturnSlip()

    return () => {
      cancelled = true
    }
  }, [open, returnSlipID])

  const getSupplierName = (d: Delivery | null | undefined): string => {
    if (!d) return "—"
    if (d.purchase_order?.supplier) return d.purchase_order.supplier.name
    if (d.origin_return_slip?.delivery)
      return getSupplierName(d.origin_return_slip.delivery)
    return "—"
  }

  const findServerItem = (deliveryItemId: string) =>
    slip?.return_items?.find(
      (entry) => entry.delivery_item_id === deliveryItemId
    )

  const maxFor = (deliveryItemId: string) => {
    const deliveryItem = findServerItem(deliveryItemId)?.delivery_item
    if (!deliveryItem) return 0
    return Math.max(
      Number(deliveryItem.quantity) - Number(deliveryItem.quantity_returned),
      0
    )
  }

  const fieldError = (index: number, field: string) =>
    errors?.[`return_items.${index}.${field}`]?.[0]

  const updateItem = (index: number, patch: Partial<FormReturnItem>) =>
    setData((previous) =>
      previous
        ? {
            ...previous,
            return_items: previous.return_items.map((item, currentIndex) =>
              currentIndex === index ? { ...item, ...patch } : item
            ),
          }
        : previous
    )

  const isDirty = useMemo(() => {
    if (!data || !pristine) return false
    return serializeForm(data) !== serializeForm(pristine)
  }, [data, pristine])

  const returnedAtError =
    errors?.returned_at ??
    (isFutureDateTimeInput(data?.returned_at)
      ? ["Returned at cannot be in the future."]
      : isBeforeDeliveryWindowInput(data?.returned_at)
        ? ["Returned at cannot be earlier than yesterday."]
        : undefined)

  const submit = async () => {
    if (!data || !slip || !isDirty) return

    const localErrors: Record<string, string[]> = {}

    if (!data.returned_at) {
      localErrors.returned_at = ["Returned at is required."]
    } else if (isFutureDateTimeInput(data.returned_at)) {
      localErrors.returned_at = ["Returned at cannot be in the future."]
    } else if (isBeforeDeliveryWindowInput(data.returned_at)) {
      localErrors.returned_at = ["Returned at cannot be earlier than yesterday."]
    }

    if (!data.return_items.length) {
      localErrors.return_items = ["At least one return item is required."]
    }

    data.return_items.forEach((item, index) => {
      const deliveryItem = findServerItem(item.delivery_item_id)?.delivery_item
      const delivered = Number(deliveryItem?.quantity ?? 0)
      const currentReturned = Number(
        findServerItem(item.delivery_item_id)?.quantity ?? 0
      )

      if (item.quantity < 1 || item.quantity > delivered) {
        localErrors[`return_items.${index}.quantity`] = [
          "Enter a valid quantity within the delivered amount.",
        ]
      } else if (item.quantity < currentReturned) {
        localErrors[`return_items.${index}.quantity`] = [
          `Cannot be below the already returned quantity of ${currentReturned}.`,
        ]
      }
      if (!item.reason.trim()) {
        localErrors[`return_items.${index}.reason`] = ["Reason is required."]
      }
    })

    if (Object.keys(localErrors).length) {
      setErrors(localErrors)
      return
    }

    const payload: UpdateReturnSlipRequest = {
      returned_at: data.returned_at,
      note: data.note,
      return_items: data.return_items.map((item) => ({
        ...item,
        reason: item.reason.trim(),
      })),
    }

    setSaving(true)
    try {
      const response = await updateReturnSlip(slip.id, payload)
      toast.success(response?.message ?? "Return slip updated.")
      revalidator.revalidate()
      onOpenChange(false)
    } catch (error) {
      const axiosError = error as AxiosError<{
        errors?: Record<string, string[]>
        message?: string
      }>
      if (axiosError.response?.status === 422)
        setErrors(axiosError.response.data?.errors ?? null)
      else
        toast.error(
          axiosError.response?.data?.message ?? "Unable to update return slip."
        )
    } finally {
      setSaving(false)
    }
  }

  const canRenderForm = !!data && !!slip

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[90vh] flex-col gap-0 overflow-hidden p-0 sm:max-w-6xl">
        {/* ─── Header ─── */}
        <DialogHeader className="relative shrink-0 border-b bg-gradient-to-b from-muted/60 to-muted/20 px-6 py-5 text-left">
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-primary/10">
              <Pencil className="h-5 w-5 text-primary" />
            </div>
            <div className="min-w-0">
              <DialogTitle>Update Return Slip</DialogTitle>
              <DialogDescription className="mt-1">
                {slip?.return_number ?? "Return Slip"} ·{" "}
                {slip?.delivery?.delivery_number ?? "Delivery"}
              </DialogDescription>
            </div>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <div className="flex items-center gap-3 rounded-md border bg-background/70 px-3 py-2">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-primary/10">
                <Building2 className="h-4 w-4 text-primary" />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] font-medium tracking-wider text-muted-foreground uppercase">
                  Supplier
                </p>
                <p className="truncate text-sm font-semibold">
                  {getSupplierName(slip?.delivery)}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 rounded-md border bg-background/70 px-3 py-2">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-primary/10">
                <Receipt className="h-4 w-4 text-primary" />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] font-medium tracking-wider text-muted-foreground uppercase">
                  Return Number
                </p>
                <p className="truncate font-mono text-sm font-semibold">
                  {slip?.return_number ?? "—"}
                </p>
              </div>
            </div>
          </div>
        </DialogHeader>

        {/* ─── Body ─── */}
        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-6 py-5">
          {loading && (
            <div className="flex flex-col items-center justify-center gap-3 py-16 text-center">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
              <p className="text-sm text-muted-foreground">
                Loading return slip…
              </p>
            </div>
          )}

          {!loading && !canRenderForm && (
            <div className="flex flex-col items-center justify-center gap-3 py-16 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted">
                <RotateCcw className="h-6 w-6 text-muted-foreground" />
              </div>
              <div className="space-y-1">
                <p className="text-sm font-semibold">
                  Unable to load return slip
                </p>
                <p className="max-w-sm text-xs text-muted-foreground">
                  Please close this dialog and try again.
                </p>
              </div>
            </div>
          )}

          {!loading && canRenderForm && data && (
            <>
              {/* Dates + note */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label className="flex items-center gap-1.5">
                    <CalendarIcon className="h-3.5 w-3.5 text-muted-foreground" />
                    Returned At
                  </Label>
                  <Input
                    type="datetime-local"
                    value={data.returned_at}
                    min={oneDayAgoLocalDateTimeInput()}
                    max={nowLocalDateTimeInput()}
                    onChange={(e) =>
                      setData((previous) =>
                        previous
                          ? { ...previous, returned_at: e.target.value }
                          : previous
                      )
                    }
                    aria-invalid={!!returnedAtError}
                    className="h-9"
                  />
                  <FieldError message={returnedAtError} />
                </div>
                <div className="space-y-2">
                  <Label>Note</Label>
                  <Textarea
                    value={data.note ?? ""}
                    onChange={(event) =>
                      setData((previous) =>
                        previous
                          ? { ...previous, note: event.target.value }
                          : previous
                      )
                    }
                    placeholder="Optional note"
                    className="min-h-[38px] resize-none"
                    rows={1}
                  />
                </div>
              </div>

              {/* Items */}
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <p className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
                    Returned Items
                  </p>
                  <Badge
                    variant="secondary"
                    className="h-5 px-2 text-[10px] font-medium"
                  >
                    {data.return_items.length}{" "}
                    {data.return_items.length === 1 ? "line" : "lines"}
                  </Badge>
                </div>

                <div className="overflow-x-auto rounded-xl border">
                  <Table className="min-w-[980px]">
                    <TableHeader>
                      <TableRow className="bg-muted/40 hover:bg-muted/40">
                        <TableHead>Item</TableHead>
                        <TableHead className="w-[110px] text-center">
                          Delivered
                        </TableHead>
                        <TableHead className="w-[110px] text-center">
                          Remaining
                        </TableHead>
                        <TableHead className="w-[160px] text-center">
                          Return Qty
                        </TableHead>
                        <TableHead className="w-[220px]">Reason</TableHead>
                        <TableHead className="w-[180px]">Resolution</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {data.return_items.map((item, index) => {
                        const serverItem = findServerItem(item.delivery_item_id)
                        const deliveryItem = serverItem?.delivery_item
                        const itemName =
                          deliveryItem?.purchase_item?.item_detail?.item
                            ?.name ?? "Item"
                        const unit =
                          deliveryItem?.purchase_item?.item_detail?.item?.unit
                        const max = maxFor(item.delivery_item_id)
                        const currentReturned = Number(
                          serverItem?.quantity ?? 0
                        )
                        const quantityError = fieldError(index, "quantity")
                        const reasonError = fieldError(index, "reason")
                        const resolutionError = fieldError(index, "resolution")

                        return (
                          <TableRow
                            key={item.delivery_item_id}
                            className="align-top"
                          >
                            <TableCell className="py-3">
                              <div className="flex items-start gap-2.5">
                                <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-muted">
                                  <Package className="h-3.5 w-3.5 text-muted-foreground" />
                                </div>
                                <div className="min-w-0">
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    <p className="text-sm leading-tight font-medium">
                                      {itemName}
                                    </p>
                                    {unit && (
                                      <Badge
                                        variant="secondary"
                                        className="h-5 px-1.5 text-[10px] font-medium"
                                      >
                                        {unit}
                                      </Badge>
                                    )}
                                  </div>
                                  <p className="mt-0.5 text-xs text-muted-foreground">
                                    {deliveryItem?.purchase_item?.item_detail
                                      ?.description ?? "—"}
                                  </p>
                                </div>
                              </div>
                            </TableCell>

                            <TableCell className="py-3 text-center font-mono text-sm text-muted-foreground tabular-nums">
                              {deliveryItem?.quantity ?? 0}
                            </TableCell>

                            <TableCell className="py-3 text-center font-mono text-sm font-semibold text-primary tabular-nums">
                              {max}
                            </TableCell>

                            <TableCell className="py-3">
                              <Input
                                type="number"
                                min={Math.max(currentReturned, 1)}
                                max={max}
                                value={item.quantity}
                                onChange={(event) => {
                                  setErrors(null)
                                  updateItem(index, {
                                    quantity: Number(event.target.value),
                                  })
                                }}
                                aria-invalid={!!quantityError}
                                className="text-center font-mono"
                              />
                              {quantityError && (
                                <p className="mt-1 text-xs text-destructive">
                                  {quantityError}
                                </p>
                              )}
                            </TableCell>

                            <TableCell className="py-3">
                              <Input
                                value={item.reason}
                                onChange={(event) => {
                                  setErrors(null)
                                  updateItem(index, {
                                    reason: event.target.value,
                                  })
                                }}
                                placeholder="Reason"
                                aria-invalid={!!reasonError}
                              />
                              {reasonError && (
                                <p className="mt-1 text-xs text-destructive">
                                  {reasonError}
                                </p>
                              )}
                            </TableCell>

                            <TableCell className="py-3">
                              <Select
                                value={item.resolution}
                                onValueChange={(value) => {
                                  setErrors(null)
                                  updateItem(index, {
                                    resolution:
                                      value as FormReturnItem["resolution"],
                                  })
                                }}
                              >
                                <SelectTrigger aria-invalid={!!resolutionError}>
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="replace">
                                    Replace
                                  </SelectItem>
                                  <SelectItem value="refund">Refund</SelectItem>
                                </SelectContent>
                              </Select>
                              {resolutionError && (
                                <p className="mt-1 text-xs text-destructive">
                                  {resolutionError}
                                </p>
                              )}
                            </TableCell>
                          </TableRow>
                        )
                      })}
                    </TableBody>
                  </Table>
                </div>
              </div>

              {errors && (
                <div className="rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2">
                  <p className="text-xs text-destructive">
                    {errors.return_items?.[0] ??
                      "Please correct the highlighted return fields."}
                  </p>
                </div>
              )}
            </>
          )}
        </div>

        {/* ─── Footer ─── */}
        <DialogFooter className="shrink-0 border-t bg-muted/30 px-6 py-4">
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={saving}
          >
            Cancel
          </Button>
          <Button
            onClick={submit}
            disabled={saving || loading || !canRenderForm || !isDirty}
            className="gap-2"
          >
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            {saving ? "Updating..." : "Update Return Slip"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export default UpdateReturnSlipFormDialog
