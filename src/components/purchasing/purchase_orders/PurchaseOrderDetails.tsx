// src/components/purchasing/purchase_orders/PurchaseOrderDetails.tsx
import { useState, useEffect } from "react"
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
  ChevronDown,
  ChevronUp,
  Building2,
  CalendarIcon,
  ClockIcon,
  Package as PackageIcon,
  Users as UsersIcon,
  CreditCard,
  FileText as FileTextIcon,
  Eye,
  Download,
  Receipt as ReceiptIcon,
  ReceiptText,
  Loader2,
  ShieldCheck,
  ShieldX,
  PenLine,
  PhoneIcon,
  HashIcon,
  ShoppingCartIcon,
  Mail,
  Wallet,
  Percent,
  AlertTriangle,
  Truck,
  Ban,
  CheckCircle2,
  PackageCheck,
} from "lucide-react"
import type { PurchaseOrder, PurchaseItem } from "@/types/purchasing.type"
import type { Employee } from "@/types/hris.type"
import { useAuth } from "@/contexts/AuthContext.tsx"
import { MarkCompleteDialog } from "@/components/purchasing/purchase_orders/MarkCompleteDialog.tsx"
import { CreateDeliveryFormDialog } from "@/components/purchasing/deliveries/CreateDeliveryFormDialog"
import { getReceipt } from "@/services/purchasing.service.ts"
import { format } from "date-fns"
import { cn } from "@/lib/utils"
import { Link } from "react-router-dom"

interface PurchaseOrderDetailsProps {
  purchaseOrder: PurchaseOrder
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

const itemStatusVariant: Record<
  string,
  "default" | "secondary" | "destructive" | "outline"
> = {
  pending: "secondary",
  approved: "default",
  declined: "destructive",
  rejected: "destructive",
  cancelled: "outline",
  delivered: "default",
  partially_delivered: "secondary",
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

interface Requestor {
  id: string
  name: string
  first: string
  last: string
  count: number
  contact: string
}

export function PurchaseOrderDetails({
  purchaseOrder,
}: PurchaseOrderDetailsProps) {
  const [PO, setPO] = useState<PurchaseOrder>(purchaseOrder)
  const [showAllRequestors, setShowAllRequestors] = useState<boolean>(false)
  const [openMarkComplete, setOpenMarkComplete] = useState<boolean>(false)

  const [openDelivery, setOpenDelivery] = useState(false)
  const [currentPO, setCurrentPO] = useState<PurchaseOrder | null>(null)

  const { user } = useAuth()

  const [receiptUrl, setReceiptUrl] = useState<string | null>(null)
  const [receiptContentType, setReceiptContentType] = useState<string | null>(
    null
  )
  const [isReceiptLoading, setIsReceiptLoading] = useState<boolean>(false)
  const [receiptError, setReceiptError] = useState<string | null>(null)

  const hasReceipt = !!PO.receipt

  useEffect(() => {
    setPO(purchaseOrder)
  }, [purchaseOrder])

  useEffect(() => {
    if (!hasReceipt) {
      setReceiptUrl(null)
      setReceiptContentType(null)
      return
    }

    const loadReceipt = async () => {
      setIsReceiptLoading(true)
      setReceiptError(null)

      try {
        const result = await getReceipt(PO.id)
        setReceiptUrl(result.url)
        setReceiptContentType(result.contentType)
      } catch {
        setReceiptError("Failed to load receipt")
        setReceiptUrl(null)
      } finally {
        setIsReceiptLoading(false)
      }
    }

    loadReceipt()
  }, [PO.id, hasReceipt])

  if (!PO) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <p className="text-muted-foreground">Purchase order not found.</p>
      </div>
    )
  }

  const total = parseFloat(PO.total) || 0
  const subTotal = parseFloat(PO.sub_total) || 0
  const taxPercentage = PO.tax_percentage || 0

  const supplier = PO.supplier
  const status = PO.status?.toLowerCase() || "draft"
  const statusBadgeVariant = statusVariant[status] || "outline"

  const formatDate = (dateString?: string | null) => {
    if (!dateString) return "—"
    try {
      return format(new Date(dateString), "MMM d, yyyy")
    } catch {
      return dateString
    }
  }

  const formatDateTime = (dateString?: string | null) => {
    if (!dateString) return "—"
    try {
      return format(
        new Date(dateString.replace(" ", "T")),
        "MMM d, yyyy · h:mm a"
      )
    } catch {
      return dateString
    }
  }

  const createdDate = PO.created_at
    ? format(new Date(PO.created_at), "MMM d, yyyy · h:mm a")
    : "N/A"

  const totalItems = PO.purchase_items?.length ?? 0
  const totalQuantity = (PO.purchase_items ?? []).reduce(
    (sum, item) => sum + (parseFloat(item.quantity) || 0),
    0
  )
  const formatQuantity = (value: number) =>
    value % 1 === 0 ? value.toFixed(0) : String(value)

  const approvedBy = PO.approved_by as Employee | null | undefined
  const preparedBy = PO.prepared_by as Employee | null | undefined
  const declinedBy = PO.declined_by as Employee | null | undefined

  const preparedName = preparedBy
    ? [preparedBy.f_name, preparedBy.l_name].filter(Boolean).join(" ")
    : "—"
  const approvedName = approvedBy
    ? [approvedBy.f_name, approvedBy.l_name].filter(Boolean).join(" ")
    : "Pending approval"
  const declinedName = declinedBy
    ? [declinedBy.f_name, declinedBy.l_name].filter(Boolean).join(" ")
    : "—"

  const requestorsMap = new Map<
    string,
    Omit<Requestor, "count"> & { _reqs: Set<string> }
  >()
  PO.purchase_items?.forEach((pi) => {
    pi.request_items?.forEach((ri) => {
      const emp = ri.request?.employee
      if (emp && emp.id) {
        if (!requestorsMap.has(emp.id)) {
          requestorsMap.set(emp.id, {
            id: emp.id,
            name: [emp.f_name, emp.l_name].filter(Boolean).join(" "),
            first: emp.f_name ?? "",
            last: emp.l_name ?? "",
            contact: emp.contact_number ?? "",
            _reqs: new Set<string>(),
          })
        }
        const entry = requestorsMap.get(emp.id)!
        if (ri.request?.id != null) entry._reqs.add(String(ri.request.id))
      }
    })
  })
  const requestors: Requestor[] = Array.from(requestorsMap.values()).map(
    (r) => ({
      id: r.id,
      name: r.name,
      first: r.first,
      last: r.last,
      contact: r.contact,
      count: r._reqs.size,
    })
  )
  const visibleRequestors = showAllRequestors
    ? requestors
    : requestors.slice(0, 4)
  const hasMoreRequestors = requestors.length > 4

  const formatCurrency = (value: number) =>
    new Intl.NumberFormat("en-PH", {
      style: "currency",
      currency: "PHP",
    }).format(value)

  const getRequestNumbers = (purchaseItem: PurchaseItem) => {
    if (
      !purchaseItem.request_items ||
      purchaseItem.request_items.length === 0
    ) {
      return null
    }
    const uniqueRequests = new Map<string | number, string>()
    purchaseItem.request_items.forEach((ri) => {
      if (ri.request?.request_number) {
        uniqueRequests.set(ri.request.id, ri.request.request_number)
      }
    })
    return Array.from(uniqueRequests.values())
  }

  const isPdf =
    receiptContentType?.includes("pdf") ||
    PO.receipt?.toLowerCase().endsWith(".pdf")

  const handleDownload = () => {
    if (!receiptUrl) return
    const link = document.createElement("a")
    link.href = receiptUrl
    const ext = PO.receipt?.split(".").pop() || (isPdf ? "pdf" : "jpg")
    link.download = `receipt-${PO.po_number}.${ext}`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  const handleOpenInNewTab = () => {
    if (!receiptUrl) return
    window.open(receiptUrl, "_blank")
  }

  const isPending = status === "pending"
  const isRejected = status === "declined"
  const isCompleted = status === "completed"
  const hasReceiptNumber =
    typeof PO.receipt_number === "string" && PO.receipt_number.trim().length > 0

  const accentColor =
    statusBadgeVariant === "destructive" ? "bg-destructive" : "bg-primary"

  const sortedItems = [...(PO.purchase_items ?? [])]
  const deliveries = PO.deliveries ?? []

  const roleSegment =
    user?.active_role === "property_custodian" ? "pc" : user?.active_role

  const canCreateDelivery =
    PO.status === "approved" || PO.status === "partially_delivered"

  return (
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
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <Badge
                variant={statusBadgeVariant}
                className="gap-1.5 rounded-full text-xs font-medium capitalize"
              >
                <span
                  className={cn(
                    "h-1.5 w-1.5 rounded-full bg-current",
                    isPending && "animate-pulse"
                  )}
                />
                {status}
              </Badge>
            </div>

            <div>
              <p className="text-xs font-medium tracking-[0.2em] text-muted-foreground uppercase">
                Purchase Order
              </p>
              <h1 className="mt-1 font-mono text-3xl font-semibold tracking-tight sm:text-4xl">
                {PO.po_number}
              </h1>

              {/* Receipt number pill — below PO number, only when completed */}
              {isCompleted && hasReceiptNumber && (
                <div className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-xs">
                  <ReceiptText className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
                  <span className="text-[10px] font-semibold tracking-wider text-emerald-700 uppercase dark:text-emerald-400">
                    Receipt
                  </span>
                  <span className="font-mono font-semibold text-emerald-700 dark:text-emerald-300">
                    {PO.receipt_number}
                  </span>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
              <span className="flex items-center gap-1.5">
                <CalendarIcon className="h-3.5 w-3.5" />
                Created {createdDate}
              </span>
              {PO.due_date && (
                <span className="flex items-center gap-1.5">
                  <ClockIcon className="h-3.5 w-3.5" />
                  Due {formatDate(PO.due_date)}
                </span>
              )}
            </div>
          </div>

          <div className="flex shrink-0 flex-col items-stretch gap-3 sm:flex-row sm:items-start lg:flex-col lg:items-end">
            <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto sm:justify-end lg:w-[300px] lg:justify-end">
              {PO.status === "approved" &&
                user?.active_role === "property_custodian" && (
                  <Button
                    size="sm"
                    className="cursor-pointer gap-1.5 shadow-sm"
                    onClick={() => setOpenMarkComplete(true)}
                  >
                    <ShoppingCartIcon className="h-4 w-4" />
                    Mark As Complete
                  </Button>
                )}

              {canCreateDelivery && (
                <Button
                  type="button"
                  size="sm"
                  onClick={() => {
                    setCurrentPO(PO)
                    setOpenDelivery(true)
                  }}
                  className="cursor-pointer gap-1.5 bg-blue-600 shadow-sm transition-all hover:bg-blue-700 hover:shadow-md active:scale-[0.98]"
                >
                  <Truck className="h-4 w-4" />
                  Create Delivery
                </Button>
              )}
            </div>

            <div className="flex w-full flex-col gap-2 sm:w-[300px]">
              <div className="flex items-center gap-3 rounded-lg border bg-background/70 px-3 py-2.5 backdrop-blur">
                <Avatar className="h-10 w-10 shrink-0 ring-2 ring-background">
                  <AvatarFallback className="bg-blue-500/10 text-xs font-semibold text-blue-700 dark:text-blue-400">
                    {preparedBy
                      ? initials(preparedBy.f_name, preparedBy.l_name)
                      : "—"}
                  </AvatarFallback>
                </Avatar>
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-1 text-[9px] font-semibold tracking-wider text-blue-700 uppercase dark:text-blue-400">
                    <PenLine className="h-2.5 w-2.5" />
                    Prepared By
                  </p>
                  <p className="text-sm leading-tight font-medium break-words">
                    {preparedName}
                  </p>
                </div>
              </div>

              <div
                className={cn(
                  "flex items-center gap-3 rounded-lg border bg-background/70 px-3 py-2.5 backdrop-blur",
                  isRejected && "border-destructive/30 bg-destructive/5"
                )}
              >
                <Avatar className="h-10 w-10 shrink-0 ring-2 ring-background">
                  <AvatarFallback
                    className={cn(
                      "text-xs font-semibold",
                      isRejected
                        ? "bg-destructive/10 text-destructive"
                        : approvedBy
                          ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                          : "bg-muted text-muted-foreground"
                    )}
                  >
                    {isRejected ? (
                      declinedBy ? (
                        initials(declinedBy.f_name, declinedBy.l_name)
                      ) : (
                        <ShieldX className="h-4 w-4" />
                      )
                    ) : approvedBy ? (
                      initials(approvedBy.f_name, approvedBy.l_name)
                    ) : (
                      "—"
                    )}
                  </AvatarFallback>
                </Avatar>
                <div className="min-w-0 flex-1">
                  <p
                    className={cn(
                      "flex items-center gap-1 text-[9px] font-semibold tracking-wider uppercase",
                      isRejected
                        ? "text-destructive"
                        : approvedBy
                          ? "text-emerald-700 dark:text-emerald-400"
                          : "text-muted-foreground"
                    )}
                  >
                    {isRejected ? (
                      <ShieldX className="h-2.5 w-2.5" />
                    ) : (
                      <ShieldCheck className="h-2.5 w-2.5" />
                    )}
                    {isRejected ? "Declined By" : "Approved By"}
                  </p>
                  <p
                    className={cn(
                      "text-sm leading-tight font-medium break-words",
                      isRejected && "text-destructive"
                    )}
                  >
                    {isRejected ? declinedName : approvedName}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* ─── PO-level decline reason banner ─── */}
        {isRejected && PO.declined_reason && (
          <div className="relative mt-6 flex items-start gap-3 rounded-xl border border-destructive/30 bg-destructive/5 p-4">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-destructive/10">
              <AlertTriangle className="h-4 w-4 text-destructive" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[10px] font-semibold tracking-wider text-destructive uppercase">
                Reason for Decline
              </p>
              <p className="mt-0.5 text-sm leading-relaxed break-words text-destructive/90">
                {PO.declined_reason}
              </p>
            </div>
          </div>
        )}

        <div className="relative mt-8 grid grid-cols-2 gap-px overflow-hidden rounded-xl border bg-border sm:grid-cols-3 lg:grid-cols-6">
          <Stat label="Items" value={String(totalItems)} icon={PackageIcon} />
          <Stat
            label="Total Qty"
            value={formatQuantity(totalQuantity)}
            icon={HashIcon}
          />
          <Stat
            label="Subtotal"
            value={formatCurrency(subTotal)}
            icon={FileTextIcon}
          />
          <Stat label="Tax" value={`${taxPercentage}%`} icon={Percent} />
          <Stat
            label="Total"
            value={formatCurrency(total)}
            icon={CreditCard}
            accent
          />
          <Stat
            label="Payment"
            value={
              PO.mode_of_payment
                ? PO.mode_of_payment.replace("_", " ").toUpperCase()
                : "—"
            }
            icon={Wallet}
          />
        </div>

        <div className="relative mt-6 border-t" />

        <div className="relative mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="border-l-2 border-primary/20 pl-4">
            <div className="mb-3 flex items-center gap-2 text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
              <Building2 className="h-3.5 w-3.5" />
              Supplier
            </div>

            <div className="mb-3 flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10">
                <Building2 className="h-5 w-5 text-primary" />
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold">
                  {supplier?.name || "—"}
                </p>
                {supplier?.since && (
                  <p className="text-xs text-muted-foreground">
                    Supplier since {supplier.since}
                  </p>
                )}
              </div>
            </div>

            <dl className="space-y-2 text-sm">
              {supplier?.contact_person && (
                <div className="flex items-start gap-2">
                  <dt className="w-20 shrink-0 text-xs text-muted-foreground">
                    Contact
                  </dt>
                  <dd className="min-w-0 flex-1 truncate text-sm">
                    {supplier.contact_person}
                  </dd>
                </div>
              )}
              {supplier?.contact_number && (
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
              {supplier?.email && (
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
              {supplier?.address && (
                <div className="flex items-start gap-2">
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

          <div className="border-l-2 border-muted pl-4">
            <div className="mb-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
                <UsersIcon className="h-3.5 w-3.5" />
                Requestors
              </div>
              {requestors.length > 0 && (
                <Badge variant="outline" className="h-5 px-1.5 text-[10px]">
                  {requestors.length}
                </Badge>
              )}
            </div>

            {requestors.length === 0 ? (
              <p className="py-2 text-sm text-muted-foreground">
                No request items linked to this PO
              </p>
            ) : (
              <>
                <div
                  className={cn(
                    "grid gap-1",
                    visibleRequestors.length > 1
                      ? "grid-cols-1 sm:grid-cols-2"
                      : "grid-cols-1"
                  )}
                >
                  {visibleRequestors.map((r) => (
                    <div
                      key={r.id}
                      className="flex items-center gap-3 rounded-lg px-1 py-1.5 transition-colors hover:bg-muted/40"
                    >
                      <Avatar className="h-8 w-8 shrink-0">
                        <AvatarFallback
                          className={cn(
                            "text-[10px] font-semibold text-white",
                            toneFor(r.id)
                          )}
                        >
                          {initials(r.first, r.last)}
                        </AvatarFallback>
                      </Avatar>

                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm leading-tight font-medium">
                          {r.name || "—"}
                        </p>
                        <p className="flex items-center gap-1 truncate text-xs leading-tight text-muted-foreground">
                          <PhoneIcon className="h-2.5 w-2.5 shrink-0" />
                          {r.contact || "No contact on file"}
                        </p>
                      </div>

                      <span
                        className="flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-primary/10 px-1.5 font-mono text-[10px] font-semibold text-primary tabular-nums"
                        title={`${r.count} request${r.count !== 1 ? "s" : ""}`}
                      >
                        {r.count}
                      </span>
                    </div>
                  ))}
                </div>

                {hasMoreRequestors && (
                  <div className="mt-1 flex justify-start">
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-7 px-2 text-xs font-medium"
                      onClick={() => setShowAllRequestors((v) => !v)}
                    >
                      {showAllRequestors ? (
                        <>
                          Show less
                          <ChevronUp className="ml-1 h-3 w-3" />
                        </>
                      ) : (
                        <>
                          Show {requestors.length - 4} more
                          <ChevronDown className="ml-1 h-3 w-3" />
                        </>
                      )}
                    </Button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {/* ─── Deliveries (1/4) + Purchase Items (3/4) ─── */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-4">
        <div className="lg:col-span-1">
          <div className="mb-4 flex items-baseline justify-between">
            <h2 className="flex items-center gap-2 text-lg font-semibold tracking-tight">
              <Truck className="h-4 w-4 text-muted-foreground" />
              Deliveries
            </h2>
            <span className="text-xs text-muted-foreground">
              {deliveries.length}
            </span>
          </div>

          <Card className="gap-0 overflow-hidden py-0">
            <CardContent className="p-0">
              {deliveries.length === 0 ? (
                <div className="flex flex-col items-center justify-center px-4 py-10 text-center">
                  <div className="mb-3 rounded-full bg-muted p-3">
                    <Truck className="h-5 w-5 text-muted-foreground" />
                  </div>
                  <p className="text-sm font-medium text-foreground">
                    No deliveries yet
                  </p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    Create one from the header above.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-border">
                  {deliveries.map((delivery) => (
                    <Link
                      key={delivery.id}
                      to={`/${roleSegment}/deliveries/${delivery.id}`}
                      className="block px-4 py-3 transition-colors hover:bg-muted/40"
                    >
                      <div className="font-mono text-sm font-semibold">
                        {delivery.delivery_number}
                      </div>
                      <div className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
                        <ClockIcon className="h-3 w-3 shrink-0" />
                        <span className="truncate">
                          {formatDateTime(delivery.delivered_at)}
                        </span>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="lg:col-span-3">
          <div className="mb-4 flex items-baseline justify-between">
            <h2 className="text-lg font-semibold tracking-tight">
              Purchase Items
            </h2>
            <span className="text-xs text-muted-foreground">
              {totalItems} item{totalItems !== 1 ? "s" : ""}
            </span>
          </div>

          <Card className="gap-0 overflow-hidden py-0">
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/50 hover:bg-muted/50">
                      <TableHead className="w-[24%]">Item</TableHead>
                      <TableHead className="w-[22%]">Description</TableHead>
                      <TableHead className="w-[8%] text-right">Qty</TableHead>
                      <TableHead className="w-[14%] text-right">
                        Unit Price
                      </TableHead>
                      <TableHead className="w-[12%] text-right">
                        Total
                      </TableHead>
                      <TableHead className="w-[12%] text-center">
                        Status
                      </TableHead>
                      <TableHead className="w-[8%]">Requests</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {sortedItems.map((item) => {
                      const itemDetail = item.item_detail
                      const quantity = parseFloat(item.quantity) || 0
                      const unitPrice = parseFloat(item.unit_price) || 0
                      const totalPrice = parseFloat(item.total) || 0
                      const requestNumbers = getRequestNumbers(item)

                      const itemStatus = item.status?.toLowerCase() || "pending"
                      const itemStatusBadge =
                        itemStatusVariant[itemStatus] || "outline"

                      const isItemDeclined =
                        itemStatus === "declined" || itemStatus === "rejected"

                      const declineReason = isItemDeclined
                        ? (item.declined_reason?.trim() ?? null)
                        : null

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
                            {formatQuantity(quantity)}
                          </TableCell>

                          <TableCell className="text-right align-top font-mono tabular-nums">
                            {formatCurrency(unitPrice)}
                          </TableCell>

                          <TableCell className="text-right align-top font-medium tabular-nums">
                            {formatCurrency(totalPrice)}
                          </TableCell>

                          <TableCell className="align-top">
                            <div className="flex flex-col items-center gap-1.5">
                              <Badge
                                variant={itemStatusBadge}
                                className="gap-1 capitalize"
                              >
                                {itemStatus === "delivered" && (
                                  <PackageCheck className="h-3 w-3" />
                                )}
                                {itemStatus === "partially_delivered" && (
                                  <Truck className="h-3 w-3" />
                                )}
                                {itemStatus === "approved" && (
                                  <CheckCircle2 className="h-3 w-3" />
                                )}
                                {isItemDeclined && <Ban className="h-3 w-3" />}
                                {itemStatus.replace("_", " ")}
                              </Badge>

                              {isItemDeclined && declineReason && (
                                <div
                                  className="w-full max-w-[180px] rounded-md border border-destructive/30 bg-destructive/5 px-2 py-1"
                                  title={declineReason}
                                >
                                  <p className="line-clamp-2 text-left text-[10px] leading-snug break-words text-destructive">
                                    {declineReason}
                                  </p>
                                </div>
                              )}
                            </div>
                          </TableCell>

                          <TableCell className="align-top">
                            {requestNumbers && requestNumbers.length > 0 ? (
                              <div className="flex flex-wrap gap-1">
                                {requestNumbers.map((reqNum) => (
                                  <span
                                    key={reqNum}
                                    className="inline-block rounded border bg-muted/50 px-1.5 py-0.5 text-[10px] text-muted-foreground"
                                  >
                                    {reqNum}
                                  </span>
                                ))}
                              </div>
                            ) : (
                              <span className="text-[10px] text-muted-foreground">
                                —
                              </span>
                            )}
                          </TableCell>
                        </TableRow>
                      )
                    })}
                    {sortedItems.length === 0 && (
                      <TableRow>
                        <TableCell
                          colSpan={7}
                          className="h-32 text-center text-muted-foreground"
                        >
                          No items in this purchase order.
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

      {/* ─── Receipt ─── */}
      {hasReceipt && (
        <div>
          <div className="mb-4 flex items-baseline justify-between">
            <h2 className="flex items-center gap-2 text-lg font-semibold tracking-tight">
              <ReceiptIcon className="h-4 w-4 text-muted-foreground" />
              Receipt
            </h2>
            <Badge variant="outline" className="text-xs">
              {isPdf ? "PDF" : "Image"}
            </Badge>
          </div>

          <Card className="gap-0 overflow-hidden py-0">
            <CardContent className="p-5">
              {isReceiptLoading ? (
                <div className="flex h-[200px] w-full items-center justify-center rounded-lg border bg-muted/20">
                  <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                </div>
              ) : receiptError ? (
                <div className="flex h-[200px] w-full items-center justify-center rounded-lg border bg-destructive/10 text-destructive">
                  <p className="text-sm">{receiptError}</p>
                </div>
              ) : receiptUrl ? (
                <div className="flex flex-col items-center gap-3">
                  {isPdf ? (
                    <div className="w-full rounded-lg border bg-muted/20 p-2">
                      <iframe
                        src={receiptUrl}
                        className="h-[500px] w-full rounded"
                        title="Receipt PDF"
                      />
                    </div>
                  ) : (
                    <img
                      src={receiptUrl}
                      alt="Receipt"
                      className="max-h-[500px] rounded-lg border object-contain shadow-sm"
                    />
                  )}
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleOpenInNewTab}
                    >
                      <Eye className="mr-1 h-4 w-4" />
                      Open in New Tab
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleDownload}
                    >
                      <Download className="mr-1 h-4 w-4" />
                      Download
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="flex h-[200px] w-full items-center justify-center rounded-lg border bg-muted/20 text-muted-foreground">
                  <p className="text-sm">No receipt available</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      <MarkCompleteDialog
        open={openMarkComplete}
        setOpen={setOpenMarkComplete}
        purchaseOrder={PO}
        setPurchaseOrder={setPO}
      />

      {currentPO && (
        <CreateDeliveryFormDialog
          purchase_order_id={currentPO.id}
          open={openDelivery}
          setOpen={setOpenDelivery}
        />
      )}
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
