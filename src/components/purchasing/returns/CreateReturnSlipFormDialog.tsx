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
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectSeparator,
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
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogMedia,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import {
  Building2,
  CalendarIcon,
  Download,
  FileText,
  Loader2,
  Package,
  RotateCcw,
  ShieldCheck,
  Truck,
} from "lucide-react"
import { toast } from "sonner"
import type { AxiosError } from "axios"
import { useRevalidator } from "react-router-dom"
import type { CreateReturnSlipRequest, Delivery } from "@/types/purchasing.type"
import {
  createReturnSlip,
  createReturnSlipIndex,
  downloadReturnSlipPdf,
} from "@/services/purchasing.service"

interface Props {
  deliveryId: string
  open: boolean
  onOpenChange: (open: boolean) => void
}

// Common reasons offered for a returned item. Selecting "Other" reveals a
// free-text input so staff can describe a reason not covered by the presets.
const OTHER_REASON = "other"

const RETURN_REASON_OPTIONS = [
  "Damaged on delivery",
  "Defective / poor quality",
  "Wrong item delivered",
  "Expired or near expiry",
  "Not as ordered / specified",
]

// Request item + UI-only `include` flag for the checkbox column and
// `reasonOption` for the preset/custom reason selector.
type FormReturnItem = CreateReturnSlipRequest["return_items"][number] & {
  include: boolean
  reasonOption: string | null
}

type FormState = Omit<CreateReturnSlipRequest, "return_items"> & {
  return_items: FormReturnItem[]
}

export function CreateReturnSlipFormDialog({
  deliveryId,
  open,
  onOpenChange,
}: Props) {
  const [delivery, setDelivery] = useState<Delivery | null>(null)
  const [data, setData] = useState<FormState | null>(null)
  const [errors, setErrors] = useState<Record<string, string[]> | null>(null)
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [createdSlip, setCreatedSlip] = useState<{
    id: string
    return_number: string
  } | null>(null)
  const [pdfPromptOpen, setPdfPromptOpen] = useState(false)
  const [downloadingPdf, setDownloadingPdf] = useState(false)
  const revalidator = useRevalidator()

  useEffect(() => {
    if (!open) return

    let cancelled = false

    async function getDelivery() {
      setLoading(true)
      setDelivery(null)
      setData(null)
      setErrors(null)

      try {
        const response = await createReturnSlipIndex(deliveryId)
        if (cancelled) return

        const loaded = response.data as Delivery
        setDelivery(loaded)
        setData({
          delivery_id: loaded.id,
          returned_at: nowLocalDateTimeInput(),
          note: "",
          return_items: (loaded.delivery_items ?? []).map((item) => ({
            delivery_item_id: item.id,
            quantity: 1,
            reason: "",
            reasonOption: null,
            resolution: "replace",
            include: true,
          })),
        })
      } catch (error) {
        if (cancelled) return
        console.error(error)
        toast.error("Unable to load this delivery.")
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    getDelivery()

    return () => {
      cancelled = true
    }
  }, [open, deliveryId])

  const included = data?.return_items.filter((item) => item.include) ?? []

  const returnedAtError =
    errors?.returned_at ??
    (isFutureDateTimeInput(data?.returned_at)
      ? ["Returned at cannot be in the future."]
      : isBeforeDeliveryWindowInput(data?.returned_at)
        ? ["Returned at cannot be earlier than yesterday."]
        : undefined)

  const deliveryLabel =
    delivery?.delivery_number ||
    (delivery &&
    delivery.delivery_source === "in_house" &&
    delivery.rider
      ? [delivery.rider.f_name, delivery.rider.l_name]
          .filter(Boolean)
          .join(" ")
      : `DR #${deliveryId.slice(0, 8)}`)

  const getSupplierName = (d: Delivery | null | undefined): string => {
    if (!d) return "—"
    if (d.purchase_order?.supplier) return d.purchase_order.supplier.name
    if (d.origin_return_slip?.delivery)
      return getSupplierName(d.origin_return_slip.delivery)
    return "—"
  }

  const findDeliveryItem = (id: string) =>
    delivery?.delivery_items?.find((entry) => entry.id === id)

  const remainingFor = (deliveryItemId: string) => {
    const item = findDeliveryItem(deliveryItemId)
    if (!item) return 0
    return Math.max(Number(item.quantity) - Number(item.quantity_returned), 0)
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

  const submit = async () => {
    if (!data || !delivery) return

    const localErrors: Record<string, string[]> = {}

    if (!data.returned_at) {
      localErrors.returned_at = ["Returned at is required."]
    } else if (isFutureDateTimeInput(data.returned_at)) {
      localErrors.returned_at = ["Returned at cannot be in the future."]
    } else if (isBeforeDeliveryWindowInput(data.returned_at)) {
      localErrors.returned_at = ["Returned at cannot be earlier than yesterday."]
    }

    if (!included.length) {
      localErrors.return_items = ["Select at least one item to return."]
    }

    data.return_items.forEach((item, index) => {
      if (!item.include) return
      const max = remainingFor(item.delivery_item_id)
      if (item.quantity < 1 || item.quantity > max) {
        localErrors[`return_items.${index}.quantity`] = [
          "Enter a valid quantity within the remaining returnable amount.",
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

    const payload: CreateReturnSlipRequest = {
      delivery_id: data.delivery_id,
      returned_at: data.returned_at,
      note: data.note,
      return_items: data.return_items
        .filter((item) => item.include)
        .map((item) => ({
          delivery_item_id: item.delivery_item_id,
          quantity: item.quantity,
          reason: item.reason.trim(),
          resolution: item.resolution,
        })),
    }

    setSaving(true)
    try {
      const response = await createReturnSlip(payload)
      toast.success(response?.message ?? "Return slip created.")
      revalidator.revalidate()
      onOpenChange(false)

      const slip = response?.data as
        | { id?: string; return_number?: string }
        | undefined

      if (slip?.id) {
        setCreatedSlip({
          id: slip.id,
          return_number: slip.return_number ?? "return slip",
        })
        setPdfPromptOpen(true)
      }
    } catch (error) {
      const axiosError = error as AxiosError<{
        errors?: Record<string, string[]>
        message?: string
      }>
      if (axiosError.response?.status === 422)
        setErrors(axiosError.response.data?.errors ?? null)
      else
        toast.error(
          axiosError.response?.data?.message ?? "Unable to create return slip."
        )
    } finally {
      setSaving(false)
    }
  }

  const downloadCreatedSlipPdf = async () => {
    if (!createdSlip) return

    setDownloadingPdf(true)
    try {
      await downloadReturnSlipPdf(createdSlip.id, createdSlip.return_number)
      toast.success("Return slip PDF downloaded.")
      setPdfPromptOpen(false)
      setCreatedSlip(null)
    } catch {
      toast.error("Unable to download the return slip PDF. Please try again.")
    } finally {
      setDownloadingPdf(false)
    }
  }

  const canRenderForm = !!data && !!delivery
  const hasReturnableItems = (data?.return_items.length ?? 0) > 0

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="flex max-h-[90vh] flex-col gap-0 overflow-hidden p-0 sm:max-w-6xl">
          {/* ─── Header ─── */}
          <DialogHeader className="relative shrink-0 border-b bg-gradient-to-b from-muted/60 to-muted/20 px-6 py-5 text-left">
            <div className="flex items-start gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-primary/10">
                <RotateCcw className="h-5 w-5 text-primary" />
              </div>
              <div className="min-w-0">
                <DialogTitle>Create Return Slip</DialogTitle>
                <DialogDescription className="mt-1">
                  Return items from delivery {deliveryLabel}.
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
                    {getSupplierName(delivery)}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3 rounded-md border bg-background/70 px-3 py-2">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-primary/10">
                  <Truck className="h-4 w-4 text-primary" />
                </div>
                <div className="min-w-0">
                  <p className="text-[10px] font-medium tracking-wider text-muted-foreground uppercase">
                    Delivery
                  </p>
                  <p className="truncate font-mono text-sm font-semibold">
                    {deliveryLabel}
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
                  Loading delivery…
                </p>
              </div>
            )}

            {!loading && !canRenderForm && (
              <div className="flex flex-col items-center justify-center gap-3 py-16 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted">
                  <Truck className="h-6 w-6 text-muted-foreground" />
                </div>
                <div className="space-y-1">
                  <p className="text-sm font-semibold">
                    Unable to load delivery
                  </p>
                  <p className="max-w-sm text-xs text-muted-foreground">
                    Please close this dialog and try again.
                  </p>
                </div>
              </div>
            )}

            {!loading && canRenderForm && data && (
              <>
                {!hasReturnableItems ? (
                  <div className="flex flex-col items-center justify-center gap-3 py-16 text-center">
                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted">
                      <Package className="h-6 w-6 text-muted-foreground" />
                    </div>
                    <div className="space-y-1">
                      <p className="text-sm font-semibold">
                        Nothing left to return
                      </p>
                      <p className="max-w-sm text-xs text-muted-foreground">
                        Every item in this delivery has already been fully
                        returned or is past its warranty period.
                      </p>
                    </div>
                  </div>
                ) : (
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
                          value={toLocalDateTimeInput(data.returned_at)}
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
                          Returnable Items
                        </p>
                        <Badge
                          variant="secondary"
                          className="h-5 px-2 text-[10px] font-medium"
                        >
                          {included.length} of {data.return_items.length}{" "}
                          selected
                        </Badge>
                      </div>

                      <div className="overflow-x-auto rounded-xl border">
                        <Table className="min-w-[1060px]">
                          <TableHeader>
                            <TableRow className="bg-muted/40 hover:bg-muted/40">
                              <TableHead className="w-[80px] text-center">
                                Include
                              </TableHead>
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
                              <TableHead className="w-[240px]">
                                Reason
                              </TableHead>
                              <TableHead className="w-[180px]">
                                Resolution
                              </TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {data.return_items.map((item, index) => {
                              const deliveryItem = findDeliveryItem(
                                item.delivery_item_id
                              )
                              const itemName =
                                deliveryItem?.purchase_item?.item_detail?.item
                                  ?.name ?? "Item"
                              const unit =
                                deliveryItem?.purchase_item?.item_detail?.item
                                  ?.unit
                              const remaining = remainingFor(
                                item.delivery_item_id
                              )
                              const quantityError = fieldError(
                                index,
                                "quantity"
                              )
                              const reasonError = fieldError(index, "reason")
                              const resolutionError = fieldError(
                                index,
                                "resolution"
                              )

                              return (
                                <TableRow
                                  key={item.delivery_item_id}
                                  className="align-top"
                                  data-state={
                                    item.include ? "selected" : undefined
                                  }
                                >
                                  <TableCell className="py-3 text-center">
                                    <Checkbox
                                      checked={item.include}
                                      onCheckedChange={(checked) =>
                                        updateItem(index, {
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
                                            {itemName}
                                          </p>
                                          {unit && (
                                            <Badge
                                              variant="secondary"
                                              className="h-5 bg-primary/10 px-1.5 text-[10px] font-medium text-primary dark:bg-primary dark:text-primary-foreground"
                                            >
                                              {unit}
                                            </Badge>
                                          )}
                                        </div>
                                        <p className="mt-0.5 text-xs text-muted-foreground">
                                          {deliveryItem?.purchase_item
                                            ?.item_detail?.description ?? "—"}
                                        </p>
                                        {deliveryItem?.warranty_expires_at && (
                                          <p className="mt-0.5 flex items-center gap-1 text-[11px] text-muted-foreground">
                                            <ShieldCheck className="h-3 w-3 text-primary" />
                                            Warranty until{" "}
                                            {new Date(
                                              deliveryItem.warranty_expires_at
                                            ).toLocaleDateString(undefined, {
                                              year: "numeric",
                                              month: "short",
                                              day: "numeric",
                                            })}
                                          </p>
                                        )}
                                      </div>
                                    </div>
                                  </TableCell>

                                  <TableCell className="py-3 text-center font-mono text-sm text-muted-foreground tabular-nums">
                                    {deliveryItem?.quantity ?? 0}
                                  </TableCell>

                                  <TableCell className="py-3 text-center font-mono text-sm font-semibold text-primary tabular-nums">
                                    {remaining}
                                  </TableCell>

                                  <TableCell className="py-3">
                                    <Input
                                      type="number"
                                      min={1}
                                      max={remaining}
                                      disabled={!item.include}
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
                                    <Select
                                      value={item.reasonOption}
                                      onValueChange={(value) => {
                                        setErrors(null)
                                        if (value == null) {
                                          updateItem(index, {
                                            reasonOption: null,
                                            reason: "",
                                          })
                                        } else if (value === OTHER_REASON) {
                                          updateItem(index, {
                                            reasonOption: OTHER_REASON,
                                            reason: "",
                                          })
                                        } else {
                                          updateItem(index, {
                                            reasonOption: value,
                                            reason: value,
                                          })
                                        }
                                      }}
                                      disabled={!item.include}
                                    >
                                      <SelectTrigger
                                        className="w-full"
                                        aria-invalid={!!reasonError}
                                      >
                                        <SelectValue placeholder="Select reason" />
                                      </SelectTrigger>
                                      <SelectContent>
                                        {RETURN_REASON_OPTIONS.map((option) => (
                                          <SelectItem
                                            key={option}
                                            value={option}
                                          >
                                            {option}
                                          </SelectItem>
                                        ))}
                                        <SelectSeparator />
                                        <SelectItem value={OTHER_REASON}>
                                          Other
                                        </SelectItem>
                                      </SelectContent>
                                    </Select>

                                    {item.reasonOption === OTHER_REASON && (
                                      <Input
                                        disabled={!item.include}
                                        value={item.reason}
                                        onChange={(event) => {
                                          setErrors(null)
                                          updateItem(index, {
                                            reason: event.target.value,
                                          })
                                        }}
                                        placeholder="Describe the reason"
                                        aria-invalid={!!reasonError}
                                        className="mt-2"
                                      />
                                    )}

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
                                      disabled={!item.include}
                                    >
                                      <SelectTrigger
                                        aria-invalid={!!resolutionError}
                                      >
                                        <SelectValue>
                                          {(value) => (
                                            <span
                                              className={
                                                value
                                                  ? undefined
                                                  : "text-muted-foreground"
                                              }
                                            >
                                              {value
                                                ? String(value)
                                                    .charAt(0)
                                                    .toUpperCase() +
                                                  String(value).slice(1)
                                                : "Select resolution"}
                                            </span>
                                          )}
                                        </SelectValue>
                                      </SelectTrigger>
                                      <SelectContent>
                                        <SelectItem value="replace">
                                          Replace
                                        </SelectItem>
                                        <SelectItem value="refund">
                                          Refund
                                        </SelectItem>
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
              </>
            )}
          </div>

          {/* ─── Footer ─── */}
          <DialogFooter className="shrink-0 border-t bg-muted/30 px-6">
            <Button
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={saving}
            >
              Cancel
            </Button>
            <Button
              onClick={submit}
              disabled={
                saving || loading || !canRenderForm || !hasReturnableItems
              }
              className="gap-2"
            >
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              {saving ? "Creating..." : "Create Return Slip"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog
        open={pdfPromptOpen}
        onOpenChange={(nextOpen) => {
          setPdfPromptOpen(nextOpen)
          if (!nextOpen) setCreatedSlip(null)
        }}
      >
        <AlertDialogContent className="max-w-md">
          <AlertDialogHeader>
            <AlertDialogMedia className="bg-primary/10">
              <FileText className="h-5 w-5 text-primary" />
            </AlertDialogMedia>
            <AlertDialogTitle>Return slip created</AlertDialogTitle>
            <AlertDialogDescription>
              Return slip{" "}
              <span className="font-medium text-foreground">
                {createdSlip?.return_number}
              </span>{" "}
              has been recorded successfully. Would you like to download a PDF
              copy for your records?
            </AlertDialogDescription>
          </AlertDialogHeader>

          <AlertDialogFooter className="flex-row gap-2 sm:flex-row">
            <AlertDialogCancel
              className="mt-0 flex-1"
              disabled={downloadingPdf}
            >
              Not now
            </AlertDialogCancel>
            <AlertDialogAction
              className="flex-1 gap-2"
              disabled={downloadingPdf}
              onClick={downloadCreatedSlipPdf}
            >
              {downloadingPdf ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Download className="h-4 w-4" />
              )}
              {downloadingPdf ? "Preparing PDF…" : "Download PDF"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}

export default CreateReturnSlipFormDialog
