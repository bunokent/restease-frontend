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
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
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
} from "lucide-react"
import type { Delivery, PurchaseItem } from "@/types/purchasing.type"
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

export function DeliveryDetails({ delivery, onUpdated }: DeliveryDetailsProps) {
  const po = delivery.purchase_order
  const employee = delivery.employee as Employee | null | undefined
  const { user } = useAuth()

  // ── Update dialog state ──────────────────────────────────────────────
  const [openUpdate, setOpenUpdate] = useState(false)
  // ─────────────────────────────────────────────────────────────────────

  const status = po?.status?.toLowerCase() || "draft"
  const statusBadgeVariant = statusVariant[status] || "outline"

  const items = delivery.delivery_items ?? []

  const purchaseItemMap = new Map<number, PurchaseItem>(
    (po?.purchase_items ?? []).map((pi) => [pi.id, pi])
  )

  const getPurchaseItem = (purchaseItemId: number | string) =>
    purchaseItemMap.get(Number(purchaseItemId))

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
                  to={`/${user?.active_role == "property_custodian" ? "pc" : user?.active_role}/purchase-orders/${po.id}`}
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

              <button
                type="button"
                onClick={() => setOpenUpdate(true)}
                className="group inline-flex cursor-pointer items-center gap-2 self-end rounded-lg border border-orange-500/30 bg-gradient-to-br from-orange-50 to-amber-50 px-4 py-2 text-sm font-semibold text-orange-700 shadow-sm transition-all hover:border-orange-500/50 hover:from-orange-100 hover:to-amber-100 hover:shadow-md active:scale-[0.98] dark:border-orange-500/30 dark:from-orange-950/40 dark:to-amber-950/40 dark:text-orange-400 dark:hover:from-orange-950/60 dark:hover:to-amber-950/60"
              >
                <Pencil className="h-4 w-4 transition-transform group-hover:-rotate-12" />
                Update
              </button>
            </div>
          </div>

          {/* Denial reason banner */}
          {isRejected && po?.denial_reason && (
            <div className="relative mt-6 flex items-start gap-3 rounded-xl border border-destructive/30 bg-destructive/5 p-4">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-destructive/10">
                <AlertTriangle className="h-4 w-4 text-destructive" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[10px] font-semibold tracking-wider text-destructive uppercase">
                  Reason for Decline
                </p>
                <p className="mt-0.5 text-sm leading-relaxed break-words text-destructive/90">
                  {po.denial_reason}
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
              value={
                returnCount > 0
                  ? `${returnCount} (${formatQuantity(totalReturnQty)})`
                  : "0"
              }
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

        {/* ─── Delivered Items table ─── */}
        <div>
          <div className="mb-4 flex items-baseline justify-between">
            <h2 className="text-lg font-semibold tracking-tight">
              Delivered Items
            </h2>
            <span className="text-xs text-muted-foreground">
              {deliveredItems.length} line
              {deliveredItems.length !== 1 ? "s" : ""}
            </span>
          </div>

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

                      return (
                        <TableRow key={item.id}>
                          <TableCell>
                            <div className="leading-tight font-medium">
                              {itemDetail?.item?.name || "—"}
                            </div>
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
                          No delivered items.
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </div>

        <div>
          <div className="mb-4 flex items-baseline justify-between">
            <h2 className="flex items-center gap-2 text-lg font-semibold tracking-tight">
              <RotateCcw className="h-4 w-4 text-muted-foreground" />
              Returned Items
            </h2>
            <span className="text-xs text-muted-foreground">
              {returnedItems.length} line
              {returnedItems.length !== 1 ? "s" : ""}
            </span>
          </div>

          <Card className="gap-0 overflow-hidden py-0">
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/50 hover:bg-muted/50">
                      <TableHead className="w-[30%]">Item</TableHead>
                      <TableHead className="w-[24%]">Description</TableHead>
                      <TableHead className="w-[12%] text-right">
                        Returned Qty
                      </TableHead>
                      <TableHead className="w-[16%]">Resolution</TableHead>
                      <TableHead className="w-[18%]">Reason</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {returnedItems.map((item) => {
                      const purchaseItem = getPurchaseItem(
                        item.purchase_item_id
                      )
                      const itemDetail = purchaseItem?.item_detail
                      const returnQty = Number(item.return_item?.quantity ?? 0)

                      return (
                        <TableRow key={item.id}>
                          <TableCell>
                            <div className="leading-tight font-medium">
                              {itemDetail?.item?.name || "—"}
                            </div>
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
                            <span className="inline-flex items-center gap-1 font-mono font-semibold text-rose-600 tabular-nums dark:text-rose-400">
                              <RotateCcw className="h-3.5 w-3.5" />
                              {formatQuantity(returnQty)}
                            </span>
                          </TableCell>

                          <TableCell className="align-top">
                            {item.return_item?.resolution ? (
                              <Badge
                                variant="outline"
                                className="text-xs capitalize"
                              >
                                {item.return_item.resolution}
                              </Badge>
                            ) : (
                              <span className="text-xs text-muted-foreground">
                                —
                              </span>
                            )}
                          </TableCell>

                          <TableCell className="align-top">
                            {item.return_item?.reason ? (
                              <span className="text-xs break-words text-muted-foreground">
                                {item.return_item.reason}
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
                          No return items.
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </div>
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
