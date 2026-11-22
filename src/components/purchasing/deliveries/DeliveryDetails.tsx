import { useState } from "react"
import { Card, CardContent } from "@/components/ui/card"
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
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  AlertTriangle,
  ArrowUpRight,
  Building2,
  CalendarIcon,
  FileText as FileTextIcon,
  Mail,
  Package as PackageIcon,
  PackageCheck,
  Pencil,
  PhoneIcon,
  RotateCcw,
  ShieldCheck,
  ShieldOff,
  StickyNote,
  Truck,
  UserIcon,
} from "lucide-react"
import type {
  Delivery,
  DeliveryItem,
  ItemDetail,
  PurchaseItem,
  ReturnSlip,
} from "@/types/purchasing.type"
import type { Employee } from "@/types/hris.type"
import { Link } from "react-router-dom"
import { cn } from "@/lib/utils"
import { useAuth } from "@/contexts/AuthContext"
import { PropertyCustodianPermission } from "@/constants/Permissions"
import { format } from "date-fns"
import { UpdateDeliveryFormDialog } from "./UpdateDeliveryFormDialog"
import { RecordReturnDeliveryFormDialog } from "../returns/RecordReturnDeliveryFormDialog"
import { CreateReturnSlipFormDialog } from "../returns/CreateReturnSlipFormDialog"

const statusVariant: Record<
  string,
  "default" | "secondary" | "destructive" | "outline"
> = {
  pending: "secondary",
  approved: "default",
  declined: "destructive",
  cancelled: "outline",
  draft: "outline",
  completed: "default",
}

const AVATAR_TONES = [
  "bg-blue-500",
  "bg-emerald-500",
  "bg-violet-500",
  "bg-amber-500",
  "bg-rose-500",
  "bg-cyan-500",
  "bg-indigo-500",
  "bg-pink-500",
]

function toneFor(seed: string): string {
  let hash = 0
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) | 0
  }
  return AVATAR_TONES[Math.abs(hash) % AVATAR_TONES.length]
}

function initials(first?: string, last?: string): string {
  const a = first?.[0] ?? ""
  const b = last?.[0] ?? ""
  return (a + b).toUpperCase() || "?"
}

function formatQuantity(value: number): string {
  return value % 1 === 0 ? value.toFixed(0) : String(value)
}

function formatCurrency(value: number): string {
  return new Intl.NumberFormat("en-PH", {
    style: "currency",
    currency: "PHP",
  }).format(value)
}

function formatDateTime(value?: string | null): string {
  if (!value) return "—"
  return format(new Date(value.replace(" ", "T")), "MMM d, yyyy · h:mm a")
}

function formatDateOnly(value?: string | null): string {
  if (!value) return "—"
  return format(new Date(value.replace(" ", "T")), "MMM d, yyyy")
}

/** "1 year", "6 months", "30 days"… */
function formatWarrantyPeriod(
  warranty?: number | null,
  unit?: string | null
): string {
  if (!warranty || !unit) return "—"
  const singular = unit.replace(/s$/, "")
  return `${warranty} ${warranty === 1 ? singular : unit}`
}

/**
 * Client-side fallback for the expiry date, mirroring the backend's
 * no-overflow month/year math (Jan 31 + 1 month → Feb 28).
 */
function computeWarrantyExpiry(
  deliveredAt?: string | null,
  warranty?: number | null,
  unit?: string | null
): Date | null {
  if (!deliveredAt || !warranty || !unit) return null
  const base = new Date(deliveredAt.replace(" ", "T"))
  if (Number.isNaN(base.getTime())) return null

  const expiry = new Date(base)
  if (unit === "days") expiry.setDate(expiry.getDate() + warranty)
  else if (unit === "weeks") expiry.setDate(expiry.getDate() + warranty * 7)
  else if (unit === "months" || unit === "years") {
    const months = unit === "years" ? warranty * 12 : warranty
    const targetMonth = expiry.getMonth() + months
    expiry.setMonth(targetMonth)
    // Clamp the day when the target month is shorter (no-overflow).
    const lastDayOfTarget = new Date(
      expiry.getFullYear(),
      expiry.getMonth() + 1,
      0
    ).getDate()
    if (base.getDate() > lastDayOfTarget) expiry.setDate(lastDayOfTarget)
  } else {
    return null
  }

  return expiry
}

/** Resolved warranty expiry date for a delivered line (null = no expiry). */
function warrantyExpiryOf(
  item: DeliveryItem,
  deliveredAt?: string | null
): Date | null {
  if (item.warranty == null || !item.warranty_unit) return null

  const stamped = item.warranty_expires_at
    ? new Date(item.warranty_expires_at.replace(" ", "T"))
    : null

  const expiry =
    stamped && !Number.isNaN(stamped.getTime())
      ? stamped
      : computeWarrantyExpiry(deliveredAt, item.warranty, item.warranty_unit)

  return expiry && !Number.isNaN(expiry.getTime()) ? expiry : null
}

/** A line without a warranty never expires; otherwise until its expiry date. */
function isUnderWarranty(item: DeliveryItem, deliveredAt?: string | null): boolean {
  const expiry = warrantyExpiryOf(item, deliveredAt)
  return expiry === null || expiry.getTime() >= new Date().getTime()
}

/**
 * Pill badge showing a delivered line's warranty: the period, the expiry
 * date, and whether it is still active.
 */
function WarrantyBadge({
  item,
  deliveredAt,
}: {
  item: DeliveryItem
  deliveredAt?: string | null
}) {
  if (item.warranty == null || !item.warranty_unit) {
    return <span className="text-xs text-muted-foreground">—</span>
  }

  const expiry = warrantyExpiryOf(item, deliveredAt)

  const expired =
    expiry !== null && expiry.getTime() < new Date().getTime()

  return (
    <div className="flex flex-col items-end gap-1">
      <Badge
        variant="outline"
        className={cn(
          "gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-medium",
          expired
            ? "border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-400"
            : "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
        )}
      >
        {expired ? (
          <ShieldOff className="h-3 w-3" />
        ) : (
          <ShieldCheck className="h-3 w-3" />
        )}
        {formatWarrantyPeriod(item.warranty, item.warranty_unit)}
      </Badge>
      {expiry && !Number.isNaN(expiry.getTime()) && (
        <span className="text-[11px] text-muted-foreground">
          {expired ? "Expired " : "Until "}
          {formatDateOnly(expiry.toISOString())}
        </span>
      )}
    </div>
  )
}

interface DeliveryDetailsProps {
  delivery: Delivery
  onUpdated?: () => void
}

const fullName = (employee?: Employee | null) => {
  if (!employee) return "—"
  const name = [employee.f_name, employee.l_name].filter(Boolean).join(" ")
  return name || "—"
}

export function DeliveryDetails({ delivery, onUpdated }: DeliveryDetailsProps) {
  const po = delivery.purchase_order
  const originReturnSlip = delivery.origin_return_slip
  const isReturnDelivery =
    delivery.type === "return" || delivery.return_origin_id != null

  const employee = delivery.employee as Employee | null | undefined
  const isInHouse = delivery.delivery_source === "in_house"
  const rider = delivery.rider as Employee | null | undefined
  const { user } = useAuth()
  const canManageDeliveries =
    user?.permissions?.some(
      (p) => p.name === PropertyCustodianPermission.CAN_MANAGE_DELIVERIES
    ) ?? false

  const [openUpdate, setOpenUpdate] = useState(false)
  const [openReturn, setOpenReturn] = useState(false)
  const [tab, setTab] = useState<"delivered" | "returned">("delivered")

  const status = po?.status?.toLowerCase() || "draft"
  const statusBadgeVariant = statusVariant[status] || "outline"

  const items = delivery.delivery_items ?? []
  const returnSlips = delivery.return_slips ?? []

  // Returns are only possible while at least one line is still under
  // warranty — hide the Create Return action when every warranty has lapsed.
  const allWarrantiesExpired =
    items.length > 0 &&
    items.every((item) => !isUnderWarranty(item, delivery.delivered_at))

  const purchaseItemMap = new Map<number, PurchaseItem>(
    (po?.purchase_items ?? []).map((pi) => [pi.id, pi])
  )
  const resolvePurchaseItem = (item: DeliveryItem) =>
    item.purchase_item ?? purchaseItemMap.get(Number(item.purchase_item_id))

  const rolePrefix =
    user?.active_role === "property_custodian"
      ? "pc"
      : (user?.active_role ?? "admin")

  const supplier = po?.supplier
  const returnSlipCount = returnSlips.length

  // A delivery locks once a return slip exists. A net_15 delivery also locks
  // once its invoice is recorded, and a pay-on-purchase delivery once its order
  // is completed.
  const isNet15Invoiced =
    po?.payment_terms === "net_15" && Boolean(delivery.invoice)
  const isOnPurchaseCompleted =
    po?.payment_terms === "on_purchase" && status === "completed"
  const isUpdateLocked =
    returnSlipCount > 0 || isNet15Invoiced || isOnPurchaseCompleted

  const updateLockedReason =
    returnSlipCount > 0
      ? "This delivery can no longer be updated because a return has been created for it."
      : isNet15Invoiced
        ? "This delivery can no longer be updated because an invoice has already been recorded for it."
        : isOnPurchaseCompleted
          ? "This delivery can no longer be updated because its pay-on-purchase order is already completed."
          : undefined

  const isRejected = status === "declined"

  const accentColor =
    statusBadgeVariant === "destructive" ? "bg-destructive" : "bg-primary"

  const itemHref = (itemId?: string | null, itemDetail?: ItemDetail | null) => {
    if (!itemId) return null
    const isCasket = itemDetail?.item?.type === "casket"
    const casketId = itemDetail?.casket_id || itemDetail?.casket?.id
    if (isCasket && casketId) {
      return `/${rolePrefix}/inventory/caskets/${casketId}`
    }
    return `/${rolePrefix}/inventory/items/${itemId}`
  }

  const returnSlipHref = (returnSlipId: string) =>
    `/${rolePrefix}/returns/${returnSlipId}`

  const preparedByName = (slip: ReturnSlip) => fullName(slip.prepared_by)

  return (
    <>
      <div className="space-y-6">
        {/* ─── Hero header ─── */}
        <div className="relative overflow-hidden rounded-2xl border bg-gradient-to-br from-muted/60 via-background to-background p-6 sm:p-8">
          <div
            aria-hidden
            className={cn(
              "pointer-events-none absolute -top-16 -right-16 h-48 w-48 rounded-full opacity-20 blur-3xl",
              accentColor
            )}
          />

          <div className="relative flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
            {/* Left: title block */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <Badge
                  variant="outline"
                  className={cn(
                    "gap-1.5 rounded-full text-xs font-medium",
                    isReturnDelivery &&
                      "border-emerald-500/40 text-emerald-700 dark:text-emerald-400"
                  )}
                >
                  {isReturnDelivery ? (
                    <PackageCheck className="h-3 w-3" />
                  ) : (
                    <Truck className="h-3 w-3" />
                  )}
                  {isReturnDelivery ? "Return Delivery" : "Inbound Delivery"}
                </Badge>
              </div>

              <div>
                <p className="text-xs font-medium tracking-[0.2em] text-muted-foreground uppercase">
                  Delivery Receipt
                </p>
                <h1 className="mt-1 font-mono text-3xl font-semibold tracking-tight sm:text-4xl">
                  {isInHouse
                    ? rider
                      ? fullName(rider)
                      : "In-House Delivery"
                    : (delivery.delivery_number ?? "—")}
                </h1>
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
                <span className="flex items-center gap-1.5">
                  <CalendarIcon className="h-3.5 w-3.5" />
                  Delivered {formatDateTime(delivery.delivered_at)}
                </span>
              </div>
            </div>

            <div className="flex w-full shrink-0 flex-col gap-2 lg:w-[300px]">
              {isReturnDelivery && originReturnSlip ? (
                <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/5 px-3 py-2.5 backdrop-blur">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-emerald-500/15 text-emerald-700 dark:text-emerald-400">
                      <RotateCcw className="h-4 w-4" />
                    </div>
                    <Link
                      to={returnSlipHref(originReturnSlip.id)}
                      className="group min-w-0 flex-1"
                    >
                      <p className="text-[9px] font-semibold tracking-wider text-emerald-700 uppercase dark:text-emerald-400">
                        Origin Return Slip
                      </p>
                      <p className="truncate font-mono text-sm leading-tight font-semibold transition-colors group-hover:text-emerald-700 group-hover:underline dark:group-hover:text-emerald-400">
                        {originReturnSlip.return_number}
                      </p>
                    </Link>
                    <Link
                      to={returnSlipHref(originReturnSlip.id)}
                      aria-label="View return slip"
                    >
                      <ArrowUpRight className="h-4 w-4 shrink-0 text-emerald-700 transition-transform hover:translate-x-0.5 hover:-translate-y-0.5 dark:text-emerald-400" />
                    </Link>
                  </div>

                  <dl className="mt-2.5 grid grid-cols-2 gap-x-3 gap-y-2 border-t border-emerald-500/20 pt-2.5">
                    <div className="min-w-0">
                      <dt className="text-[9px] font-semibold tracking-wider text-muted-foreground uppercase">
                        Returned
                      </dt>
                      <dd className="truncate text-xs">
                        {formatDateTime(originReturnSlip.returned_at)}
                      </dd>
                    </div>
                    <div className="min-w-0">
                      <dt className="text-[9px] font-semibold tracking-wider text-muted-foreground uppercase">
                        Prepared By
                      </dt>
                      <dd className="truncate text-xs">
                        {fullName(originReturnSlip.prepared_by)}
                      </dd>
                    </div>
                  </dl>

                  {originReturnSlip.note && (
                    <div className="mt-2.5 border-t border-emerald-500/20 pt-2.5">
                      <p className="flex items-center gap-1 text-[9px] font-semibold tracking-wider text-muted-foreground uppercase">
                        <StickyNote className="h-2.5 w-2.5" />
                        Note
                      </p>
                      <p className="mt-0.5 text-xs leading-relaxed break-words text-muted-foreground">
                        {originReturnSlip.note}
                      </p>
                    </div>
                  )}
                </div>
              ) : (
                po?.id && (
                  <Link
                    to={`/${rolePrefix}/purchase-orders/${po.id}`}
                    className="group"
                  >
                    <div className="flex items-center justify-between gap-3 rounded-lg border border-primary/20 bg-primary/5 px-3 py-2.5 backdrop-blur transition-all hover:border-primary/40 hover:bg-primary/10">
                      <div className="flex items-center gap-2.5">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-primary/15 text-primary">
                          <FileTextIcon className="h-4 w-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-[9px] font-semibold tracking-wider text-primary uppercase">
                            Purchase Order
                          </p>
                          <p className="truncate text-sm leading-tight font-semibold">
                            {po.po_number ?? `PO #${po.id.slice(0, 8)}`}
                          </p>
                        </div>
                      </div>

                      <ArrowUpRight className="h-4 w-4 shrink-0 text-primary transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                    </div>
                  </Link>
                )
              )}

              <div className="flex items-center gap-3 rounded-lg border bg-background/70 px-3 py-2.5 backdrop-blur">
                <Avatar className="h-10 w-10 shrink-0 ring-2 ring-background">
                  <AvatarFallback
                    className={cn(
                      "text-xs font-semibold text-white",
                      toneFor(delivery.id)
                    )}
                  >
                    {employee
                      ? initials(employee.f_name, employee.l_name)
                      : "DR"}
                  </AvatarFallback>
                </Avatar>
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-1 text-[9px] font-semibold tracking-wider text-blue-700 uppercase dark:text-blue-400">
                    <UserIcon className="h-2.5 w-2.5" />
                    Delivery Person
                  </p>
                  <p className="text-sm leading-tight font-medium break-words">
                    {isInHouse
                      ? rider
                        ? fullName(rider)
                        : "—"
                      : employee
                        ? fullName(employee)
                        : delivery.delivery_person || "—"}
                  </p>
                  {isInHouse && rider?.code && (
                    <p className="text-xs text-muted-foreground">
                      {rider.code}
                    </p>
                  )}
                </div>
              </div>

              {canManageDeliveries && !allWarrantiesExpired && (
                <div className="flex gap-2">
                  <Button
                    onClick={() => setOpenReturn(true)}
                    variant="outline"
                    className="h-11 flex-1 gap-2 text-sm font-semibold"
                  >
                    <RotateCcw className="h-4 w-4 shrink-0" />
                    <span className="truncate">Create Return</span>
                  </Button>
                  <Button
                    onClick={() => setOpenUpdate(true)}
                    disabled={isUpdateLocked}
                    title={updateLockedReason}
                    className={cn(
                      "group h-11 flex-1 gap-2 rounded-lg border-0 text-sm font-semibold shadow-md transition-all active:scale-[0.98]",
                      "bg-gradient-to-br from-primary via-primary to-primary/90 text-primary-foreground",
                      "hover:from-primary/95 hover:via-primary/90 hover:to-primary/80 hover:shadow-lg"
                    )}
                  >
                    <Pencil className="h-4 w-4 shrink-0 transition-transform group-hover:-rotate-12" />
                    <span className="truncate">Update Delivery</span>
                  </Button>
                </div>
              )}
            </div>
          </div>

          {/* Denial reason banner */}
          {isRejected && po?.declined_reason && (
            <div className="relative mt-6 flex items-start gap-3 rounded-xl border border-destructive/30 bg-destructive/5 p-4">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-destructive/10">
                <AlertTriangle className="h-4 w-4 text-destructive" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[10px] font-semibold tracking-wider text-destructive uppercase">
                  Reason for Decline
                </p>
                <p className="mt-0.5 text-sm leading-relaxed break-words text-destructive/90">
                  {po.declined_reason}
                </p>
              </div>
            </div>
          )}

          <div className="relative mt-6 border-t" />

          {/* Supplier */}
          <div className="relative mt-6">
            <div className="mb-3 flex items-center gap-2 text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
              <Building2 className="h-3.5 w-3.5" />
              Supplier
            </div>

            {supplier ? (
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:gap-6">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10">
                    <Building2 className="h-5 w-5 text-primary" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">
                      {supplier.name}
                    </p>
                    {supplier.since && (
                      <p className="text-xs text-muted-foreground">
                        Supplier since {supplier.since}
                      </p>
                    )}
                  </div>
                </div>

                <dl className="grid flex-1 grid-cols-1 gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
                  {supplier.contact_person && (
                    <div className="flex items-start gap-2">
                      <dt className="w-20 shrink-0 text-xs text-muted-foreground">
                        Contact
                      </dt>
                      <dd className="min-w-0 flex-1 truncate text-sm">
                        {supplier.contact_person}
                      </dd>
                    </div>
                  )}
                  {supplier.contact_number && (
                    <div className="flex items-start gap-2">
                      <dt className="w-20 shrink-0 text-xs text-muted-foreground">
                        Phone
                      </dt>
                      <dd className="flex min-w-0 flex-1 items-center gap-1.5 truncate text-sm">
                        <PhoneIcon className="h-3 w-3 shrink-0 text-muted-foreground" />
                        {supplier.contact_number}
                      </dd>
                    </div>
                  )}
                  {supplier.email && (
                    <div className="flex items-start gap-2">
                      <dt className="w-20 shrink-0 text-xs text-muted-foreground">
                        Email
                      </dt>
                      <dd className="flex min-w-0 flex-1 items-center gap-1.5 truncate text-sm">
                        <Mail className="h-3 w-3 shrink-0 text-muted-foreground" />
                        {supplier.email}
                      </dd>
                    </div>
                  )}
                  {supplier.address && (
                    <div className="flex items-start gap-2 sm:col-span-2">
                      <dt className="w-20 shrink-0 text-xs text-muted-foreground">
                        Address
                      </dt>
                      <dd className="min-w-0 flex-1 text-sm break-words">
                        {supplier.address}
                      </dd>
                    </div>
                  )}
                </dl>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">
                No supplier information available.
              </p>
            )}
          </div>
        </div>

        {/* ─── Items (tabbed) ─── */}
        <Tabs
          value={tab}
          onValueChange={(v) => setTab(v as "delivered" | "returned")}
          className="gap-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold tracking-tight">
                {tab === "delivered" ? "Delivered Items" : "Return Slips"}
              </h2>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {tab === "delivered"
                  ? `${items.length} line${items.length !== 1 ? "s" : ""}`
                  : `${returnSlipCount} slip${
                      returnSlipCount !== 1 ? "s" : ""
                    }`}
              </p>
            </div>

            <div className="flex items-center gap-2">
              {tab === "returned" && canManageDeliveries && !allWarrantiesExpired && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setOpenReturn(true)}
                  className="gap-1.5"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Create Return
                </Button>
              )}

              <TabsList>
                <TabsTrigger value="delivered" className="gap-1.5">
                  <PackageCheck className="h-3.5 w-3.5" />
                  Delivered
                  <Badge
                    variant="secondary"
                    className="ml-1 h-4 px-1.5 text-[10px]"
                  >
                    {items.length}
                  </Badge>
                </TabsTrigger>

                <TabsTrigger value="returned" className="gap-1.5">
                  <RotateCcw className="h-3.5 w-3.5" />
                  Returns
                  <Badge
                    variant="secondary"
                    className={cn(
                      "ml-1 h-4 px-1.5 text-[10px]",
                      returnSlipCount > 0 &&
                        "border-transparent bg-red-500 text-white hover:bg-red-500"
                    )}
                  >
                    {returnSlipCount}
                  </Badge>
                </TabsTrigger>
              </TabsList>
            </div>
          </div>

          {/* ── Delivered items ── */}
          <TabsContent value="delivered">
            <Card className="gap-0 overflow-hidden py-0">
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-muted/50 hover:bg-muted/50">
                        <TableHead className="w-[28%]">Item</TableHead>
                        <TableHead className="w-[26%]">Description</TableHead>
                        <TableHead className="w-[22%] text-right">
                          Warranty
                        </TableHead>
                        <TableHead className="w-[12%] text-right">
                          Delivered Qty
                        </TableHead>
                        <TableHead className="w-[12%] text-right">
                          Unit Price
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {items.map((item) => {
                        const purchaseItem = resolvePurchaseItem(item)
                        const itemDetail = purchaseItem?.item_detail
                        const qty = parseFloat(String(item.quantity)) || 0
                        const unitPrice =
                          parseFloat(String(purchaseItem?.unit_price ?? 0)) || 0

                        const itemId = itemDetail?.id
                        const href = itemHref(itemId, itemDetail)

                        return (
                          <TableRow key={item.id}>
                            <TableCell>
                              {href ? (
                                <Link
                                  to={href}
                                  className="leading-tight font-medium transition-colors hover:text-primary hover:underline"
                                >
                                  {itemDetail?.item?.name || "—"}
                                </Link>
                              ) : (
                                <div className="leading-tight font-medium">
                                  {itemDetail?.item?.name || "—"}
                                </div>
                              )}
                              {itemDetail?.item?.unit && (
                                <div className="mt-0.5 text-xs text-muted-foreground">
                                  Unit: {itemDetail.item.unit}
                                </div>
                              )}
                            </TableCell>

                            <TableCell className="align-top">
                              <span className="text-sm text-muted-foreground">
                                {itemDetail?.description || "—"}
                              </span>
                            </TableCell>

                            <TableCell className="text-right align-top">
                              <WarrantyBadge
                                item={item}
                                deliveredAt={delivery.delivered_at}
                              />
                            </TableCell>

                            <TableCell className="text-right align-top font-mono tabular-nums">
                              {formatQuantity(qty)}
                            </TableCell>

                            <TableCell className="text-right align-top font-mono tabular-nums">
                              {formatCurrency(unitPrice)}
                            </TableCell>
                          </TableRow>
                        )
                      })}

                      {items.length === 0 && (
                        <TableRow>
                          <TableCell
                            colSpan={5}
                            className="h-32 text-center text-muted-foreground"
                          >
                            <div className="flex flex-col items-center justify-center gap-2">
                              <PackageIcon className="h-8 w-8 text-muted-foreground/50" />
                              <p className="text-sm font-medium">
                                No delivered items
                              </p>
                              <p className="text-xs text-muted-foreground/70">
                                Nothing has been delivered yet.
                              </p>
                            </div>
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* ── Return slips ── */}
          <TabsContent value="returned">
            <Card className="gap-0 overflow-hidden py-0">
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-muted/50 hover:bg-muted/50">
                        <TableHead className="w-[22%]">Return Number</TableHead>
                        <TableHead className="w-[22%]">Returned At</TableHead>
                        <TableHead className="w-[12%] text-right">
                          Items
                        </TableHead>
                        <TableHead className="w-[20%]">Prepared By</TableHead>
                        <TableHead className="w-[24%]">Note</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {returnSlips.map((slip) => (
                        <TableRow key={slip.id}>
                          <TableCell>
                            <Link
                              to={returnSlipHref(slip.id)}
                              className="font-mono text-sm leading-tight font-bold transition-colors hover:text-primary hover:underline"
                            >
                              {slip.return_number}
                            </Link>
                          </TableCell>

                          <TableCell className="align-top text-sm text-muted-foreground">
                            {formatDateTime(slip.returned_at)}
                          </TableCell>

                          <TableCell className="text-right align-top font-mono tabular-nums">
                            {slip.return_items_count ?? 0}
                          </TableCell>

                          <TableCell className="align-top text-sm">
                            {preparedByName(slip)}
                          </TableCell>

                          <TableCell className="align-top">
                            {slip.note ? (
                              <span className="text-xs leading-relaxed break-words text-muted-foreground">
                                {slip.note}
                              </span>
                            ) : (
                              <span className="text-xs text-muted-foreground">
                                —
                              </span>
                            )}
                          </TableCell>
                        </TableRow>
                      ))}

                      {returnSlips.length === 0 && (
                        <TableRow>
                          <TableCell
                            colSpan={5}
                            className="h-32 text-center text-muted-foreground"
                          >
                            <div className="flex flex-col items-center justify-center gap-2">
                              <RotateCcw className="h-8 w-8 text-muted-foreground/50" />
                              <p className="text-sm font-medium">
                                No return slips
                              </p>
                              <p className="text-xs text-muted-foreground/70">
                                Nothing has been returned from this delivery.
                              </p>
                            </div>
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>

      {/* ─── Update Delivery Dialog ─── */}
      {isReturnDelivery && delivery.return_origin_id ? (
        <RecordReturnDeliveryFormDialog
          returnSlipID={delivery.return_origin_id}
          deliveryID={delivery.id}
          open={openUpdate}
          onOpenChange={(v) => {
            setOpenUpdate(v)
            if (!v) onUpdated?.()
          }}
        />
      ) : (
        <UpdateDeliveryFormDialog
          delivery_id={delivery.id}
          open={openUpdate}
          setOpen={(v) => {
            setOpenUpdate(v)
            if (!v) onUpdated?.()
          }}
        />
      )}
      <CreateReturnSlipFormDialog
        deliveryId={delivery.id}
        open={openReturn}
        onOpenChange={(v) => {
          setOpenReturn(v)
          if (!v) onUpdated?.()
        }}
      />
    </>
  )
}
