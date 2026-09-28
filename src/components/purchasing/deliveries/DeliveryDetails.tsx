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
  Building2,
  CalendarIcon,
  Package as PackageIcon,
  Hash as HashIcon,
  UserIcon,
  PhoneIcon,
  Mail,
  Wallet,
  CreditCard,
  FileText as FileTextIcon,
  Truck,
  RotateCcw,
  AlertTriangle,
  ArrowUpRight,
  Pencil,
  PackageCheck,
  Receipt,
  ExternalLink,
  CircleDot,
} from "lucide-react"
import type {
  Delivery,
  PurchaseItem,
  ReturnItem,
} from "@/types/purchasing.type"
import type { Employee } from "@/types/hris.type"
import { Link } from "react-router-dom"
import { format } from "date-fns"
import { cn } from "@/lib/utils"
import { useAuth } from "@/contexts/AuthContext"
import { UpdateDeliveryFormDialog } from "./UpdateDeliveryFormDialog"

interface DeliveryDetailsProps {
  delivery: Delivery
  onUpdated?: () => void
}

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

function shortId(id: string): string {
  return id.slice(0, 8)
}

const resolutionStyles: Record<
  string,
  { badge: string; dot: string; label: string }
> = {
  pending: {
    badge:
      "border-amber-500/40 bg-amber-50 text-amber-700 dark:bg-amber-950/30 dark:text-amber-400",
    dot: "bg-amber-500",
    label: "Pending",
  },
  replaced: {
    badge:
      "border-violet-500/40 bg-violet-50 text-violet-700 dark:bg-violet-950/30 dark:text-violet-400",
    dot: "bg-violet-500",
    label: "Replaced",
  },
  refunded: {
    badge:
      "border-emerald-500/40 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-400",
    dot: "bg-emerald-500",
    label: "Refunded",
  },
}

export function DeliveryDetails({ delivery, onUpdated }: DeliveryDetailsProps) {
  const po = delivery.purchase_order
  const employee = delivery.employee as Employee | null | undefined
  const { user } = useAuth()

  const [openUpdate, setOpenUpdate] = useState(false)
  const [tab, setTab] = useState<"delivered" | "returned">("delivered")

  const status = po?.status?.toLowerCase() || "draft"
  const statusBadgeVariant = statusVariant[status] || "outline"

  const items = delivery.delivery_items ?? []

  const purchaseItemMap = new Map<number, PurchaseItem>(
    (po?.purchase_items ?? []).map((pi) => [pi.id, pi])
  )

  const getPurchaseItem = (purchaseItemId: number | string) =>
    purchaseItemMap.get(Number(purchaseItemId))

  const deliveryMap = new Map<string, Delivery>(
    (po?.deliveries ?? []).map((d) => [d.id, d])
  )

  const rolePrefix =
    user?.active_role === "property_custodian"
      ? "pc"
      : (user?.active_role ?? "admin")

  const totalItems = items.length
  const totalQuantity = items.reduce(
    (sum, i) => sum + (parseFloat(String(i.quantity)) || 0),
    0
  )

  const deliveredItems = items
  const returnedItems = items.filter((i) => i.return_item)

  const returnCount = returnedItems.length
  const totalReturnQty = returnedItems.reduce(
    (sum, i) => sum + (Number(i.return_item?.quantity) || 0),
    0
  )

  // Returns whose resolution is still pending (or unset)
  const pendingReturnCount = returnedItems.filter((i) => {
    const r = i.return_item?.resolution
    return !r || r === "pending"
  }).length

  const formatQuantity = (value: number) =>
    value % 1 === 0 ? value.toFixed(0) : String(value)

  const formatCurrency = (value: number) =>
    new Intl.NumberFormat("en-PH", {
      style: "currency",
      currency: "PHP",
    }).format(value)

  const deliveredAt = delivery.delivered_at
    ? format(
        new Date(delivery.delivered_at.replace(" ", "T")),
        "MMM d, yyyy · h:mm a"
      )
    : "Not delivered"

  const poTotal = po ? parseFloat(po.total) || 0 : 0
  const poSubTotal = po ? parseFloat(po.sub_total) || 0 : 0

  const supplier = po?.supplier

  const isRejected = status === "declined"

  const deliveryPersonName = employee
    ? [employee.f_name, employee.l_name].filter(Boolean).join(" ")
    : delivery.delivery_person || "—"

  const accentColor =
    statusBadgeVariant === "destructive" ? "bg-destructive" : "bg-primary"

  const itemHref = (itemId?: string | null) =>
    itemId ? `/${rolePrefix}/inventory/items/${itemId}` : null

  const deliveryHref = (deliveryId?: string | null) =>
    deliveryId ? `/${rolePrefix}/deliveries/${deliveryId}` : null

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
                  className="gap-1.5 rounded-full text-xs font-medium"
                >
                  <Truck className="h-3 w-3" />
                  Delivery
                </Badge>
              </div>

              <div>
                <p className="text-xs font-medium tracking-[0.2em] text-muted-foreground uppercase">
                  Delivery Receipt
                </p>
                <h1 className="mt-1 font-mono text-3xl font-semibold tracking-tight sm:text-4xl">
                  {delivery.delivery_number}
                </h1>
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
                <span className="flex items-center gap-1.5">
                  <CalendarIcon className="h-3.5 w-3.5" />
                  Delivered {deliveredAt}
                </span>
              </div>
            </div>

            <div className="flex w-full shrink-0 flex-col gap-2 lg:w-[300px]">
              {po?.id && (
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
                    {deliveryPersonName}
                  </p>
                </div>
              </div>

              <Button
                onClick={() => setOpenUpdate(true)}
                className={cn(
                  "group h-11 w-full gap-2 self-end rounded-lg border-0 text-sm font-semibold shadow-md transition-all active:scale-[0.98]",
                  "bg-gradient-to-br from-primary via-primary to-primary/90 text-primary-foreground",
                  "hover:from-primary/95 hover:via-primary/90 hover:to-primary/80 hover:shadow-lg"
                )}
              >
                <Pencil className="h-4 w-4 transition-transform group-hover:-rotate-12" />
                Update Delivery
              </Button>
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

          {/* Stat strip */}
          <div className="relative mt-8 grid grid-cols-2 gap-px overflow-hidden rounded-xl border bg-border sm:grid-cols-3 lg:grid-cols-6">
            <Stat label="Items" value={String(totalItems)} icon={PackageIcon} />
            <Stat
              label="Total Qty"
              value={formatQuantity(totalQuantity)}
              icon={HashIcon}
            />
            <Stat
              label="Returns"
              value={String(returnCount)}
              icon={RotateCcw}
              accent={returnCount > 0}
            />
            <Stat
              label="Subtotal"
              value={formatCurrency(poSubTotal)}
              icon={FileTextIcon}
            />
            <Stat
              label="PO Total"
              value={formatCurrency(poTotal)}
              icon={CreditCard}
              accent
            />
            <Stat
              label="Payment"
              value={
                po?.mode_of_payment
                  ? po.mode_of_payment.replace("_", " ").toUpperCase()
                  : "—"
              }
              icon={Wallet}
            />
          </div>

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
                {tab === "delivered" ? "Delivered Items" : "Returned Items"}
              </h2>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {tab === "delivered"
                  ? `${deliveredItems.length} line${
                      deliveredItems.length !== 1 ? "s" : ""
                    }`
                  : `${returnedItems.length} line${
                      returnedItems.length !== 1 ? "s" : ""
                    }`}
              </p>
            </div>

            <TabsList>
              <TabsTrigger value="delivered" className="gap-1.5">
                <PackageCheck className="h-3.5 w-3.5" />
                Delivered
                <Badge
                  variant="secondary"
                  className="ml-1 h-4 px-1.5 text-[10px]"
                >
                  {deliveredItems.length}
                </Badge>
              </TabsTrigger>

              {/* ─── Red badge background when there are pending returns ─── */}
              <TabsTrigger value="returned" className="gap-1.5">
                <RotateCcw className="h-3.5 w-3.5" />
                Returned
                <Badge
                  variant="secondary"
                  className={cn(
                    "ml-1 h-4 px-1.5 text-[10px]",
                    pendingReturnCount > 0 &&
                      "border-transparent bg-red-500 text-white hover:bg-red-500"
                  )}
                >
                  {returnedItems.length}
                </Badge>
              </TabsTrigger>
            </TabsList>
          </div>

          {/* ── Delivered ── */}
          <TabsContent value="delivered">
            <Card className="gap-0 overflow-hidden py-0">
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-muted/50 hover:bg-muted/50">
                        <TableHead className="w-[38%]">Item</TableHead>
                        <TableHead className="w-[34%]">Description</TableHead>
                        <TableHead className="w-[14%] text-right">
                          Delivered Qty
                        </TableHead>
                        <TableHead className="w-[14%] text-right">
                          Unit Price
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {deliveredItems.map((item) => {
                        const purchaseItem = getPurchaseItem(
                          item.purchase_item_id
                        )
                        const itemDetail = purchaseItem?.item_detail
                        const qty = parseFloat(String(item.quantity)) || 0
                        const unitPrice =
                          parseFloat(String(purchaseItem?.unit_price ?? 0)) || 0

                        const itemId = itemDetail?.id
                        const href = itemHref(itemId)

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

                            <TableCell className="text-right align-top font-mono tabular-nums">
                              {formatQuantity(qty)}
                            </TableCell>

                            <TableCell className="text-right align-top font-mono tabular-nums">
                              {formatCurrency(unitPrice)}
                            </TableCell>
                          </TableRow>
                        )
                      })}

                      {deliveredItems.length === 0 && (
                        <TableRow>
                          <TableCell
                            colSpan={4}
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

          {/* ── Returned ── */}
          <TabsContent value="returned">
            <Card className="gap-0 overflow-hidden py-0">
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-muted/50 hover:bg-muted/50">
                        <TableHead className="w-[22%]">Item</TableHead>
                        <TableHead className="w-[10%] text-right">
                          Qty
                        </TableHead>
                        <TableHead className="w-[12%]">Resolution</TableHead>
                        <TableHead className="w-[28%]">Details</TableHead>
                        <TableHead className="w-[28%]">Reason</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {returnedItems.map((item) => {
                        const purchaseItem = getPurchaseItem(
                          item.purchase_item_id
                        )
                        const itemDetail = purchaseItem?.item_detail
                        const ret = item.return_item as ReturnItem | undefined

                        const returnQty = Number(ret?.quantity ?? 0)
                        const resolution = ret?.resolution ?? null
                        const styles = resolution
                          ? resolutionStyles[resolution]
                          : null

                        const itemId = itemDetail?.id
                        const itemHrefValue = itemHref(itemId)

                        const replacementId = ret?.replacement_delivery_id
                        const replacementDelivery = replacementId
                          ? deliveryMap.get(replacementId)
                          : null
                        const replacementHref = deliveryHref(replacementId)

                        return (
                          <TableRow key={item.id}>
                            <TableCell>
                              {itemHrefValue ? (
                                <Link
                                  to={itemHrefValue}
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

                            <TableCell className="text-right align-top">
                              <span className="inline-flex items-center gap-1 font-mono font-semibold text-rose-600 tabular-nums dark:text-rose-400">
                                <RotateCcw className="h-3.5 w-3.5" />
                                {formatQuantity(returnQty)}
                              </span>
                            </TableCell>

                            <TableCell className="align-top">
                              {styles ? (
                                <Badge
                                  variant="outline"
                                  className={cn(
                                    "h-6 gap-1.5 px-2 text-xs font-medium",
                                    styles.badge
                                  )}
                                >
                                  <span
                                    className={cn(
                                      "h-1.5 w-1.5 rounded-full",
                                      styles.dot
                                    )}
                                  />
                                  {styles.label}
                                </Badge>
                              ) : (
                                <Badge
                                  variant="outline"
                                  className="h-6 gap-1.5 px-2 text-xs text-muted-foreground"
                                >
                                  <CircleDot className="h-3 w-3" />—
                                </Badge>
                              )}
                            </TableCell>

                            <TableCell className="align-top">
                              {resolution === "replaced" && replacementId && (
                                <div className="space-y-0.5">
                                  <p className="text-[10px] font-medium tracking-wider text-muted-foreground uppercase">
                                    Replacement
                                  </p>
                                  {replacementHref ? (
                                    <Link
                                      to={replacementHref}
                                      className="group inline-flex items-center gap-1.5 font-mono text-sm font-medium text-violet-700 hover:underline dark:text-violet-400"
                                    >
                                      {replacementDelivery
                                        ? replacementDelivery.delivery_number
                                        : shortId(replacementId)}
                                      <ExternalLink className="h-3 w-3 shrink-0 opacity-60 transition-opacity group-hover:opacity-100" />
                                    </Link>
                                  ) : (
                                    <span className="font-mono text-sm text-muted-foreground">
                                      {shortId(replacementId)}
                                    </span>
                                  )}
                                </div>
                              )}

                              {resolution === "refunded" && (
                                <div className="space-y-1">
                                  {ret?.refunded_amount != null && (
                                    <div className="flex items-center gap-1.5">
                                      <Wallet className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                                      <span className="font-mono text-sm font-semibold text-emerald-700 tabular-nums dark:text-emerald-400">
                                        {formatCurrency(
                                          Number(ret.refunded_amount)
                                        )}
                                      </span>
                                    </div>
                                  )}
                                  {ret?.receipt_number && (
                                    <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                                      <Receipt className="h-3.5 w-3.5 shrink-0" />
                                      <span className="font-mono break-all">
                                        {ret.receipt_number}
                                      </span>
                                    </div>
                                  )}
                                </div>
                              )}

                              {(!resolution ||
                                resolution === "pending" ||
                                (resolution === "replaced" && !replacementId) ||
                                (resolution === "refunded" &&
                                  !ret?.refunded_amount &&
                                  !ret?.receipt_number)) && (
                                <span className="text-xs text-muted-foreground">
                                  —
                                </span>
                              )}
                            </TableCell>

                            <TableCell className="align-top">
                              {ret?.reason ? (
                                <span className="text-xs leading-relaxed break-words text-muted-foreground">
                                  {ret.reason}
                                </span>
                              ) : (
                                <span className="text-xs text-muted-foreground">
                                  —
                                </span>
                              )}
                            </TableCell>
                          </TableRow>
                        )
                      })}

                      {returnedItems.length === 0 && (
                        <TableRow>
                          <TableCell
                            colSpan={5}
                            className="h-32 text-center text-muted-foreground"
                          >
                            <div className="flex flex-col items-center justify-center gap-2">
                              <RotateCcw className="h-8 w-8 text-muted-foreground/50" />
                              <p className="text-sm font-medium">
                                No returned items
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
      <UpdateDeliveryFormDialog
        delivery_id={delivery.id}
        open={openUpdate}
        setOpen={(v) => {
          setOpenUpdate(v)
          if (!v) onUpdated?.()
        }}
      />
    </>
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
    <div className="bg-background p-4">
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
