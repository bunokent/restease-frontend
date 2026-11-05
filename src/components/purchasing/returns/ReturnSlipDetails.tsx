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
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs"
import {
  Building2,
  CalendarIcon,
  Package as PackageIcon,
  Hash as HashIcon,
  UserIcon,
  PhoneIcon,
  Mail,
  Wallet,
  Truck,
  RotateCcw,
  AlertTriangle,
  ArrowUpRight,
  Pencil,
  PackageCheck,
  Receipt,
  ExternalLink,
  StickyNote,
  Check,
  Download,
} from "lucide-react"
import type { ReturnSlip, ReturnItem } from "@/types/purchasing.type"
import { Link } from "react-router-dom"
import { format } from "date-fns"
import { cn } from "@/lib/utils"
import { useAuth } from "@/contexts/AuthContext"
import { downloadReturnSlipPdf } from "@/services/purchasing.service"
import { toast } from "sonner"
import { UpdateReturnSlipFormDialog } from "./UpdateReturnSlipFormDialog"
import { RecordRefundFormDialog } from "./RecordRefundFormDialog"
import { RecordReturnDeliveryFormDialog } from "./RecordReturnDeliveryFormDialog"

interface ReturnSlipDetailsProps {
  returnSlip: ReturnSlip
  onUpdated?: () => void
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

function formatQuantity(value: number): string {
  return value % 1 === 0 ? value.toFixed(0) : String(value)
}

function formatCurrency(value: number): string {
  return new Intl.NumberFormat("en-PH", {
    style: "currency",
    currency: "PHP",
  }).format(value)
}

function formatTimestamp(value?: string | null): string {
  if (!value) return "—"
  return format(new Date(value.replace(" ", "T")), "MMM d, yyyy · h:mm a")
}

function itemDetailOf(item: ReturnItem) {
  return item.delivery_item?.purchase_item?.item_detail
}

function ItemNameCell({ item, href }: { item: ReturnItem; href: string | null }) {
  const itemDetail = itemDetailOf(item)
  return (
    <>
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
    </>
  )
}

function StatusBadge({ status }: { status?: string | null }) {
  const resolved = status?.toLowerCase() === "resolved"
  return (
    <Badge
      variant="outline"
      className={cn(
        "h-6 gap-1.5 px-2 text-xs font-medium flex items-center",
        resolved
          ? "border-emerald-500/40 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-400"
          : "border-slate-500/40 bg-slate-50 text-slate-700 dark:bg-slate-950/30 dark:text-slate-400"
      )}
    >
      {resolved ? (
        <Check className="h-3.5 w-3.5" />
      ) : (
        <span className="h-1.5 w-1.5 rounded-full bg-slate-500" />
      )}
      {resolved ? "Resolved" : "Processing"}
    </Badge>
  )
}

function normalizeResolution(value?: string | null): string | null {
  if (!value) return null
  const v = value.toLowerCase()
  if (v === "replaced") return "replace"
  if (v === "refunded") return "refund"
  return v
}

export function ReturnSlipDetails({
  returnSlip,
  onUpdated,
}: ReturnSlipDetailsProps) {
  const delivery = returnSlip.delivery
  const po = delivery?.purchase_order
  const preparedBy = returnSlip.prepared_by
  const { user } = useAuth()

  // Administrators have view-only access to returns.
  const canManage = user?.active_role === "property_custodian"

  const [openUpdate, setOpenUpdate] = useState(false)
  const [openRefund, setOpenRefund] = useState(false)
  const [refundItemID, setRefundItemID] = useState<string | null>(null)
  const [openDelivery, setOpenDelivery] = useState(false)
  const [deliveryItemID, setDeliveryItemID] = useState<string | null>(null)
  const [editDeliveryID, setEditDeliveryID] = useState<string | null>(null)
  const [tab, setTab] = useState<"refund" | "replace">("replace")
  const [isDownloading, setIsDownloading] = useState(false)

  const handleDownloadPdf = async () => {
    try {
      setIsDownloading(true)
      await downloadReturnSlipPdf(returnSlip.id, returnSlip.return_number)
      toast.success("Return slip PDF downloaded")
    } catch {
      toast.error("Failed to download return slip PDF")
    } finally {
      setIsDownloading(false)
    }
  }

  const items = returnSlip.return_items ?? []

  // Once a refund or a replacement delivery is recorded on this return slip,
  // it can no longer be updated.
  const isUpdateLocked = items.some(
    (item) =>
      item.refunded_at != null ||
      item.refunded_amount != null ||
      (item.delivery_items?.length ?? 0) > 0
  )

  const refundItems = items.filter(
    (i) => normalizeResolution(i.resolution) === "refund"
  )
  const replaceItems = items.filter(
    (i) => normalizeResolution(i.resolution) === "replace"
  )

  const rolePrefix =
    user?.active_role === "property_custodian"
      ? "pc"
      : (user?.active_role ?? "admin")

  const totalItems = items.length
  const totalQuantity = items.reduce(
    (sum, i) => sum + (Number(i.quantity) || 0),
    0
  )

  const replacedCount = items.filter(
    (i) => normalizeResolution(i.resolution) === "replace"
  ).length
  const refundedCount = items.filter(
    (i) => normalizeResolution(i.resolution) === "refund"
  ).length
  const pendingCount = items.filter(
    (i) => normalizeResolution(i.resolution) === "pending" || !i.resolution
  ).length

  const returnedAt = returnSlip.returned_at
    ? format(
        new Date(returnSlip.returned_at.replace(" ", "T")),
        "MMM d, yyyy · h:mm a"
      )
    : "—"

  const supplier = po?.supplier

  const preparedByName =
    [preparedBy?.f_name, preparedBy?.l_name].filter(Boolean).join(" ") || "—"

  const accentColor = refundedCount > 0 ? "bg-emerald-500" : "bg-primary"

  const itemHref = (itemId?: string | null, itemDetail?: any) => {
    if (!itemId) return null
    const isCasket = itemDetail?.item?.type === "casket"
    const casketId = itemDetail?.casket_id || itemDetail?.casket?.id
    if (isCasket && casketId) {
      return `/${rolePrefix}/inventory/caskets/${casketId}`
    }
    return `/${rolePrefix}/inventory/items/${itemId}`
  }

  const openRefundFor = (itemID: string | null) => {
    setRefundItemID(itemID)
    setOpenRefund(true)
  }

  const openRecordDelivery = (itemID: string | null) => {
    setEditDeliveryID(null)
    setDeliveryItemID(itemID)
    setOpenDelivery(true)
  }

  const openEditDelivery = (deliveryID: string) => {
    setDeliveryItemID(null)
    setEditDeliveryID(deliveryID)
    setOpenDelivery(true)
  }

  const replacementHref = (deliveryId?: string | null) =>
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
                  <RotateCcw className="h-3 w-3" />
                  Return Slip
                </Badge>

                {pendingCount > 0 && (
                  <Badge
                    variant="outline"
                    className="gap-1.5 rounded-full border-amber-500/40 bg-amber-50 text-xs font-medium text-amber-700 dark:bg-amber-950/30 dark:text-amber-400"
                  >
                    <AlertTriangle className="h-3 w-3" />
                    {pendingCount} pending
                  </Badge>
                )}
              </div>

              <div>
                <p className="text-xs font-medium tracking-[0.2em] text-muted-foreground uppercase">
                  Return Slip
                </p>
                <h1 className="mt-1 font-mono text-3xl font-semibold tracking-tight sm:text-4xl">
                  {returnSlip.return_number}
                </h1>
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
                <span className="flex items-center gap-1.5">
                  <CalendarIcon className="h-3.5 w-3.5" />
                  Returned {returnedAt}
                </span>
              </div>
            </div>

            <div className="flex w-full shrink-0 flex-col gap-2 lg:w-[300px]">
              {/* Delivery link card */}
              {delivery?.id && (
                <Link
                  to={`/${rolePrefix}/deliveries/${delivery.id}`}
                  className="group"
                >
                  <div className="flex items-center justify-between gap-3 rounded-lg border border-primary/20 bg-primary/5 px-3 py-2.5 backdrop-blur transition-all hover:border-primary/40 hover:bg-primary/10">
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-primary/15 text-primary">
                        <Truck className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-[9px] font-semibold tracking-wider text-primary uppercase">
                          Delivery
                        </p>
                        <p className="truncate text-sm leading-tight font-semibold">
                          {delivery.delivery_number ??
                            `DR #${delivery.id.slice(0, 8)}`}
                        </p>
                      </div>
                    </div>

                    <ArrowUpRight className="h-4 w-4 shrink-0 text-primary transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </div>
                </Link>
              )}

              {/* Prepared By card */}
              <div className="flex items-center gap-3 rounded-lg border bg-background/70 px-3 py-2.5 backdrop-blur">
                <Avatar className="h-10 w-10 shrink-0 ring-2 ring-background">
                  <AvatarFallback
                    className={cn(
                      "text-xs font-semibold text-white",
                      toneFor(preparedBy?.id ?? returnSlip.id)
                    )}
                  >
                    {preparedBy
                      ? initials(preparedBy.f_name, preparedBy.l_name)
                      : "PB"}
                  </AvatarFallback>
                </Avatar>
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-1 text-[9px] font-semibold tracking-wider text-emerald-700 uppercase dark:text-emerald-400">
                    <UserIcon className="h-2.5 w-2.5" />
                    Prepared By
                  </p>
                  <p className="text-sm leading-tight font-medium break-words">
                    {preparedByName}
                  </p>
                </div>
              </div>

              <Button
                type="button"
                variant="outline"
                onClick={handleDownloadPdf}
                disabled={isDownloading}
                className="h-11 w-full cursor-pointer gap-2 rounded-lg text-sm font-semibold shadow-sm transition-all active:scale-[0.98]"
              >
                <Download className="h-4 w-4 shrink-0" />
                <span className="truncate">
                  {isDownloading ? "Downloading…" : "Download PDF"}
                </span>
              </Button>

              {canManage && (
                <Button
                  onClick={() => setOpenUpdate(true)}
                  disabled={isUpdateLocked}
                  title={
                    isUpdateLocked
                      ? "This return slip can no longer be updated because a refund or replacement delivery has been recorded."
                      : undefined
                  }
                  className={cn(
                    "group h-11 w-full gap-2 rounded-lg border-0 text-sm font-semibold shadow-md transition-all active:scale-[0.98]",
                    "bg-gradient-to-br from-primary via-primary to-primary/90 text-primary-foreground",
                    "hover:from-primary/95 hover:via-primary/90 hover:to-primary/80 hover:shadow-lg"
                  )}
                >
                  <Pencil className="h-4 w-4 shrink-0 transition-transform group-hover:-rotate-12" />
                  <span className="truncate">Update Return Slip</span>
                </Button>
              )}
            </div>
          </div>

          {/* Note banner — only when a note exists */}
          {returnSlip.note && returnSlip.note.trim() !== "" && (
            <div className="relative mt-6 flex items-start gap-3 rounded-xl border border-sky-500/30 bg-sky-50/60 p-4 dark:border-sky-500/20 dark:bg-sky-950/20">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-sky-500/10">
                <StickyNote className="h-4 w-4 text-sky-600 dark:text-sky-400" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[10px] font-semibold tracking-wider text-sky-700 uppercase dark:text-sky-400">
                  Note
                </p>
                <p className="mt-0.5 text-sm leading-relaxed break-words whitespace-pre-wrap text-foreground/90">
                  {returnSlip.note}
                </p>
              </div>
            </div>
          )}

          {/* Stat strip */}
          <div className="relative mt-8 grid grid-cols-2 gap-px overflow-hidden rounded-xl border bg-border sm:grid-cols-4">
            <Stat label="Items" value={String(totalItems)} icon={PackageIcon} />
            <Stat
              label="Total Qty"
              value={formatQuantity(totalQuantity)}
              icon={HashIcon}
            />
            <Stat
              label="Replaced"
              value={String(replacedCount)}
              icon={PackageCheck}
              accent={replacedCount > 0}
            />
            <Stat
              label="Refunded"
              value={String(refundedCount)}
              icon={Wallet}
              accent={refundedCount > 0}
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

        {/* ─── Returned items (tabbed) ─── */}
        <Tabs
          value={tab}
          onValueChange={(v) => setTab(v as "refund" | "replace")}
          className="gap-4"
        >
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold tracking-tight">
                Returned Items
              </h2>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {items.length} line{items.length !== 1 ? "s" : ""}
              </p>
            </div>

            <div className="flex items-center gap-2">
              {canManage && tab === "refund" && (
                <Button
                  onClick={() => openRefundFor(null)}
                  className={cn(
                    "group h-9 gap-2 rounded-lg border-0 text-sm font-semibold shadow-md transition-all active:scale-[0.98]",
                    "bg-gradient-to-br from-emerald-600 via-emerald-600 to-emerald-700 text-white",
                    "hover:from-emerald-500 hover:via-emerald-500 hover:to-emerald-600 hover:shadow-lg"
                  )}
                >
                  <Wallet className="h-4 w-4 shrink-0 transition-transform group-hover:-rotate-12" />
                  <span className="truncate">Record Refund</span>
                </Button>
              )}

              {canManage && tab === "replace" && (
                <Button
                  onClick={() => openRecordDelivery(null)}
                  className={cn(
                    "group h-9 gap-2 rounded-lg border-0 text-sm font-semibold shadow-md transition-all active:scale-[0.98]",
                    "bg-gradient-to-br from-sky-600 via-sky-600 to-sky-700 text-white",
                    "hover:from-sky-500 hover:via-sky-500 hover:to-sky-600 hover:shadow-lg"
                  )}
                >
                  <Truck className="h-4 w-4 shrink-0 transition-transform group-hover:-rotate-12" />
                  <span className="truncate">Record Delivery</span>
                </Button>
              )}

              <TabsList>
                <TabsTrigger value="replace" className="gap-1.5">
                  <PackageCheck className="h-3.5 w-3.5" />
                  Replace
                  <Badge
                    variant="secondary"
                    className="ml-1 h-4 px-1.5 text-[10px]"
                  >
                    {replaceItems.length}
                  </Badge>
                </TabsTrigger>

                <TabsTrigger value="refund" className="gap-1.5">
                  <Wallet className="h-3.5 w-3.5" />
                  Refund
                  <Badge
                    variant="secondary"
                    className="ml-1 h-4 px-1.5 text-[10px]"
                  >
                    {refundItems.length}
                  </Badge>
                </TabsTrigger>
              </TabsList>
            </div>
          </div>

          {/* ── Refund tab ── */}
          <TabsContent value="refund">
            <Card className="gap-0 overflow-hidden py-0">
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-muted/50 hover:bg-muted/50">
                        <TableHead className="w-[24%]">Item</TableHead>
                        <TableHead className="w-[8%] text-right">Qty</TableHead>
                        <TableHead className="w-[12%]">Status</TableHead>
                        <TableHead className="w-[18%]">
                          Receipt Reference
                        </TableHead>
                        <TableHead className="w-[14%] text-right">
                          Amount
                        </TableHead>
                        <TableHead className="w-[14%]">Reason</TableHead>
                        <TableHead className="w-[10%]">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {refundItems.map((item) => {
                        const itemDetail = itemDetailOf(item)
                        const itemHrefValue = itemHref(itemDetail?.id, itemDetail)
                        const returnQty = Number(item.quantity ?? 0)
                        const isDone =
                          item.resolution_status?.toLowerCase() === "refunded"

                        return (
                          <TableRow key={item.id}>
                            <TableCell>
                              <ItemNameCell item={item} href={itemHrefValue} />
                            </TableCell>

                            <TableCell className="text-right align-top">
                              <span className="inline-flex items-center gap-1 font-mono font-semibold text-rose-600 tabular-nums dark:text-rose-400">
                                <RotateCcw className="h-3.5 w-3.5" />
                                {formatQuantity(returnQty)}
                              </span>
                            </TableCell>

                            <TableCell className="align-top">
                              <StatusBadge status={item.resolution_status} />
                            </TableCell>

                            <TableCell className="align-top">
                              {item.receipt_number || item.receipt_url ? (
                                <span className="inline-flex items-center gap-1.5 font-mono text-sm text-muted-foreground">
                                  <Receipt className="h-3.5 w-3.5 shrink-0" />
                                  {item.receipt_url ? (
                                    <a
                                      href={item.receipt_url}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="inline-flex items-center gap-1 break-all text-primary hover:underline"
                                    >
                                      {item.receipt_number || "View receipt"}
                                      <ExternalLink className="h-3 w-3 shrink-0" />
                                    </a>
                                  ) : (
                                    <span className="break-all">
                                      {item.receipt_number}
                                    </span>
                                  )}
                                </span>
                              ) : (
                                <span className="text-xs text-muted-foreground">
                                  —
                                </span>
                              )}
                            </TableCell>

                            <TableCell className="text-right align-top">
                              {item.refunded_amount != null ? (
                                <span className="font-mono text-sm font-semibold text-emerald-700 tabular-nums dark:text-emerald-400">
                                  {formatCurrency(Number(item.refunded_amount))}
                                </span>
                              ) : (
                                <span className="text-xs text-muted-foreground">
                                  —
                                </span>
                              )}
                            </TableCell>

                            <TableCell className="align-top">
                              {item.reason ? (
                                <span className="text-xs leading-relaxed break-words text-muted-foreground">
                                  {item.reason}
                                </span>
                              ) : (
                                <span className="text-xs text-muted-foreground">
                                  —
                                </span>
                              )}
                            </TableCell>

                            <TableCell className="align-top">
                              {!canManage ? (
                                <span className="text-xs text-muted-foreground">
                                  —
                                </span>
                              ) : isDone ? (
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => openRefundFor(item.id)}
                                  className="gap-1.5"
                                >
                                  <Pencil className="h-3.5 w-3.5" />
                                  Edit
                                </Button>
                              ) : (
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => openRefundFor(item.id)}
                                  className="gap-1.5 border-emerald-500/50 text-emerald-700 hover:bg-emerald-50 dark:text-emerald-400 dark:hover:bg-emerald-950/40"
                                >
                                  <Wallet className="h-3.5 w-3.5" />
                                  Record Refund
                                </Button>
                              )}
                            </TableCell>
                          </TableRow>
                        )
                      })}

                      {refundItems.length === 0 && (
                        <TableRow>
                          <TableCell
                            colSpan={7}
                            className="h-32 text-center text-muted-foreground"
                          >
                            <div className="flex flex-col items-center justify-center gap-2">
                              <Wallet className="h-8 w-8 text-muted-foreground/50" />
                              <p className="text-sm font-medium">
                                No refund items
                              </p>
                              <p className="text-xs text-muted-foreground/70">
                                No items on this return slip are resolved for a
                                refund.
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

          {/* ── Replace tab ── */}
          <TabsContent value="replace">
            <Card className="gap-0 overflow-hidden py-0">
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-muted/50 hover:bg-muted/50">
                        <TableHead className="w-[22%]">Item</TableHead>
                        <TableHead className="w-[7%] text-right">Qty</TableHead>
                        <TableHead className="w-[11%]">Status</TableHead>
                        <TableHead className="w-[26%]">
                          Replacement Delivery
                        </TableHead>
                        <TableHead className="w-[18%]">Reason</TableHead>
                        <TableHead className="w-[16%]">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {replaceItems.map((item) => {
                        const itemDetail = itemDetailOf(item)
                        const itemHrefValue = itemHref(itemDetail?.id, itemDetail)
                        const returnQty = Number(item.quantity ?? 0)

                        const linkedDeliveryItems = item.delivery_items ?? []
                        const replacedQty = linkedDeliveryItems.reduce(
                          (sum, di) => sum + (Number(di.quantity) || 0),
                          0
                        )
                        const remainingQty = Math.max(
                          returnQty - replacedQty,
                          0
                        )

                        const linkedDeliveries = Array.from(
                          new Map(
                            linkedDeliveryItems
                              .filter((di) => di.delivery)
                              .map((di) => [di.delivery!.id, di.delivery!])
                          ).values()
                        )

                        return (
                          <TableRow key={item.id}>
                            <TableCell>
                              <ItemNameCell item={item} href={itemHrefValue} />
                            </TableCell>

                            <TableCell className="text-right align-top">
                              <div className="flex flex-col items-end gap-0.5">
                                <span className="inline-flex items-center gap-1 font-mono font-semibold text-rose-600 tabular-nums dark:text-rose-400">
                                  <RotateCcw className="h-3.5 w-3.5" />
                                  {formatQuantity(returnQty)}
                                </span>
                                <span className="text-[10px] text-muted-foreground">
                                  {formatQuantity(replacedQty)} replaced
                                </span>
                              </div>
                            </TableCell>

                            <TableCell className="align-top">
                              <StatusBadge status={item.resolution_status} />
                            </TableCell>

                            <TableCell className="align-top">
                              {linkedDeliveries.length === 0 ? (
                                <span className="text-xs text-muted-foreground">
                                  —
                                </span>
                              ) : (
                                <div className="space-y-2">
                                  {linkedDeliveries.map((delivery) => {
                                    const href = replacementHref(delivery.id)

                                    return (
                                      <div
                                        key={delivery.id}
                                        className="flex items-start justify-between gap-2"
                                      >
                                        <div className="space-y-0.5">
                                          {href ? (
                                            <Link
                                              to={href}
                                              className="group inline-flex items-center gap-1.5 font-mono text-sm leading-tight font-bold transition-colors hover:text-primary hover:underline"
                                            >
                                              {delivery.delivery_number ??
                                                shortId(delivery.id)}
                                              <ExternalLink className="h-3 w-3 shrink-0 opacity-60 transition-opacity group-hover:opacity-100" />
                                            </Link>
                                          ) : (
                                            <span className="font-mono text-sm leading-tight font-bold">
                                              {delivery.delivery_number ??
                                                shortId(delivery.id)}
                                            </span>
                                          )}

                                          <p className="text-xs text-muted-foreground">
                                            {formatTimestamp(
                                              delivery.delivered_at
                                            )}
                                          </p>
                                        </div>

                                        {canManage && (
                                          <Button
                                            variant="ghost"
                                            size="sm"
                                            aria-label="Edit replacement delivery"
                                            title="Edit replacement delivery"
                                            onClick={() =>
                                              openEditDelivery(delivery.id)
                                            }
                                            className="h-7 shrink-0 px-2"
                                          >
                                            <Pencil className="h-3.5 w-3.5" />
                                          </Button>
                                        )}
                                      </div>
                                    )
                                  })}
                                </div>
                              )}
                            </TableCell>

                            <TableCell className="align-top">
                              {item.reason ? (
                                <span className="text-xs leading-relaxed break-words text-muted-foreground">
                                  {item.reason}
                                </span>
                              ) : (
                                <span className="text-xs text-muted-foreground">
                                  —
                                </span>
                              )}
                            </TableCell>

                            <TableCell className="align-top">
                              {!canManage ? (
                                <span className="text-xs text-muted-foreground">
                                  —
                                </span>
                              ) : remainingQty > 0 ? (
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => openRecordDelivery(item.id)}
                                  className="gap-1.5 border-sky-500/50 text-sky-700 hover:bg-sky-50 dark:text-sky-400 dark:hover:bg-sky-950/40"
                                >
                                  <Truck className="h-3.5 w-3.5" />
                                  Record Delivery
                                </Button>
                              ) : (
                                <span className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                                  Fully replaced
                                </span>
                              )}
                            </TableCell>
                          </TableRow>
                        )
                      })}

                      {replaceItems.length === 0 && (
                        <TableRow>
                          <TableCell
                            colSpan={6}
                            className="h-32 text-center text-muted-foreground"
                          >
                            <div className="flex flex-col items-center justify-center gap-2">
                              <PackageCheck className="h-8 w-8 text-muted-foreground/50" />
                              <p className="text-sm font-medium">
                                No replacement items
                              </p>
                              <p className="text-xs text-muted-foreground/70">
                                No items on this return slip are resolved for a
                                replacement.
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

      {/* ─── Update Return Slip Dialog ─── */}
      <UpdateReturnSlipFormDialog
        returnSlipID={returnSlip.id}
        open={openUpdate}
        onOpenChange={(v) => {
          setOpenUpdate(v)
          if (!v) onUpdated?.()
        }}
      />

      {/* ─── Record Refund Dialog ─── */}
      <RecordRefundFormDialog
        returnSlipID={returnSlip.id}
        open={openRefund}
        preselectItemID={refundItemID}
        onOpenChange={(v) => {
          setOpenRefund(v)
          if (!v) onUpdated?.()
        }}
      />

      {/* ─── Record / Edit Replacement Delivery Dialog ─── */}
      <RecordReturnDeliveryFormDialog
        returnSlipID={returnSlip.id}
        open={openDelivery}
        preselectItemID={deliveryItemID}
        deliveryID={editDeliveryID}
        onOpenChange={(v) => {
          setOpenDelivery(v)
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
