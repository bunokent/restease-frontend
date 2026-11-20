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
  Loader2,
  Package,
  PackageCheck,
  RotateCcw,
  ShieldCheck,
  Truck,
  UserIcon,
} from "lucide-react"
import { toast } from "sonner"
import type { AxiosError } from "axios"
import { useRevalidator } from "react-router-dom"
import type {
  CreateReturnDeliveryRequest,
  Delivery,
  DeliverySource,
  ReturnItem,
  ReturnSlip,
  UpdateReturnDeliveryRequest,
  WarrantyUnit,
} from "@/types/purchasing.type"
import type { RiderOption } from "@/types/transport.type"
import {
  createReturnDelivery,
  fetchReturnSlip,
  fetchUpdateReturnDeliveryIndex,
  updateReturnDelivery,
} from "@/services/purchasing.service"
import { fetchRiders } from "@/services/transport.service"
import { DeliverySourceFields } from "@/components/purchasing/deliveries/DeliverySourceFields"
import { FieldError } from "@/components/hris/EmployeeFormFields.tsx"

interface Props {
  returnSlipID: ReturnSlip["id"]
  open: boolean
  onOpenChange: (open: boolean) => void
  preselectItemID?: string | null
  deliveryID?: string | null
}

interface DeliveryLine {
  returnItemID: ReturnItem["id"]
  purchaseItemID: number
  include: boolean
  quantity: string
  maxQuantity: number
  warranty: number
  warranty_unit: WarrantyUnit
}

const WARRANTY_UNIT_OPTIONS: { value: WarrantyUnit; label: string }[] = [
  { value: "days", label: "Days" },
  { value: "weeks", label: "Weeks" },
  { value: "months", label: "Months" },
  { value: "years", label: "Years" },
]

const isReplaceResolution = (item: ReturnItem) =>
  (item.resolution ?? "").toLowerCase() === "replace"

const replacedQuantity = (item: ReturnItem) =>
  (item.delivery_items ?? []).reduce(
    (sum, deliveryItem) => sum + Number(deliveryItem.quantity ?? 0),
    0
  )

export function RecordReturnDeliveryFormDialog({
  returnSlipID,
  open,
  onOpenChange,
  preselectItemID = null,
  deliveryID = null,
}: Props) {
  const editing = !!deliveryID
  const [slip, setSlip] = useState<ReturnSlip | null>(null)
  const [lines, setLines] = useState<DeliveryLine[]>([])
  const [deliveryNumber, setDeliveryNumber] = useState("")
  const [deliveryPerson, setDeliveryPerson] = useState("")
  const [deliverySource, setDeliverySource] =
    useState<DeliverySource>("supplier")
  const [employeeId, setEmployeeId] = useState("")
  const [riders, setRiders] = useState<RiderOption[]>([])
  const [deliveredAt, setDeliveredAt] = useState<string | null>(null)
  const [errors, setErrors] = useState<Record<string, string[]> | null>(null)
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [loadError, setLoadError] = useState<string | null>(null)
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
    if (!open) return

    let cancelled = false

    async function load() {
      setLoading(true)
      setSlip(null)
      setLines([])
      setDeliveryNumber("")
      setDeliveryPerson("")
      setDeliverySource("supplier")
      setEmployeeId("")
      setDeliveredAt(null)
      setErrors(null)
      setLoadError(null)

      try {
        if (editing && deliveryID) {
          const response = await fetchUpdateReturnDeliveryIndex(deliveryID)
          if (cancelled) return

          const currentDelivery = response?.data?.delivery as Delivery
          const currentSlip = response?.data?.return_slip as
            | ReturnSlip
            | undefined

          if (!currentDelivery || !currentSlip) {
            throw new Error("Replacement delivery not found.")
          }

          setSlip(currentSlip)
          setDeliveryNumber(currentDelivery.delivery_number ?? "")
          setDeliveryPerson(currentDelivery.delivery_person ?? "")
          setDeliverySource(
            currentDelivery.delivery_source === "in_house"
              ? "in_house"
              : "supplier"
          )
          setEmployeeId(currentDelivery.employee_id ?? "")
          setDeliveredAt(
            currentDelivery.delivered_at
              ? toLocalDateTimeInput(currentDelivery.delivered_at)
              : null
          )
          setLines(
            (currentSlip.return_items ?? [])
              .filter((item) => isReplaceResolution(item))
              .map((item) => {
                const purchaseItemID = Number(
                  item.delivery_item?.purchase_item_id ?? 0
                )
                const linked = item.delivery_items ?? []
                const mine = linked.filter(
                  (deliveryItem) => deliveryItem.delivery_id === deliveryID
                )
                const mineQuantity = mine.reduce(
                  (sum, deliveryItem) =>
                    sum + Number(deliveryItem.quantity ?? 0),
                  0
                )
                const othersQuantity = linked
                  .filter(
                    (deliveryItem) => deliveryItem.delivery_id !== deliveryID
                  )
                  .reduce(
                    (sum, deliveryItem) =>
                      sum + Number(deliveryItem.quantity ?? 0),
                    0
                  )
                const maxQuantity = Math.max(
                  Number(item.quantity ?? 0) - othersQuantity,
                  0
                )
                const included = mine.length > 0
                const existingLine = mine[0]

                return {
                  returnItemID: item.id,
                  purchaseItemID,
                  include: included,
                  quantity: String(included ? mineQuantity : maxQuantity),
                  maxQuantity,
                  warranty: Number(existingLine?.warranty ?? 1) || 1,
                  warranty_unit: (existingLine?.warranty_unit ??
                    "years") as WarrantyUnit,
                }
              })
              .filter((line) => line.include || line.maxQuantity > 0)
          )
        } else {
          const response = await fetchReturnSlip(returnSlipID)
          if (cancelled) return

          const loaded = response?.data as ReturnSlip
          setSlip(loaded)
          setLines(
            (loaded.return_items ?? [])
              .filter(
                (item) =>
                  isReplaceResolution(item) &&
                  (preselectItemID ? item.id === preselectItemID : true)
              )
              .map((item) => {
                const maxQuantity = Math.max(
                  Number(item.quantity ?? 0) - replacedQuantity(item),
                  0
                )

                return {
                  returnItemID: item.id,
                  purchaseItemID: Number(
                    item.delivery_item?.purchase_item_id ?? 0
                  ),
                  include: preselectItemID ? item.id === preselectItemID : true,
                  quantity: String(maxQuantity),
                  maxQuantity,
                  warranty: 1,
                  warranty_unit: "years" as WarrantyUnit,
                }
              })
              .filter((line) => (preselectItemID ? true : line.maxQuantity > 0))
          )
        }
      } catch (error) {
        if (cancelled) return
        const axiosError = error as AxiosError<{ message?: string }>
        const message =
          axiosError.response?.data?.message ??
          "Failed to load replacement delivery details."
        setLoadError(message)
        toast.error(message)
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    load()

    return () => {
      cancelled = true
    }
  }, [open, returnSlipID, deliveryID, preselectItemID, editing])

  const updateLine = (returnItemID: string, patch: Partial<DeliveryLine>) =>
    setLines((previous) =>
      previous.map((line) =>
        line.returnItemID === returnItemID ? { ...line, ...patch } : line
      )
    )

  const close = (value: boolean) => {
    onOpenChange(value)
    if (!value) {
      setSlip(null)
      setLines([])
      setErrors(null)
      setLoadError(null)
    }
  }

  const includedLines = lines.filter((line) => line.include)
  const selectedCount = includedLines.length
  const allSelected = lines.length > 0 && selectedCount === lines.length
  const hasInvalidQuantity = includedLines.some((line) => {
    const quantity = Number(line.quantity)
    return (
      !line.quantity ||
      Number.isNaN(quantity) ||
      quantity < 1 ||
      quantity > line.maxQuantity
    )
  })
  const hasInvalidWarranty = includedLines.some(
    (line) => !(line.warranty >= 1) || !line.warranty_unit
  )

  const itemOf = (line: DeliveryLine) =>
    slip?.return_items?.find((item) => item.id === line.returnItemID)

  const submit = async () => {
    if (!slip) return

    if (!selectedCount) {
      toast.error("Include at least one replacement item.")
      return
    }
    if (hasInvalidQuantity) {
      toast.error("Replacement quantities must be within the returned quantity.")
      return
    }
    if (hasInvalidWarranty) {
      toast.error("Every included item needs a warranty of at least 1.")
      return
    }
    const localErrors: Record<string, string[]> = {}
    if (!deliveredAt) {
      localErrors.delivered_at = ["Delivered at is required."]
    } else if (isFutureDateTimeInput(deliveredAt)) {
      localErrors.delivered_at = ["Delivered at cannot be in the future."]
    } else if (isBeforeDeliveryWindowInput(deliveredAt)) {
      localErrors.delivered_at = ["Delivered at cannot be earlier than yesterday."]
    }
    if (deliverySource === "supplier") {
      if (!deliveryNumber.trim())
        localErrors.delivery_number = ["The delivery number field is required."]
      if (!deliveryPerson.trim())
        localErrors.delivery_person = ["The delivery person field is required."]
    } else if (!employeeId) {
      localErrors.employee_id = ["The rider field is required."]
    }
    if (Object.keys(localErrors).length > 0) {
      setErrors(localErrors)
      return
    }

    const deliveryItems = includedLines.map((line) => ({
      return_item_id: line.returnItemID,
      quantity: Number(line.quantity),
      warranty: line.warranty,
      warranty_unit: line.warranty_unit,
    }))

    const deliveryFields = {
      delivery_source: deliverySource,
      employee_id: deliverySource === "in_house" ? employeeId || null : null,
      delivery_number: deliverySource === "supplier" ? deliveryNumber : null,
      delivery_person: deliverySource === "supplier" ? deliveryPerson : null,
    }

    setSaving(true)
    try {
      const response = editing
        ? await updateReturnDelivery(deliveryID as string, {
            ...deliveryFields,
            delivered_at: deliveredAt,
            delivery_items: deliveryItems,
          } satisfies UpdateReturnDeliveryRequest)
        : await createReturnDelivery({
            return_origin_id: slip.id,
            ...deliveryFields,
            delivered_at: deliveredAt ?? "",
            delivery_items: deliveryItems,
          } satisfies CreateReturnDeliveryRequest)

      toast.success(
        response?.message ??
          (editing
            ? "Replacement delivery updated."
            : "Replacement delivery recorded.")
      )
      revalidator.revalidate()
      close(false)
    } catch (error) {
      const axiosError = error as AxiosError<{
        errors?: Record<string, string[]>
        message?: string
      }>
      if (axiosError.response?.status === 422) {
        const validationErrors = axiosError.response.data?.errors ?? null
        // Anything not tied to an input (e.g. the replacement items as a whole)
        // surfaces as a toast so it never breaks the form layout.
        const generalError = validationErrors?.delivery_items?.[0]
        if (generalError) toast.error(generalError)
        setErrors(validationErrors)
      } else {
        toast.error(
          axiosError.response?.data?.message ?? "Something went wrong."
        )
      }
    } finally {
      setSaving(false)
    }
  }

  const deliveredAtError =
    errors?.delivered_at ??
    (isFutureDateTimeInput(deliveredAt)
      ? ["Delivered at cannot be in the future."]
      : isBeforeDeliveryWindowInput(deliveredAt)
        ? ["Delivered at cannot be earlier than yesterday."]
        : undefined)
  const lineError = (index: number) =>
    errors?.[`delivery_items.${index}.quantity`]?.[0]
  const warrantyError = (index: number) =>
    errors?.[`delivery_items.${index}.warranty`]?.[0] ??
    errors?.[`delivery_items.${index}.warranty_unit`]?.[0]

  const canRender = !!slip && !loading && !loadError
  const supplier = slip?.delivery?.purchase_order?.supplier
  const preparedBy = slip?.prepared_by
  const preparedByName =
    [preparedBy?.f_name, preparedBy?.l_name].filter(Boolean).join(" ") || "—"

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent className="flex max-h-[90vh] flex-col gap-0 overflow-hidden p-0 sm:max-w-6xl">
        {/* ─── Header ─── */}
        <DialogHeader className="relative shrink-0 border-b bg-gradient-to-b from-muted/60 to-muted/20 px-6 py-5 text-left">
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-sky-600/10">
              <Truck className="h-5 w-5 text-sky-600 dark:text-sky-400" />
            </div>
            <div className="min-w-0">
              <DialogTitle>
                {editing
                  ? "Edit Replacement Delivery"
                  : "Record Replacement Delivery"}
              </DialogTitle>
              <DialogDescription className="mt-1">
                {slip?.return_number ?? "Return Slip"} ·{" "}
                {slip?.delivery?.delivery_number ?? "Original delivery"}
              </DialogDescription>
            </div>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            <div className="flex items-center gap-3 rounded-md border bg-background/70 px-3 py-2">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-primary/10">
                <RotateCcw className="h-4 w-4 text-primary" />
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

            <div className="flex items-center gap-3 rounded-md border bg-background/70 px-3 py-2">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-primary/10">
                <Building2 className="h-4 w-4 text-primary" />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] font-medium tracking-wider text-muted-foreground uppercase">
                  Supplier
                </p>
                <p className="truncate text-sm font-semibold">
                  {supplier?.name ?? "—"}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 rounded-md border bg-background/70 px-3 py-2">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-sky-600/10">
                <UserIcon className="h-4 w-4 text-sky-600 dark:text-sky-400" />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] font-medium tracking-wider text-muted-foreground uppercase">
                  Prepared By
                </p>
                <p className="truncate text-sm font-semibold">
                  {preparedByName}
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
                Loading replacement items…
              </p>
            </div>
          )}

          {!loading && loadError && (
            <div className="flex flex-col items-center justify-center gap-3 py-16 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-destructive/10">
                <AlertCircle className="h-6 w-6 text-destructive" />
              </div>
              <div className="space-y-1">
                <p className="text-sm font-semibold">
                  Unable to load replacement delivery
                </p>
                <p className="max-w-sm text-xs text-muted-foreground">
                  {loadError}
                </p>
              </div>
            </div>
          )}

          {canRender && (
            <>
              {/* Delivery information */}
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
                  idPrefix="return-delivery"
                  deliverySource={deliverySource}
                  onDeliverySourceChange={setDeliverySource}
                  deliveryNumber={deliveryNumber}
                  onDeliveryNumberChange={(value) => {
                    setErrors(null)
                    setDeliveryNumber(value)
                  }}
                  deliveryPerson={deliveryPerson}
                  onDeliveryPersonChange={(value) => {
                    setErrors(null)
                    setDeliveryPerson(value)
                  }}
                  employeeId={employeeId}
                  onEmployeeIdChange={(value) => {
                    setErrors(null)
                    setEmployeeId(value)
                  }}
                  riders={riders}
                  errors={errors}
                />

                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2 sm:col-span-2" data-field="delivered_at">
                    <Label className="flex items-center gap-1.5">
                      <CalendarIcon className="h-3.5 w-3.5 text-muted-foreground" />
                      Delivered At
                    </Label>
                    <Input
                      type="datetime-local"
                      value={deliveredAt ?? ""}
                      min={oneDayAgoLocalDateTimeInput()}
                      max={nowLocalDateTimeInput()}
                      onChange={(e) => setDeliveredAt(e.target.value)}
                      aria-invalid={!!deliveredAtError}
                      className="h-9 w-full"
                    />
                    <FieldError message={deliveredAtError} />
                  </div>
                </div>
              </div>

              {/* Items */}
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <p className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
                    Replacement Items
                  </p>
                  <div className="flex items-center gap-2">
                    <label
                      htmlFor="select-all-replacement"
                      className="flex cursor-pointer items-center gap-1.5 text-xs font-medium text-muted-foreground"
                    >
                      <Checkbox
                        id="select-all-replacement"
                        checked={allSelected}
                        onCheckedChange={(checked) =>
                          setLines((previous) =>
                            previous.map((line) => ({
                              ...line,
                              include: checked === true,
                            }))
                          )
                        }
                      />
                      Select all
                    </label>
                    <Badge
                      variant="secondary"
                      className="h-5 px-2 text-[10px] font-medium"
                    >
                      {selectedCount} selected
                    </Badge>
                  </div>
                </div>

                {lines.length === 0 ? (
                  <div className="flex flex-col items-center justify-center gap-3 rounded-xl border py-12 text-center">
                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-sky-600/10">
                      <PackageCheck className="h-6 w-6 text-sky-600 dark:text-sky-400" />
                    </div>
                    <div className="space-y-1">
                      <p className="text-sm font-semibold">
                        No replacement items
                      </p>
                      <p className="max-w-sm text-xs text-muted-foreground">
                        {editing
                          ? "This replacement delivery has no items left to edit."
                          : "Every replacement item on this return slip is already fully delivered."}
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="overflow-x-auto rounded-xl border">
                    <Table className="min-w-[980px]">
                      <TableHeader>
                        <TableRow className="bg-muted/40 hover:bg-muted/40">
                          <TableHead className="w-12" />
                          <TableHead>Item</TableHead>
                          <TableHead className="w-[90px] text-center">
                            Returned
                          </TableHead>
                          <TableHead className="w-[140px] text-center">
                            Replaced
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
                        {lines.map((line) => {
                          const item = itemOf(line)
                          const itemDetail = item?.delivery_item?.purchase_item
                            ?.item_detail
                          const name = itemDetail?.item?.name ?? "Item"
                          const unit = itemDetail?.item?.unit
                          const includedIndex = includedLines.findIndex(
                            (included) =>
                              included.returnItemID === line.returnItemID
                          )
                          const quantityError = lineError(includedIndex)
                          const warrantyErr = warrantyError(includedIndex)

                          return (
                            <TableRow
                              key={line.returnItemID}
                              className="align-top"
                              data-state={line.include ? "selected" : undefined}
                            >
                              <TableCell className="py-3 text-center">
                                <Checkbox
                                  checked={line.include}
                                  onCheckedChange={(checked) =>
                                    updateLine(line.returnItemID, {
                                      include: checked === true,
                                    })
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
                                        {name}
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
                                      {itemDetail?.description ?? "—"}
                                    </p>
                                  </div>
                                </div>
                              </TableCell>

                              <TableCell className="py-3 text-center font-mono text-sm text-muted-foreground tabular-nums">
                                {line.maxQuantity}
                              </TableCell>

                              <TableCell className="py-3">
                                <Input
                                  type="number"
                                  min={1}
                                  max={line.maxQuantity}
                                  disabled={!line.include}
                                  value={line.quantity}
                                  onChange={(event) => {
                                    setErrors(null)
                                    updateLine(line.returnItemID, {
                                      quantity: event.target.value,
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
                                <div className="flex items-center gap-1.5">
                                  <Input
                                    type="number"
                                    min={1}
                                    step={1}
                                    disabled={!line.include}
                                    value={line.warranty}
                                    onChange={(event) => {
                                      setErrors(null)
                                      updateLine(line.returnItemID, {
                                        warranty: Number(event.target.value),
                                      })
                                    }}
                                    aria-invalid={!!warrantyErr}
                                    className="w-[70px] text-center font-mono"
                                  />
                                  <Select
                                    value={line.warranty_unit}
                                    onValueChange={(value) => {
                                      setErrors(null)
                                      updateLine(line.returnItemID, {
                                        warranty_unit: value as WarrantyUnit,
                                      })
                                    }}
                                    disabled={!line.include}
                                  >
                                    <SelectTrigger
                                      className="w-[110px]"
                                      aria-invalid={!!warrantyErr}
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
                                {warrantyErr && (
                                  <p className="mt-1 text-xs text-destructive">
                                    {warrantyErr}
                                  </p>
                                )}
                              </TableCell>
                            </TableRow>
                          )
                        })}
                      </TableBody>
                    </Table>
                  </div>
                )}

              </div>
            </>
          )}
        </div>

        {/* ─── Footer ─── */}
        <DialogFooter className="shrink-0 border-t bg-muted/30 px-6 py-4">
          <Button
            variant="outline"
            onClick={() => close(false)}
            disabled={saving}
          >
            Cancel
          </Button>
          <Button
            onClick={submit}
            disabled={
              saving ||
              loading ||
              !canRender ||
              selectedCount === 0 ||
              hasInvalidQuantity ||
              hasInvalidWarranty
            }
            className="gap-2 bg-sky-600 text-white hover:bg-sky-700"
          >
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            <Truck className="h-4 w-4" />
            {saving
              ? "Saving..."
              : editing
                ? "Update Delivery"
                : "Record Delivery"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export default RecordReturnDeliveryFormDialog
