import { useMemo, useState } from "react"
import { useNavigate } from "react-router-dom"
import type { AxiosError } from "axios"
import { toast } from "sonner"
import type {
  CreateDeliveryRequest,
  PurchaseOrder,
} from "@/types/purchasing.type"
import { createDelivery } from "@/services/purchasing.service"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { Textarea } from "@/components/ui/textarea"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Building2,
  CalendarClock,
  CheckCircle2,
  Hash,
  Package,
  RotateCcw,
  Send,
  Truck,
  User,
  Wallet,
  X,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { format } from "date-fns"

interface CreateDeliveryFromPOProps {
  purchaseOrder: PurchaseOrder
}

interface DeliveryLineState {
  enabled: boolean
  quantity: string
  number_of_return: string
  reason: string
}

const toLocalDateTimeInput = (date: Date) => {
  const offset = date.getTimezoneOffset()
  const local = new Date(date.getTime() - offset * 60 * 1000)
  return local.toISOString().slice(0, 16)
}

const formatCurrency = (value: number | string | null | undefined) => {
  const num = Number(value)
  if (Number.isNaN(num)) return "₱0.00"
  return `₱${num.toLocaleString("en-PH", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`
}

const formatDate = (dateString?: string | null) => {
  if (!dateString) return "—"
  try {
    return format(new Date(dateString), "MMM d, yyyy")
  } catch {
    return dateString
  }
}

export function CreateDeliveryFromPO({
  purchaseOrder,
}: CreateDeliveryFromPOProps) {
  const navigate = useNavigate()
  const purchaseItems = purchaseOrder.purchase_items ?? []

  const initialLines = useMemo(() => {
    const map: Record<number, DeliveryLineState> = {}
    purchaseItems.forEach((item) => {
      map[item.id] = {
        enabled: true,
        quantity: item.quantity,
        number_of_return: "0",
        reason: "",
      }
    })
    return map
  }, [purchaseItems])

  const [deliveryPerson, setDeliveryPerson] = useState("")
  const [deliveryNumber, setDeliveryNumber] = useState(
    purchaseOrder.po_number
      ? `DR-${purchaseOrder.po_number.replace(/^PO-/, "")}`
      : ""
  )
  const [deliveredAt, setDeliveredAt] = useState(
    toLocalDateTimeInput(new Date())
  )
  const [lines, setLines] =
    useState<Record<number, DeliveryLineState>>(initialLines)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const updateLine = (id: number, patch: Partial<DeliveryLineState>) => {
    setLines((prev) => ({
      ...prev,
      [id]: { ...prev[id], ...patch },
    }))
  }

  const toggleLine = (id: number) => {
    setLines((prev) => ({
      ...prev,
      [id]: { ...prev[id], enabled: !prev[id].enabled },
    }))
  }
  const [errors, setErrors] = useState<Record<string, string[]> | null>(null)

  const enabledItems = purchaseItems.filter((i) => lines[i.id]?.enabled)
  const enabledCount = enabledItems.length

  const totalQuantity = enabledItems.reduce(
    (sum, item) => sum + (Number(lines[item.id]?.quantity) || 0),
    0
  )

  const totalValue = enabledItems.reduce(
    (sum, item) =>
      sum +
      (Number(lines[item.id]?.quantity) || 0) * (Number(item.unit_price) || 0),
    0
  )

  // Maps each purchase item id to its index inside the `delivery_items`
  // payload that the backend validates (matches the order used in handleSubmit).
  const payloadIndexById = useMemo(() => {
    const map: Record<number, number> = {}
    let idx = 0
    for (const item of purchaseItems) {
      if (lines[item.id]?.enabled) {
        map[item.id] = idx++
      }
    }
    return map
  }, [purchaseItems, lines])

  async function handleSubmit() {
    const deliveryItems: CreateDeliveryRequest["delivery_items"] = []

    for (const item of purchaseItems) {
      const line = lines[item.id]
      if (!line?.enabled) continue

      const qty = Number(line.quantity)
      const returned = Number(line.number_of_return) || 0

      deliveryItems.push({
        purchase_item_id: item.id,
        quantity: qty,
        number_of_return: returned,
        reason: returned > 0 ? line.reason.trim() : null,
      })
    }

    const payload: CreateDeliveryRequest = {
      purchase_order_id: purchaseOrder.id,
      delivery_person: deliveryPerson.trim(),
      delivery_number: deliveryNumber.trim(),
      delivered_at: deliveredAt ? new Date(deliveredAt).toISOString() : null,
      delivery_items: deliveryItems,
    }

    try {
      setIsSubmitting(true)

      const response = await createDelivery(payload)

      toast.success(response?.message ?? "Delivery created successfully.")

      navigate(-1)
    } catch (error) {
      const axiosError = error as AxiosError<{
        message?: string
        errors?: Record<string, string[]>
      }>

      if (axiosError.response && axiosError.response.status == 422) {
        setErrors(axiosError.response.data.errors ?? null)
      } else if (axiosError.response && axiosError.response.status >= 400) {
        toast.error(
          axiosError.response.data?.message ??
            "Failed to create delivery. Please try again."
        )
      } else {
        toast.error("Something went wrong. Please try again.")
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* ===================== HERO HEADER ===================== */}
      <div className="relative overflow-hidden rounded-2xl border bg-gradient-to-br from-blue-50 via-background to-background p-5 sm:p-6 dark:from-blue-950/40 dark:via-background dark:to-background">
        {/* soft blue glow */}
        <div
          aria-hidden
          className="pointer-events-none absolute -top-16 -right-16 h-48 w-48 rounded-full bg-blue-500/20 opacity-40 blur-3xl dark:bg-blue-500/30 dark:opacity-30"
        />

        {/* Top row: title (left) + badges (right) */}
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-blue-200/60 bg-blue-100/60 text-blue-600 dark:border-blue-900/50 dark:bg-blue-950/50 dark:text-blue-400">
              <Truck className="h-5 w-5" />
            </div>
            <div>
              <p className="text-[10px] font-medium tracking-[0.2em] text-muted-foreground uppercase">
                Create Delivery
              </p>
              <h1 className="mt-0.5 font-mono text-xl font-semibold tracking-tight sm:text-2xl">
                {purchaseOrder.po_number}
              </h1>
              <p className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground">
                <Building2 className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">
                  {purchaseOrder.supplier?.name ?? "Unknown supplier"}
                </span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:justify-end">
            <Badge
              variant="secondary"
              className="gap-1.5 rounded-full text-xs font-medium capitalize"
            >
              <CheckCircle2 className="h-3 w-3" />
              {purchaseOrder.status}
            </Badge>
            <Badge
              variant="outline"
              className="rounded-full text-xs font-medium capitalize"
            >
              <Wallet className="mr-1 h-3 w-3" />
              {purchaseOrder.mode_of_payment}
            </Badge>
            <Badge
              variant="outline"
              className="rounded-full text-xs font-medium"
            >
              <CalendarClock className="mr-1 h-3 w-3" />
              Due {formatDate(purchaseOrder.due_date)}
            </Badge>
          </div>
        </div>

        {/* Live summary strip — Items / Qty / Value */}
        <div className="relative mt-5 grid grid-cols-3 gap-px overflow-hidden rounded-xl border bg-border">
          <Stat
            label="Items to Deliver"
            value={String(enabledCount)}
            icon={Package}
          />
          <Stat
            label="Total Quantity"
            value={String(totalQuantity)}
            icon={Hash}
          />
          <Stat
            label="Estimated Value"
            value={formatCurrency(totalValue)}
            icon={Wallet}
            accent
          />
        </div>
      </div>

      {/* ===================== DELIVERY DETAILS ===================== */}
      <Card>
        <CardHeader className="border-b px-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="rounded-lg bg-blue-50 p-2 dark:bg-blue-950/40">
                <Package className="h-4 w-4 text-blue-600 dark:text-blue-400" />
              </div>
              <div>
                <CardTitle className="text-base font-semibold">
                  Delivery Details
                </CardTitle>
                <CardDescription>
                  Who is delivering and when the items arrived.
                </CardDescription>
              </div>
            </div>

            <Button
              type="button"
              onClick={handleSubmit}
              disabled={isSubmitting || enabledCount === 0}
              className="cursor-pointer gap-1.5 bg-blue-600 shadow-sm transition-all hover:bg-blue-700 hover:shadow-md active:scale-[0.98]"
            >
              {isSubmitting ? (
                <>
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                  Saving…
                </>
              ) : (
                <>
                  <Send className="h-4 w-4" />
                  Create Delivery
                </>
              )}
            </Button>
          </div>
        </CardHeader>

        <CardContent className="grid grid-cols-1 gap-4 p-6 md:grid-cols-3">
          <div className="space-y-2">
            <Label
              htmlFor="delivery_person"
              className="flex items-center gap-2"
            >
              <User className="h-3.5 w-3.5 text-muted-foreground" />
              Delivery Person
            </Label>
            <Input
              id="delivery_person"
              placeholder="e.g. Juan Dela Cruz"
              value={deliveryPerson}
              onChange={(e) => setDeliveryPerson(e.target.value)}
              disabled={isSubmitting}
            />
            {errors?.delivery_person && (
              <p className="text-[12px] text-red-400">
                {errors?.delivery_person}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label
              htmlFor="delivery_number"
              className="flex items-center gap-2"
            >
              <Hash className="h-3.5 w-3.5 text-muted-foreground" />
              Delivery Number
            </Label>
            <Input
              id="delivery_number"
              placeholder="e.g. DR-2026-0001"
              value={deliveryNumber}
              onChange={(e) => setDeliveryNumber(e.target.value)}
              disabled={isSubmitting}
            />
            {errors?.delivery_number && (
              <p className="text-[12px] text-red-400">
                {errors?.delivery_number}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="delivered_at" className="flex items-center gap-2">
              <CalendarClock className="h-3.5 w-3.5 text-muted-foreground" />
              Delivered At
            </Label>
            <Input
              id="delivered_at"
              type="datetime-local"
              value={deliveredAt}
              onChange={(e) => setDeliveredAt(e.target.value)}
              disabled={isSubmitting}
            />
            {errors?.delivered_at && (
              <p className="text-[12px] text-red-400">{errors?.delivered_at}</p>
            )}
          </div>
        </CardContent>
      </Card>

      {/* ===================== ITEMS ===================== */}
      <Card>
        <CardHeader className="border-b px-6">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="rounded-lg bg-blue-50 p-2 dark:bg-blue-950/40">
                <Package className="h-4 w-4 text-blue-600 dark:text-blue-400" />
              </div>
              <div>
                <CardTitle className="text-base font-semibold">
                  Delivery Items
                </CardTitle>
                <CardDescription>
                  Set the quantity you received and report any returns.
                </CardDescription>
              </div>
            </div>

            <Badge variant="outline" className="shrink-0">
              {enabledCount} of {purchaseItems.length} selected
            </Badge>
          </div>
        </CardHeader>

        <CardContent className="space-y-4 p-6">
          {errors?.delivery_items && (
            <p className="text-[12px] text-red-400">{errors.delivery_items}</p>
          )}

          {purchaseItems.length === 0 && (
            <div className="rounded-lg border-2 border-dashed py-10 text-center text-sm text-muted-foreground">
              This purchase order has no items.
            </div>
          )}

          {purchaseItems.map((item) => {
            const line = lines[item.id]
            if (!line) return null

            const itemName = item.item_detail?.item?.name ?? "Unknown Item"
            const description = item.item_detail?.description ?? ""
            const unit = item.item_detail?.item?.unit ?? ""
            const orderedQty = Number(item.quantity)
            const unitPrice = Number(item.unit_price)
            const returned = Number(line.number_of_return) || 0
            const disabled = !line.enabled
            const showReason = returned > 0

            const payloadIndex = payloadIndexById[item.id]
            const itemErrors =
              payloadIndex !== undefined
                ? {
                    purchase_item_id:
                      errors?.[
                        `delivery_items.${payloadIndex}.purchase_item_id`
                      ],
                    quantity:
                      errors?.[`delivery_items.${payloadIndex}.quantity`],
                    number_of_return:
                      errors?.[
                        `delivery_items.${payloadIndex}.number_of_return`
                      ],
                    reason: errors?.[`delivery_items.${payloadIndex}.reason`],
                  }
                : null

            return (
              <div
                key={item.id}
                className={cn(
                  "rounded-xl border p-4 transition-all",
                  disabled
                    ? "bg-muted/30 opacity-60"
                    : "bg-card hover:border-blue-200 hover:shadow-sm dark:hover:border-blue-900/50"
                )}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <Checkbox
                      checked={line.enabled}
                      onCheckedChange={() => toggleLine(item.id)}
                      disabled={isSubmitting}
                      className="mt-1 cursor-pointer"
                      aria-label={`Include ${itemName}`}
                    />

                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h4 className="text-sm font-semibold">{itemName}</h4>
                        {unit && (
                          <Badge
                            variant="outline"
                            className="text-[10px] uppercase"
                          >
                            {unit}
                          </Badge>
                        )}
                      </div>
                      {description && (
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          {description}
                        </p>
                      )}
                      {itemErrors?.purchase_item_id && (
                        <p className="mt-1 text-[12px] text-red-400">
                          {itemErrors.purchase_item_id}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-4 text-right">
                    <div>
                      <p className="text-[10px] tracking-wide text-muted-foreground uppercase">
                        Ordered
                      </p>
                      <p className="text-sm font-semibold">
                        {orderedQty} {unit}
                      </p>
                    </div>
                    <Separator orientation="vertical" className="h-8" />
                    <div>
                      <p className="text-[10px] tracking-wide text-muted-foreground uppercase">
                        Unit Price
                      </p>
                      <p className="text-sm font-semibold">
                        {formatCurrency(unitPrice)}
                      </p>
                    </div>
                  </div>
                </div>

                <div
                  className={cn(
                    "mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2",
                    showReason ? "lg:grid-cols-3" : "lg:grid-cols-2"
                  )}
                >
                  <div className="space-y-1.5">
                    <Label
                      htmlFor={`qty-${item.id}`}
                      className="flex items-center gap-1.5 text-xs font-medium"
                    >
                      <Package className="h-3 w-3 text-blue-600" />
                      Quantity Delivered
                    </Label>
                    <Input
                      id={`qty-${item.id}`}
                      type="number"
                      min={0}
                      max={orderedQty}
                      step="1"
                      value={line.quantity}
                      onChange={(e) =>
                        updateLine(item.id, { quantity: e.target.value })
                      }
                      disabled={disabled || isSubmitting}
                      className="h-9"
                    />
                    {itemErrors?.quantity && (
                      <p className="text-[12px] text-red-400">
                        {itemErrors.quantity}
                      </p>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <Label
                      htmlFor={`return-${item.id}`}
                      className="flex items-center gap-1.5 text-xs font-medium"
                    >
                      <RotateCcw className="h-3 w-3 text-amber-600" />
                      Number of Returns
                    </Label>
                    <Input
                      id={`return-${item.id}`}
                      type="number"
                      min={0}
                      max={Number(line.quantity) || 0}
                      step="1"
                      value={line.number_of_return}
                      onChange={(e) =>
                        updateLine(item.id, {
                          number_of_return: e.target.value,
                        })
                      }
                      disabled={disabled || isSubmitting}
                      className="h-9"
                    />
                    {itemErrors?.number_of_return && (
                      <p className="text-[12px] text-red-400">
                        {itemErrors.number_of_return}
                      </p>
                    )}
                  </div>

                  {showReason && (
                    <div className="space-y-1.5 sm:col-span-2 lg:col-span-1">
                      <Label
                        htmlFor={`reason-${item.id}`}
                        className="flex items-center gap-1.5 text-xs font-medium"
                      >
                        <X className="h-3 w-3 text-destructive" />
                        Return Reason
                        <span className="text-destructive">*</span>
                      </Label>
                      <Textarea
                        id={`reason-${item.id}`}
                        placeholder="Why are these items being returned?"
                        value={line.reason}
                        onChange={(e) =>
                          updateLine(item.id, { reason: e.target.value })
                        }
                        disabled={disabled || isSubmitting}
                        rows={2}
                        className="min-h-9 resize-none"
                      />
                      {itemErrors?.reason && (
                        <p className="text-[12px] text-red-400">
                          {itemErrors.reason}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )
          })}
        </CardContent>
      </Card>
    </div>
  )
}

function Stat({
  label,
  value,
  icon: Icon,
  accent = false,
}: {
  label: string
  value: string
  icon: React.ComponentType<{ className?: string }>
  accent?: boolean
}) {
  return (
    <div className="bg-background p-3">
      <div className="mb-1 flex items-center gap-1.5 text-[10px] font-medium tracking-wider text-muted-foreground uppercase">
        <Icon className="h-3 w-3" />
        {label}
      </div>
      <p
        className={cn(
          "truncate text-sm font-semibold tabular-nums",
          accent && "text-primary"
        )}
      >
        {value}
      </p>
    </div>
  )
}
