import { useState, useEffect, useMemo } from "react"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Checkbox } from "@/components/ui/checkbox"
import { Separator } from "@/components/ui/separator"
import {
  Trash2,
  Save,
  RefreshCw,
  XCircle,
  X,
  ChevronDown,
  ChevronUp,
  User,
  Users,
  Building2,
  UserCog,
  Phone,
  Mail,
  Percent,
  CreditCard,
  Calendar,
  Truck,
  Wallet,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { isDiscreteUnit, quantityError } from "@/lib/quantity"
import { toast } from "sonner"
import type {
  PurchaseOrder,
  UpdatePurchaseOrderRequest,
} from "@/types/purchasing.type"
import { updatePO } from "@/services/purchasing.service"
import { useParams } from "react-router-dom"
import type { AxiosError } from "axios"

interface EditPurchaseOrderProps {
  purchaseOrder: PurchaseOrder
  className?: string
  onDirtyChange?: React.Dispatch<React.SetStateAction<boolean>>
}

interface QuantityBreakdown {
  requests: Record<number, number>
  unattached: number
}

interface RequestorInfo {
  id: string
  name: string
  contact_number: string
}

type Accent = "primary" | "blue" | "emerald" | "violet"

const ACCENT_STYLES: Record<Accent, { icon: string; avatar: string }> = {
  primary: {
    icon: "bg-primary/10 text-primary ring-primary/20",
    avatar:
      "bg-gradient-to-br from-primary/25 to-primary/5 text-primary ring-primary/20",
  },
  blue: {
    icon: "bg-blue-500/10 text-blue-600 ring-blue-500/20 dark:text-blue-400",
    avatar:
      "bg-gradient-to-br from-blue-500/25 to-blue-500/5 text-blue-600 ring-blue-500/20 dark:text-blue-400",
  },
  emerald: {
    icon: "bg-emerald-500/10 text-emerald-600 ring-emerald-500/20 dark:text-emerald-400",
    avatar:
      "bg-gradient-to-br from-emerald-500/25 to-emerald-500/5 text-emerald-600 ring-emerald-500/20 dark:text-emerald-400",
  },
  violet: {
    icon: "bg-violet-500/10 text-violet-600 ring-violet-500/20 dark:text-violet-400",
    avatar:
      "bg-gradient-to-br from-violet-500/25 to-violet-500/5 text-violet-600 ring-violet-500/20 dark:text-violet-400",
  },
}

function MetaCard({
  icon: Icon,
  label,
  accent = "primary",
  badge,
  children,
  className,
}: {
  icon: React.ComponentType<{ className?: string }>
  label: string
  accent?: Accent
  badge?: React.ReactNode
  children: React.ReactNode
  className?: string
}) {
  return (
    <div
      className={cn(
        "relative flex flex-col overflow-hidden rounded-lg border bg-card p-3 shadow-xs transition-colors hover:border-foreground/20",
        className
      )}
    >
      <div className="mb-2 flex items-center gap-2">
        <span
          className={cn(
            "flex h-6 w-6 shrink-0 items-center justify-center rounded-md ring-1",
            ACCENT_STYLES[accent].icon
          )}
        >
          <Icon className="h-3.5 w-3.5" />
        </span>
        <span className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
          {label}
        </span>
        {badge != null && (
          <span className="ml-auto rounded-full bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground tabular-nums">
            {badge}
          </span>
        )}
      </div>
      <div className="flex-1">{children}</div>
    </div>
  )
}

function buildBreakdownFromPO(
  po: PurchaseOrder
): Record<number, QuantityBreakdown> {
  const result: Record<number, QuantityBreakdown> = {}

  for (const item of po.purchase_items ?? []) {
    const requests: Record<number, number> = {}
    let requestSum = 0

    for (const ri of item.request_items ?? []) {
      const pivotQty = Number(
        (ri as unknown as { pivot?: { quantity?: number | string } }).pivot
          ?.quantity ?? 0
      )
      requests[ri.id] = pivotQty
      requestSum += pivotQty
    }

    const total = Number(item.quantity) || 0
    const unattached = Math.max(0, total - requestSum)

    result[item.id] = { requests, unattached }
  }

  return result
}

/** Build the original form shape from a PO — used for dirty-checking and reset. */
function buildOriginalForm(po: PurchaseOrder): UpdatePurchaseOrderRequest {
  const items = (po?.purchase_items ?? []).map((item) => ({
    id: item.id,
    item_detail_id: item.item_detail_id,
    quantity: Number(item?.quantity) || 0,
    unit_price: Number(item?.unit_price) || 0,
    total: Number(item?.total) || 0,
    rejected: false,
    rejected_reason: "",
    request_items: (item?.request_items ?? []).map((ri) => ({
      id: ri.id,
      quantity: Number(
        (ri as unknown as { pivot?: { quantity?: number | string } }).pivot
          ?.quantity ?? 0
      ),
    })),
  }))

  return {
    supplier_id: po.supplier_id,
    sub_total: Number(po.sub_total) || 0,
    total: Number(po.total) || 0,
    tax_percentage: Number(po.tax_percentage) || 0,
    tax_amount: Number(po.tax_amount) || 0,
    shipping_charge: Number(po.shipping_charge) || 0,
    payment_method:
      po.payment_method as UpdatePurchaseOrderRequest["payment_method"],
    payment_terms:
      po.payment_terms as UpdatePurchaseOrderRequest["payment_terms"],
    needed_at: po.needed_at ? po.needed_at.split("T")[0] : "",
    purchase_items: items,
  }
}

export function PurchaseOrderUpdateForm({
  purchaseOrder,
  className,
  onDirtyChange,
}: EditPurchaseOrderProps) {
  const [PO, setPO] = useState<PurchaseOrder>(purchaseOrder)

  const [quantityBreakdown, setQuantityBreakdown] = useState<
    Record<number, QuantityBreakdown>
  >(() => buildBreakdownFromPO(purchaseOrder))

  const originalForm = useMemo<UpdatePurchaseOrderRequest>(
    () => buildOriginalForm(PO),
    [PO]
  )

  const [formData, setFormData] = useState<UpdatePurchaseOrderRequest>(
    () => originalForm
  )

  const [showAllRequestors, setShowAllRequestors] = useState(false)

  // ── Dirty check — request_items compared by id + quantity ──
  const hasChanges = useMemo(() => {
    const eps = 0.001
    const approxEqual = (a: number, b: number) => Math.abs(a - b) < eps

    if (!approxEqual(formData.sub_total, originalForm.sub_total)) return true
    if (!approxEqual(formData.total, originalForm.total)) return true
    if (!approxEqual(formData.tax_amount, originalForm.tax_amount)) return true
    if (!approxEqual(formData.tax_percentage, originalForm.tax_percentage))
      return true

    if (formData.supplier_id !== originalForm.supplier_id) return true
    if (formData.payment_method !== originalForm.payment_method) return true
    if (formData.payment_terms !== originalForm.payment_terms) return true
    if (formData.needed_at !== originalForm.needed_at) return true
    if (
      !approxEqual(
        formData.shipping_charge ?? 0,
        originalForm.shipping_charge ?? 0
      )
    )
      return true

    if (formData.purchase_items.length !== originalForm.purchase_items.length)
      return true

    for (let i = 0; i < formData.purchase_items.length; i++) {
      const fItem = formData.purchase_items[i]
      const oItem = originalForm.purchase_items[i]

      if (fItem.id !== oItem.id) return true
      if (fItem.quantity !== oItem.quantity) return true
      if (fItem.item_detail_id !== oItem.item_detail_id) return true
      if (!approxEqual(fItem.unit_price, oItem.unit_price)) return true
      if (!approxEqual(fItem.total, oItem.total)) return true
      if (fItem.rejected !== oItem.rejected) return true
      if (fItem.rejected_reason !== oItem.rejected_reason) return true

      // Compare request_items by id + quantity (order-independent).
      const fRequests = [...(fItem.request_items ?? [])].sort(
        (a, b) => a.id - b.id
      )
      const oRequests = [...(oItem.request_items ?? [])].sort(
        (a, b) => a.id - b.id
      )

      if (fRequests.length !== oRequests.length) return true

      for (let j = 0; j < fRequests.length; j++) {
        if (fRequests[j].id !== oRequests[j].id) return true
        if (!approxEqual(fRequests[j].quantity, oRequests[j].quantity))
          return true
      }
    }

    return false
  }, [formData, originalForm])

  useEffect(() => {
    onDirtyChange?.(hasChanges)
  }, [hasChanges, onDirtyChange])

  // Sync purchase_item.quantity from the breakdown (requests + unattached)
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setFormData((prev) => {
      let changed = false
      const newItems = prev.purchase_items.map((item) => {
        const bd = quantityBreakdown[item.id]
        if (!bd) return item

        const requestSum = Object.values(bd.requests).reduce((a, b) => a + b, 0)
        const newQty = requestSum + bd.unattached

        // Keep request_items in sync with the breakdown's `requests` map.
        const newRequestItems = Object.entries(bd.requests).map(
          ([riId, qty]) => ({
            id: Number(riId),
            quantity: qty,
          })
        )

        const requestsChanged =
          JSON.stringify([...newRequestItems].sort((a, b) => a.id - b.id)) !==
          JSON.stringify(
            [...(item.request_items ?? [])].sort((a, b) => a.id - b.id)
          )

        if (newQty !== item.quantity || requestsChanged) {
          changed = true
          return {
            ...item,
            quantity: newQty,
            request_items: newRequestItems,
          }
        }
        return item
      })

      return changed ? { ...prev, purchase_items: newItems } : prev
    })
  }, [quantityBreakdown])

  // Recompute totals
  useEffect(() => {
    const items = formData.purchase_items || []
    const subTotal = items.reduce(
      (sum, it) => sum + (it.rejected ? 0 : it.unit_price * it.quantity),
      0
    )
    const taxAmount = subTotal * (formData.tax_percentage / 100)
    const total = subTotal + taxAmount + (formData.shipping_charge ?? 0)
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setFormData((prev) => ({
      ...prev,
      sub_total: subTotal,
      tax_amount: taxAmount,
      total,
    }))
  }, [formData.purchase_items, formData.tax_percentage, formData.shipping_charge])

  const updateHeader = (field: keyof UpdatePurchaseOrderRequest, value: string | number | null) =>
    setFormData((prev) => ({ ...prev, [field]: value }))

  const updateItem = (
    index: number,
    field: keyof UpdatePurchaseOrderRequest["purchase_items"][0],
    value: string | number
  ) => {
    setFormData((prev) => {
      const newItems = [...prev.purchase_items]
      newItems[index] = { ...newItems[index], [field]: value }
      return { ...prev, purchase_items: newItems }
    })
  }

  const handleRequestQtyChange = (
    purchaseItemId: number,
    requestItemId: number,
    raw: string
  ) => {
    const num = parseFloat(raw)
    const safe = Number.isNaN(num) || num < 0 ? 0 : num

    setQuantityBreakdown((prev) => {
      const current = prev[purchaseItemId] ?? {
        requests: {},
        unattached: 0,
      }
      return {
        ...prev,
        [purchaseItemId]: {
          ...current,
          requests: { ...current.requests, [requestItemId]: safe },
        },
      }
    })
  }

  const handleUnattachedQtyChange = (purchaseItemId: number, raw: string) => {
    const num = parseFloat(raw)
    const safe = Number.isNaN(num) || num < 0 ? 0 : num

    setQuantityBreakdown((prev) => {
      const current = prev[purchaseItemId] ?? {
        requests: {},
        unattached: 0,
      }
      return {
        ...prev,
        [purchaseItemId]: { ...current, unattached: safe },
      }
    })
  }

  const removeItem = (id: number) => {
    if (formData.purchase_items.length === 1) {
      toast.error(
        "Cannot remove the only remaining item. The purchase order must have at least one item."
      )
      return
    }
    setFormData((prev) => ({
      ...prev,
      purchase_items: prev.purchase_items.filter((item) => item.id !== id),
    }))
    setQuantityBreakdown((prev) => {
      const next = { ...prev }
      delete next[id]
      return next
    })
    toast.info("Item removed from purchase order.")
  }

  const toggleReject = (index: number) => {
    const currentItem = formData.purchase_items[index]
    const isCurrentlyRejected = currentItem.rejected ?? false

    if (!isCurrentlyRejected && formData.purchase_items.length === 1) {
      toast.error(
        "Cannot reject the only remaining item. The purchase order must have at least one active item."
      )
      return
    }

    setFormData((prev) => {
      const newItems = [...prev.purchase_items]
      const current = newItems[index]
      const nowRejected = !current.rejected
      newItems[index] = {
        ...current,
        rejected: nowRejected,
        rejected_reason: nowRejected ? current.rejected_reason : "",
      }
      return { ...prev, purchase_items: newItems }
    })
  }

  const handleReset = () => {
    setFormData(originalForm)
    setQuantityBreakdown(buildBreakdownFromPO(PO))
    toast("Form reset to original values")
  }

  const formatCurrency = (v: number) =>
    new Intl.NumberFormat("en-PH", {
      style: "currency",
      currency: "PHP",
    }).format(v)

  const getInitials = (name: string) =>
    name
      .split(" ")
      .map((s) => s[0] || "")
      .slice(0, 2)
      .join("")
      .toUpperCase()

  // ── Prepared By ──
  const preparedBy = purchaseOrder?.prepared_by
  const preparedByName = preparedBy
    ? [preparedBy.f_name, preparedBy.l_name].filter(Boolean).join(" ")
    : ""
  const preparedByContact = preparedBy?.contact_number || ""
  const preparedByEmail =
    (preparedBy as unknown as { email?: string })?.email ||
    (preparedBy as unknown as { user?: { email?: string } })?.user?.email ||
    ""

  // ── Requestors ──
  const getAllRequestors = (): RequestorInfo[] => {
    const map = new Map<string, RequestorInfo>()
    purchaseOrder?.purchase_items?.forEach((pi) => {
      ;(pi.request_items || []).forEach((ri) => {
        const emp = ri.request?.employee
        if (emp && emp.id) {
          const name = [emp.f_name, emp.l_name].filter(Boolean).join(" ")
          map.set(emp.id, {
            id: emp.id,
            name,
            contact_number: emp.contact_number || "",
          })
        }
      })
    })
    return Array.from(map.values())
  }

  const requestors = getAllRequestors()
  const visibleRequestors = showAllRequestors
    ? requestors
    : requestors.slice(0, 4)
  const hasMoreRequestors = requestors.length > 4

  const isLastItem = formData.purchase_items.length === 1

  const params = useParams()

  async function handleSubmit() {
    const invalidRejected = formData.purchase_items.some(
      (item) =>
        item.rejected &&
        (!item.rejected_reason || item.rejected_reason.trim() === "")
    )
    if (invalidRejected) {
      toast.error("Please provide a reason for all rejected items.")
      return
    }

    const invalidQuantity = formData.purchase_items.some((item) => {
      if (item.rejected) return false
      const original = purchaseOrder?.purchase_items?.find(
        (i) => i.id === item.id
      )
      return quantityError(original?.item_detail?.item?.unit, item.quantity)
    })
    if (invalidQuantity) {
      toast.error("Some quantities must be whole numbers for their unit.")
      return
    }

    try {
      // request_items is the only source of truth — no request_item_ids.
      const payload: UpdatePurchaseOrderRequest = {
        supplier_id: formData.supplier_id,
        sub_total: formData.sub_total,
        total: formData.total,
        tax_percentage: formData.tax_percentage,
        tax_amount: formData.tax_amount,
        shipping_charge: formData.shipping_charge ?? 0,
        payment_method: formData.payment_method,
        payment_terms: formData.payment_terms,
        needed_at: formData.needed_at,
        purchase_items: formData.purchase_items.map((item) => ({
          id: item.id,
          item_detail_id: item.item_detail_id,
          quantity: item.quantity,
          unit_price: item.unit_price,
          total: item.total,
          rejected: item.rejected,
          rejected_reason: item.rejected_reason,
          request_items: Object.entries(
            quantityBreakdown[item.id]?.requests ?? {}
          ).map(([riId, qty]) => ({
            id: Number(riId),
            quantity: qty,
          })),
        })),
      }

      const response = await updatePO(params.id ?? "", payload)
      const apiPO: PurchaseOrder = response.data

      setPO(apiPO)
      setQuantityBreakdown(buildBreakdownFromPO(apiPO))
      setFormData(buildOriginalForm(apiPO))

      toast.success(response.message)
    } catch (error) {
      const axiosError = error as AxiosError
      if (axiosError.response && axiosError.response.status >= 400) {
        toast.error((axiosError.response.data as { message?: string })?.message)
      }
    }
  }

  return (
    <div className={cn("space-y-6", className)}>
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1">
              <CardTitle className="flex items-center gap-3 text-2xl">
                {purchaseOrder.po_number}
                <Badge variant="outline" className="capitalize">
                  {purchaseOrder.status}
                </Badge>
              </CardTitle>
              <p className="text-xs text-muted-foreground">
                Created{" "}
                {purchaseOrder.created_at
                  ? new Date(purchaseOrder.created_at).toLocaleDateString(
                      "en-US",
                      { year: "numeric", month: "short", day: "numeric" }
                    )
                  : "—"}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                onClick={handleReset}
                disabled={!hasChanges}
              >
                <RefreshCw className="mr-2 h-4 w-4" />
                Reset
              </Button>
              <Button
                variant="default"
                onClick={handleSubmit}
                disabled={!hasChanges}
              >
                <Save className="mr-2 h-4 w-4" />
                Save
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            <MetaCard icon={Building2} label="Supplier" accent="primary">
              <div className="space-y-1.5">
                <div className="truncate font-medium">
                  {purchaseOrder?.supplier?.name || "—"}
                </div>
                <div className="space-y-0.5 text-xs text-muted-foreground">
                  {purchaseOrder?.supplier?.contact_person && (
                    <div className="flex items-center gap-1.5">
                      <User className="h-3 w-3 shrink-0" />
                      <span className="truncate">
                        {purchaseOrder.supplier.contact_person}
                      </span>
                    </div>
                  )}
                  {purchaseOrder?.supplier?.contact_number && (
                    <div className="flex items-center gap-1.5">
                      <Phone className="h-3 w-3 shrink-0" />
                      <span className="truncate font-mono tabular-nums">
                        {purchaseOrder.supplier.contact_number}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </MetaCard>

            <MetaCard icon={UserCog} label="Prepared By" accent="blue">
              {preparedByName ? (
                <div className="flex items-start gap-3">
                  <span
                    className={cn(
                      "flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xs font-semibold ring-1",
                      ACCENT_STYLES.blue.avatar
                    )}
                  >
                    {getInitials(preparedByName)}
                  </span>
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="truncate font-medium">{preparedByName}</div>
                    {preparedByContact && (
                      <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        <Phone className="h-3 w-3 shrink-0" />
                        <span className="truncate font-mono tabular-nums">
                          {preparedByContact}
                        </span>
                      </div>
                    )}
                    {preparedByEmail && (
                      <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        <Mail className="h-3 w-3 shrink-0" />
                        <span className="truncate">{preparedByEmail}</span>
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-2 text-xs text-muted-foreground italic">
                  <User className="h-3.5 w-3.5" />
                  Not set
                </div>
              )}
            </MetaCard>

            <MetaCard
              icon={Users}
              label="Requestors"
              accent="emerald"
              badge={requestors.length || undefined}
            >
              {requestors.length === 0 ? (
                <div className="flex items-center gap-2 text-xs text-muted-foreground italic">
                  <User className="h-3.5 w-3.5" />
                  No requestors
                </div>
              ) : (
                <div className="space-y-1">
                  <div
                    className={cn(
                      "space-y-0.5",
                      showAllRequestors &&
                        requestors.length > 5 &&
                        "max-h-40 overflow-y-auto pr-1"
                    )}
                  >
                    {visibleRequestors.map((r) => (
                      <div
                        key={r.id}
                        className="group grid grid-cols-[auto_1fr_auto] items-center gap-2 rounded-md px-1 py-0.5 transition-colors hover:bg-muted/50"
                      >
                        <span
                          className={cn(
                            "flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[9px] font-semibold ring-1",
                            ACCENT_STYLES.emerald.avatar
                          )}
                        >
                          {getInitials(r.name)}
                        </span>
                        <span className="truncate text-xs font-medium">
                          {r.name}
                        </span>
                        <span className="shrink-0 font-mono text-[10px] text-muted-foreground tabular-nums">
                          {r.contact_number || "—"}
                        </span>
                      </div>
                    ))}
                  </div>
                  {hasMoreRequestors && (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-6 w-full justify-center px-2 text-[11px] font-medium text-muted-foreground hover:text-foreground"
                      onClick={() => setShowAllRequestors((v) => !v)}
                    >
                      {showAllRequestors ? (
                        <>
                          Show less
                          <ChevronUp className="ml-1 h-3 w-3" />
                        </>
                      ) : (
                        <>
                          +{requestors.length - visibleRequestors.length} more
                          <ChevronDown className="ml-1 h-3 w-3" />
                        </>
                      )}
                    </Button>
                  )}
                </div>
              )}
            </MetaCard>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-5">
            <MetaCard icon={Percent} label="Tax %" accent="violet">
              <Input
                id="tax_percentage"
                type="number"
                step="0.01"
                min={0}
                max={100}
                value={formData.tax_percentage}
                onChange={(e) =>
                  updateHeader(
                    "tax_percentage",
                    parseFloat(e.target.value) || 0
                  )
                }
                className="h-8"
              />
            </MetaCard>

            <MetaCard icon={Truck} label="Shipping Charge" accent="violet">
              <Input
                id="shipping_charge"
                type="number"
                step="0.01"
                min={0}
                value={formData.shipping_charge ?? 0}
                onChange={(e) =>
                  updateHeader(
                    "shipping_charge",
                    parseFloat(e.target.value) || 0
                  )
                }
                className="h-8"
              />
            </MetaCard>

            <MetaCard icon={CreditCard} label="Payment Method" accent="violet">
              <Select
                value={formData.payment_method}
                onValueChange={(val) => updateHeader("payment_method", val)}
              >
                <SelectTrigger id="payment_method" className="h-8 w-full">
                  <SelectValue placeholder="Select payment method" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="cash">Cash</SelectItem>
                  {formData.payment_terms === "net_15" && (
                    <SelectItem value="cheque">Cheque</SelectItem>
                  )}
                </SelectContent>
              </Select>
            </MetaCard>

            <MetaCard icon={Wallet} label="Payment Terms" accent="violet">
              <Select
                value={formData.payment_terms}
                onValueChange={(val) => {
                  updateHeader("payment_terms", val)
                  if (val === "on_purchase") updateHeader("payment_method", "cash")
                }}
              >
                <SelectTrigger id="payment_terms" className="h-8 w-full">
                  <SelectValue>
                    {(value) =>
                      value === "on_purchase"
                        ? "Pay on Purchase"
                        : value === "net_15"
                          ? "Net 15"
                          : "Select payment terms"
                    }
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="on_purchase">Pay on Purchase</SelectItem>
                  <SelectItem value="net_15">Net 15</SelectItem>
                </SelectContent>
              </Select>
            </MetaCard>

            <MetaCard icon={Calendar} label="Needed At" accent="violet">
              <Input
                id="needed_at"
                type="date"
                value={formData.needed_at ?? ""}
                onChange={(e) => updateHeader("needed_at", e.target.value)}
                className="h-8"
              />
            </MetaCard>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Purchase Items</CardTitle>
            <CardDescription>
              {formData.purchase_items.length} item
              {formData.purchase_items.length !== 1 ? "s" : ""} in this order —
              edit quantity per requestor below
            </CardDescription>
          </div>
          <Badge variant="outline" className="text-sm">
            Total: {formatCurrency(formData.total)}
          </Badge>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader className="bg-muted/50">
                <TableRow>
                  <TableHead className="w-12.5">#</TableHead>
                  <TableHead>Item</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead className="min-w-[220px]">Quantity</TableHead>
                  <TableHead className="w-30 text-right">Unit Price</TableHead>
                  <TableHead className="w-30 text-right">Subtotal</TableHead>
                  <TableHead className="w-30 text-center">Reject</TableHead>
                  <TableHead className="w-12.5">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {formData.purchase_items.map((item, index) => {
                  const original = purchaseOrder?.purchase_items?.find(
                    (i) => i.id === item.id
                  )
                  const itemDetail = original?.item_detail
                  const isRejected = item.rejected ?? false
                  const subtotal = item.unit_price * item.quantity

                  const canReject = !isRejected && !(isLastItem && !isRejected)
                  const canDelete = !isLastItem

                  const bd = quantityBreakdown[item.id] ?? {
                    requests: {},
                    unattached: 0,
                  }
                  const requestItems = original?.request_items ?? []
                  const showUnattached =
                    requestItems.length === 0 || bd.unattached > 0

                  // Whole-number units cannot take a fractional quantity.
                  const unit = itemDetail?.item?.unit
                  const qtyError = quantityError(unit, item.quantity)

                  return (
                    <TableRow
                      key={item.id}
                      className={cn(
                        "transition-colors duration-150",
                        isRejected && "bg-red-50/60 dark:bg-red-950/20"
                      )}
                    >
                      <TableCell className="align-top font-medium">
                        {index + 1}
                      </TableCell>

                      <TableCell className="align-top">
                        <div className="font-medium">
                          {itemDetail?.item?.name || "—"}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {itemDetail?.item?.unit || ""}
                        </div>
                      </TableCell>

                      <TableCell className="max-w-xs align-top wrap-break-word whitespace-normal">
                        {itemDetail?.description || "—"}
                      </TableCell>

                      <TableCell className="align-top">
                        <div
                          className={cn(
                            "flex flex-col gap-1.5",
                            isRejected && "opacity-60"
                          )}
                        >
                          {requestItems.map((ri) => {
                            const emp = ri.request?.employee
                            const name = emp
                              ? [emp.f_name, emp.l_name]
                                  .filter(Boolean)
                                  .join(" ")
                              : `Request #${ri.id}`
                            const qty = bd.requests[ri.id] ?? 0

                            return (
                              <div
                                key={ri.id}
                                className="flex items-center gap-2"
                              >
                                <span
                                  className={cn(
                                    "flex-1 truncate text-left text-[11px] text-muted-foreground",
                                    isRejected && "line-through"
                                  )}
                                  title={name}
                                >
                                  {name}
                                </span>
                                <Input
                                  type="number"
                                  min={0}
                                  step={isDiscreteUnit(unit) ? "1" : "0.01"}
                                  inputMode={
                                    isDiscreteUnit(unit) ? "numeric" : "decimal"
                                  }
                                  value={qty === 0 ? "" : qty}
                                  placeholder="0"
                                  onChange={(e) =>
                                    handleRequestQtyChange(
                                      item.id,
                                      ri.id,
                                      e.target.value
                                    )
                                  }
                                  disabled={isRejected}
                                  className="h-7 w-20 px-1.5 text-right text-xs"
                                />
                              </div>
                            )
                          })}

                          {showUnattached && (
                            <div className="flex items-center gap-2">
                              <span
                                className={cn(
                                  "flex-1 truncate text-left text-[11px] text-muted-foreground italic",
                                  isRejected && "line-through"
                                )}
                              >
                                {requestItems.length === 0
                                  ? "Quantity"
                                  : "No Requestor"}
                              </span>
                              <Input
                                type="number"
                                min={0}
                                step={isDiscreteUnit(unit) ? "1" : "0.01"}
                                inputMode={
                                  isDiscreteUnit(unit) ? "numeric" : "decimal"
                                }
                                value={bd.unattached === 0 ? "" : bd.unattached}
                                placeholder="0"
                                onChange={(e) =>
                                  handleUnattachedQtyChange(
                                    item.id,
                                    e.target.value
                                  )
                                }
                                disabled={isRejected}
                                className="h-7 w-20 px-1.5 text-right text-xs"
                              />
                            </div>
                          )}

                          {/* Height is always reserved so an error never
                              shifts the row. */}
                          <span
                            className={cn(
                              "text-right text-[10px] leading-[0.875rem]",
                              qtyError ? "text-red-500" : "invisible"
                            )}
                            title={qtyError ?? undefined}
                          >
                            Whole number
                          </span>

                          <div className="mt-0.5 flex items-center justify-end border-t pt-1 text-[11px] text-muted-foreground">
                            <span className="mr-1">Total:</span>
                            <span
                              className={cn(
                                "font-semibold text-foreground",
                                qtyError && !isRejected && "text-red-500",
                                isRejected && "line-through"
                              )}
                            >
                              {item.quantity}
                            </span>
                          </div>
                        </div>
                      </TableCell>

                      <TableCell className="text-right align-top">
                        <Input
                          type="number"
                          step="0.01"
                          min={0}
                          value={item.unit_price}
                          onChange={(e) =>
                            updateItem(
                              index,
                              "unit_price",
                              parseFloat(e.target.value) || 0
                            )
                          }
                          disabled={isRejected}
                          className="w-full text-right"
                        />
                      </TableCell>

                      <TableCell className="text-right align-top font-medium">
                        {isRejected ? (
                          <span className="text-muted-foreground line-through">
                            {formatCurrency(subtotal)}
                          </span>
                        ) : (
                          formatCurrency(subtotal)
                        )}
                      </TableCell>

                      <TableCell className="text-center align-top">
                        <div className="flex flex-col items-center gap-1">
                          {!isRejected ? (
                            <Checkbox
                              disabled={!canReject}
                              onCheckedChange={() => toggleReject(index)}
                            />
                          ) : (
                            <Badge
                              variant="destructive"
                              className="text-[10px]"
                            >
                              Rejected
                            </Badge>
                          )}
                        </div>
                      </TableCell>

                      <TableCell className="align-top">
                        {!isRejected ? (
                          <Button
                            variant="ghost"
                            size="icon"
                            className={cn(
                              "h-8 w-8",
                              canDelete
                                ? "text-muted-foreground hover:text-red-500"
                                : "cursor-not-allowed text-muted-foreground/30"
                            )}
                            onClick={() => canDelete && removeItem(item.id)}
                            disabled={!canDelete}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        ) : (
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-red-600"
                            onClick={() => toggleReject(index)}
                            title="Undo reject"
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  )
                })}
                {formData.purchase_items.length === 0 && (
                  <TableRow>
                    <TableCell
                      colSpan={8}
                      className="py-8 text-center text-muted-foreground"
                    >
                      No items in this purchase order.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
        <CardFooter className="flex flex-col items-end space-y-2 border-t pt-4">
          <div className="flex w-full max-w-xs flex-col space-y-1 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Subtotal</span>
              <span className="font-medium">
                {formatCurrency(formData.sub_total)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">
                Tax ({formData.tax_percentage}%)
              </span>
              <span className="font-medium">
                {formatCurrency(formData.tax_amount)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Shipping Charge</span>
              <span className="font-medium">
                {formatCurrency(formData.shipping_charge ?? 0)}
              </span>
            </div>
            <Separator className="my-1" />
            <div className="flex justify-between text-base font-bold">
              <span>Total</span>
              <span>{formatCurrency(formData.total)}</span>
            </div>
          </div>
        </CardFooter>
      </Card>

      {formData.purchase_items.some((item) => item.rejected) && (
        <Card className="border-red-200 bg-red-50/50 dark:border-red-800 dark:bg-red-950/20">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-sm text-red-600 dark:text-red-400">
              <XCircle className="h-4 w-4" />
              Rejected Items
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {formData.purchase_items
              .filter((item) => item.rejected)
              .map((it) => {
                const idx = formData.purchase_items.findIndex(
                  (f) => f.id === it.id
                )
                const original = purchaseOrder?.purchase_items?.[idx]
                return (
                  <div
                    key={it.id}
                    className="flex flex-col gap-2 rounded-md border p-3"
                  >
                    <div className="flex items-center justify-between">
                      <div className="font-medium">
                        {original?.item_detail?.item?.name || `Item #${it.id}`}
                      </div>
                      <Badge variant="destructive" className="text-xs">
                        Rejected
                      </Badge>
                    </div>
                    <Input
                      placeholder="Reason for rejection"
                      value={it.rejected_reason || ""}
                      onChange={(e) =>
                        updateItem(idx, "rejected_reason", e.target.value)
                      }
                      className="w-full"
                    />
                  </div>
                )
              })}
          </CardContent>
        </Card>
      )}
    </div>
  )
}

export default PurchaseOrderUpdateForm
