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
import { Badge } from "@/components/ui/badge"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  AlertCircle,
  Building2,
  CalendarIcon,
  FileText,
  Hash,
  Loader2,
  Package,
  ShieldCheck,
  Truck,
} from "lucide-react"
import { toast } from "sonner"
import type { AxiosError } from "axios"
import { useRevalidator } from "react-router-dom"
import type {
  CreateDeliveryRequest,
  DeliverySource,
  PurchaseOrder,
  WarrantyUnit,
} from "@/types/purchasing.type"
import type { RiderOption } from "@/types/transport.type"
import {
  createDelivery,
  fetchCreateDeliveryIndex,
} from "@/services/purchasing.service"
import { fetchRiders } from "@/services/transport.service"
import { DeliverySourceFields } from "@/components/purchasing/deliveries/DeliverySourceFields"
import { FieldError } from "@/components/hris/EmployeeFormFields.tsx"

interface Props {
  purchase_order_id: string
  open?: boolean
  setOpen?: React.Dispatch<React.SetStateAction<boolean>>
}

interface DeliveryRow {
  purchase_item_id: number
  quantity: number
  warranty: number
  warranty_unit: WarrantyUnit
  include: boolean
}

const WARRANTY_UNIT_OPTIONS: { value: WarrantyUnit; label: string }[] = [
  { value: "days", label: "Days" },
  { value: "weeks", label: "Weeks" },
  { value: "months", label: "Months" },
  { value: "years", label: "Years" },
]

export function CreateDeliveryFormDialog({
  purchase_order_id,
  open = true,
  setOpen,
}: Props) {
  const [purchaseOrder, setPurchaseOrder] = useState<PurchaseOrder | null>(null)
  const [rows, setRows] = useState<DeliveryRow[]>([])
  const [data, setData] = useState<CreateDeliveryRequest>({
    purchase_order_id,
    delivery_person: "",
    delivered_at: "",
    delivery_number: "",
    delivery_items: [],
  })
  const [loading, setLoading] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [errors, setErrors] = useState<Record<string, string[]> | null>(null)
  const [deliverySource, setDeliverySource] =
    useState<DeliverySource>("supplier")
  const [employeeId, setEmployeeId] = useState("")
  const [riders, setRiders] = useState<RiderOption[]>([])
  const revalidator = useRevalidator()

  useEffect(() => {
    if (!open) return
    let cancelled = false
    fetchRiders()
      .then((response) => {
        if (!cancelled) setRiders(response?.data ?? [])
      })
      .catch(() => {
        if (!cancelled) setRiders([])
      })
    return () => {
      cancelled = true
    }
  }, [open])

  useEffect(() => {
    if (!open || !purchase_order_id) return
    let cancelled = false
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLoading(true)
    setLoadError(null)
    setDeliverySource("supplier")
    setEmployeeId("")
    setData({
      purchase_order_id,
      delivery_person: "",
      delivered_at: "",
      delivery_number: "",
      delivery_items: [],
    })
    fetchCreateDeliveryIndex(purchase_order_id)
      .then((response) => {
        if (cancelled) return
        const po = (response?.data ?? response) as PurchaseOrder
        setPurchaseOrder(po)
        // Pay-on-purchase orders are typically collected by our own rider, so
        // default the delivery source to In-House for them.
        setDeliverySource(
          po.payment_terms === "on_purchase" ? "in_house" : "supplier"
        )
        setRows(
          (po.purchase_items ?? []).map((item) => ({
            purchase_item_id: item.id,
            quantity: Number(item.remaining_quantity ?? item.quantity),
            warranty: 1,
            warranty_unit: "years" as WarrantyUnit,
            include: true,
          }))
        )
      })
      .catch((error) => {
        if (cancelled) return
        const axiosError = error as AxiosError<{ message?: string }>
        const message =
          axiosError.response?.data?.message ??
          "Failed to load purchase order details."
        setLoadError(message)
        toast.error(message)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [open, purchase_order_id])

  // Keep `data.delivery_items` in sync with the table rows.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setData((previous) => ({
      ...previous,
      delivery_items: rows
        .filter((row) => row.include)
        .map(({ purchase_item_id, quantity, warranty, warranty_unit }) => ({
          purchase_item_id,
          quantity,
          warranty,
          warranty_unit,
        })),
    }))
  }, [rows])

  const close = (value: boolean) => {
    setOpen?.(value)
    if (!value) {
      setPurchaseOrder(null)
      setRows([])
      setDeliverySource("supplier")
      setEmployeeId("")
      setData({
        purchase_order_id,
        delivery_person: "",
        delivered_at: "",
        delivery_number: "",
        delivery_items: [],
      })
      setErrors(null)
      setLoadError(null)
    }
  }

  const includedRows = rows.filter((row) => row.include)
  const hasInvalidQuantity = includedRows.some((row) => row.quantity < 1)
  const hasInvalidWarranty = includedRows.some(
    (row) => !(row.warranty >= 1) || !row.warranty_unit
  )

  const deliveredAtError =
    errors?.delivered_at ??
    (isFutureDateTimeInput(data.delivered_at)
      ? ["Delivered at cannot be in the future."]
      : isBeforeDeliveryWindowInput(data.delivered_at)
        ? ["Delivered at cannot be earlier than yesterday."]
        : undefined)

  const handleSubmit = async () => {
    if (!includedRows.length) {
      toast.error("Include at least one delivery item.")
      return
    }
    if (hasInvalidQuantity) {
      toast.error("Delivery quantities must be at least 1.")
      return
    }
    if (hasInvalidWarranty) {
      toast.error("Every included item needs a warranty of at least 1.")
      return
    }
    const localErrors: Record<string, string[]> = {}
    if (!data.delivered_at) {
      localErrors.delivered_at = ["Delivered at is required."]
    } else if (isFutureDateTimeInput(data.delivered_at)) {
      localErrors.delivered_at = ["Delivered at cannot be in the future."]
    } else if (isBeforeDeliveryWindowInput(data.delivered_at)) {
      localErrors.delivered_at = ["Delivered at cannot be earlier than yesterday."]
    }
    if (deliverySource === "supplier") {
      if (!data.delivery_number?.trim())
        localErrors.delivery_number = ["The delivery number field is required."]
      if (!data.delivery_person?.trim())
        localErrors.delivery_person = ["The delivery person field is required."]
    } else if (!employeeId) {
      localErrors.employee_id = ["The rider field is required."]
    }
    if (Object.keys(localErrors).length > 0) {
      setErrors(localErrors)
      return
    }

    const payload: CreateDeliveryRequest = {
      ...data,
      delivery_source: deliverySource,
      employee_id: deliverySource === "in_house" ? employeeId || null : null,
      delivery_person:
        deliverySource === "supplier" ? data.delivery_person : null,
      delivery_number:
        deliverySource === "supplier" ? data.delivery_number : null,
    }

    setSubmitting(true)
    try {
      const response = await createDelivery(payload)
      toast.success(response?.message ?? "Delivery created successfully.")
      revalidator.revalidate()
      close(false)
    } catch (error) {
      const axiosError = error as AxiosError<{
        errors?: Record<string, string[]>
        message?: string
      }>
      if (axiosError.response?.status === 422) {
        setErrors(axiosError.response.data.errors ?? null)
      } else {
        toast.error(
          axiosError.response?.data?.message ?? "Something went wrong."
        )
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent className="flex max-h-[90vh] flex-col gap-0 overflow-hidden p-0 sm:max-w-6xl">
        {loading || !purchaseOrder ? (
          <div className="flex h-64 flex-col items-center justify-center gap-3 text-center">
            {loadError ? (
              <>
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-destructive/10">
                  <AlertCircle className="h-6 w-6 text-destructive" />
                </div>
                <div className="space-y-1">
                  <p className="text-sm font-semibold">
                    Unable to load purchase order
                  </p>
                  <p className="max-w-sm text-xs text-muted-foreground">
                    {loadError}
                  </p>
                </div>
              </>
            ) : (
              <>
                <Loader2 className="h-6 w-6 animate-spin text-primary" />
                <p className="text-sm text-muted-foreground">
                  Loading purchase order…
                </p>
              </>
            )}
          </div>
        ) : (
          <>
            {/* ─── Header ─── */}
            <DialogHeader className="relative shrink-0 border-b bg-gradient-to-b from-muted/60 to-muted/20 px-6 py-5 text-left">
              <div className="flex items-start gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-primary/10">
                  <Truck className="h-5 w-5 text-primary" />
                </div>
                <div className="min-w-0 flex-1">
                  <DialogTitle className="text-lg font-semibold">
                    Create Delivery
                  </DialogTitle>
                  <DialogDescription className="mt-0.5">
                    Record incoming goods for this purchase order.
                  </DialogDescription>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="flex items-center gap-3 rounded-md border bg-background/70 px-3 py-2">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-primary/10">
                    <FileText className="h-4 w-4 text-primary" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[10px] font-medium tracking-wider text-muted-foreground uppercase">
                      Purchase Order
                    </p>
                    <p className="truncate font-mono text-sm font-semibold">
                      {purchaseOrder.po_number}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 rounded-md border bg-background/70 px-3 py-2">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-primary/10">
                    <Building2 className="h-4 w-4 text-primary" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[10px] font-medium tracking-wider text-muted-foreground uppercase">
                      Supplier
                    </p>
                    <p className="truncate text-sm font-semibold">
                      {purchaseOrder.supplier?.name ?? "—"}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 rounded-md border bg-background/70 px-3 py-2">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-primary/10">
                    <Hash className="h-4 w-4 text-primary" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[10px] font-medium tracking-wider text-muted-foreground uppercase">
                      Items
                    </p>
                    <p className="truncate text-sm font-semibold">
                      {purchaseOrder.purchase_items?.length ?? 0} line items
                    </p>
                  </div>
                </div>
              </div>
            </DialogHeader>

            {/* ─── Body ─── */}
            <div className="min-h-0 flex-1 space-y-6 overflow-y-auto px-6 py-5">
              {/* Form fields */}
              <div className="rounded-xl border bg-muted/20 p-4">
                <div className="mb-3 flex items-center gap-2">
                  <div className="flex h-6 w-6 items-center justify-center rounded-md bg-primary/10">
                    <CalendarIcon className="h-3.5 w-3.5 text-primary" />
                  </div>
                  <h3 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                    Delivery Information
                  </h3>
                </div>

                <DeliverySourceFields
                  idPrefix="create-delivery"
                  deliverySource={deliverySource}
                  onDeliverySourceChange={setDeliverySource}
                  deliveryNumber={data.delivery_number ?? ""}
                  onDeliveryNumberChange={(value) =>
                    setData((previous) => ({
                      ...previous,
                      delivery_number: value,
                    }))
                  }
                  deliveryPerson={data.delivery_person ?? ""}
                  onDeliveryPersonChange={(value) =>
                    setData((previous) => ({
                      ...previous,
                      delivery_person: value,
                    }))
                  }
                  employeeId={employeeId}
                  onEmployeeIdChange={setEmployeeId}
                  riders={riders}
                  errors={errors}
                />

                <div className="mt-4 grid gap-4 sm:grid-cols-3">
                  <div className="space-y-2" data-field="delivered_at">
                    <Label className="flex items-center gap-1.5">
                      <CalendarIcon className="h-3.5 w-3.5 text-muted-foreground" />
                      Delivered At
                    </Label>
                    <Input
                      type="datetime-local"
                      value={toLocalDateTimeInput(data.delivered_at)}
                      min={oneDayAgoLocalDateTimeInput()}
                      max={nowLocalDateTimeInput()}
                      onChange={(e) =>
                        setData((previous) => ({
                          ...previous,
                          delivered_at: e.target.value,
                        }))
                      }
                      aria-invalid={!!deliveredAtError}
                      className="h-9"
                    />
                    <FieldError message={deliveredAtError} />
                  </div>
                </div>
              </div>

              {/* Items */}
              <div>
                <div className="mb-3 flex items-center gap-2">
                  <div className="flex h-6 w-6 items-center justify-center rounded-md bg-primary/10">
                    <Package className="h-3.5 w-3.5 text-primary" />
                  </div>
                  <h3 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                    Delivery Items
                  </h3>
                  <Badge
                    variant="secondary"
                    className="ml-1 h-5 px-2 text-[10px] font-medium"
                  >
                    {includedRows.length} of {rows.length} included
                  </Badge>
                </div>

                <div className="overflow-x-auto rounded-xl border">
                  <Table className="min-w-[1100px]">
                    <TableHeader>
                      <TableRow className="bg-muted/40 hover:bg-muted/40">
                        <TableHead className="w-[80px] text-center">
                          Include
                        </TableHead>
                        <TableHead>Item Details</TableHead>
                        <TableHead className="w-[110px] text-center">
                          Ordered
                        </TableHead>
                        <TableHead className="w-[120px] text-center">
                          Remaining
                        </TableHead>
                        <TableHead className="w-[180px] text-center">
                          Delivered
                        </TableHead>
                        <TableHead className="w-[240px] text-center">
                          <span className="flex items-center justify-center gap-1">
                            <ShieldCheck className="h-3.5 w-3.5 text-muted-foreground" />
                            Warranty
                          </span>
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {rows.map((row, index) => {
                        const item = purchaseOrder.purchase_items?.find(
                          (purchaseItem) =>
                            purchaseItem.id === row.purchase_item_id
                        )
                        const itemName = item?.item_detail?.item?.name ?? "—"
                        const unit = item?.item_detail?.item?.unit
                        const quantityError =
                          errors?.[`delivery_items.${index}.quantity`]?.[0]
                        const warrantyError =
                          errors?.[`delivery_items.${index}.warranty`]?.[0] ??
                          errors?.[`delivery_items.${index}.warranty_unit`]?.[0]
                        const remaining = Number(
                          item?.remaining_quantity ?? item?.quantity ?? 0
                        )

                        return (
                          <TableRow
                            key={row.purchase_item_id}
                            className="align-top"
                          >
                            <TableCell className="py-3 text-center">
                              <Checkbox
                                checked={row.include}
                                onCheckedChange={(checked) =>
                                  setRows((previous) =>
                                    previous.map((current) =>
                                      current.purchase_item_id ===
                                      row.purchase_item_id
                                        ? {
                                            ...current,
                                            include: checked === true,
                                          }
                                        : current
                                    )
                                  )
                                }
                              />
                            </TableCell>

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
                                    {item?.item_detail?.description ?? "—"}
                                  </p>
                                </div>
                              </div>
                            </TableCell>

                            <TableCell className="py-3 text-center font-mono text-sm text-muted-foreground tabular-nums">
                              {item?.quantity ?? 0}
                            </TableCell>

                            <TableCell className="py-3 text-center font-mono text-sm font-semibold text-primary tabular-nums">
                              {remaining}
                            </TableCell>

                            <TableCell className="py-3">
                              <Input
                                type="number"
                                min={1}
                                max={remaining}
                                disabled={!row.include}
                                value={row.quantity}
                                onChange={(event) =>
                                  setRows((previous) =>
                                    previous.map((current) =>
                                      current.purchase_item_id ===
                                      row.purchase_item_id
                                        ? {
                                            ...current,
                                            quantity: Number(
                                              event.target.value
                                            ),
                                          }
                                        : current
                                    )
                                  )
                                }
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
                              <div className="flex items-center gap-1.5">
                                <Input
                                  type="number"
                                  min={1}
                                  step={1}
                                  disabled={!row.include}
                                  value={row.warranty}
                                  onChange={(event) =>
                                    setRows((previous) =>
                                      previous.map((current) =>
                                        current.purchase_item_id ===
                                        row.purchase_item_id
                                          ? {
                                              ...current,
                                              warranty: Number(
                                                event.target.value
                                              ),
                                            }
                                          : current
                                      )
                                    )
                                  }
                                  aria-invalid={!!warrantyError}
                                  className="w-[70px] text-center font-mono"
                                />
                                <Select
                                  value={row.warranty_unit}
                                  onValueChange={(value) =>
                                    setRows((previous) =>
                                      previous.map((current) =>
                                        current.purchase_item_id ===
                                        row.purchase_item_id
                                          ? {
                                              ...current,
                                              warranty_unit:
                                                value as WarrantyUnit,
                                            }
                                          : current
                                      )
                                    )
                                  }
                                  disabled={!row.include}
                                >
                                  <SelectTrigger
                                    className="w-[110px]"
                                    aria-invalid={!!warrantyError}
                                  >
                                    <SelectValue placeholder="Unit" />
                                  </SelectTrigger>
                                  <SelectContent>
                                    {WARRANTY_UNIT_OPTIONS.map((option) => (
                                      <SelectItem
                                        key={option.value}
                                        value={option.value}
                                      >
                                        {option.label}
                                      </SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                              </div>
                              {warrantyError && (
                                <p className="mt-1 text-xs text-destructive">
                                  {warrantyError}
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
            </div>

            {/* ─── Footer ─── */}
            <DialogFooter className="shrink-0 border-t bg-muted/30 px-6 py-4 pb-6">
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
                    submitting ||
                    !includedRows.length ||
                    hasInvalidQuantity ||
                    hasInvalidWarranty
                  }
                  className="gap-2"
                >
                  {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                  {submitting ? "Creating..." : "Add Delivery"}
                </Button>
              </div>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}

export default CreateDeliveryFormDialog
