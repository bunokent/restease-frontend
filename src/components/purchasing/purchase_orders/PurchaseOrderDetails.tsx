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
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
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
  ShieldCheck,
  ShieldX,
  PenLine,
  PhoneIcon,
  HashIcon,
  Mail,
  Wallet,
  Percent,
  AlertTriangle,
  Truck,
  Ban,
  CheckCircle2,
  PackageCheck,
  MessageSquareText,
  Receipt,
  Download,
  Eye,
  MoreHorizontal,
  Loader2,
} from "lucide-react"
import type {
  Invoice,
  PaymentPurchase,
  PurchaseOrder,
  PurchaseItem,
} from "@/types/purchasing.type"
import type { Employee } from "@/types/hris.type"
import type { CashDisbursementRequest } from "@/types/requisition.type"
import { useAuth } from "@/contexts/AuthContext.tsx"
import { CreateDeliveryFormDialog } from "@/components/purchasing/deliveries/CreateDeliveryFormDialog"
import { cancelPO, downloadPurchaseOrderPdf } from "@/services/purchasing.service"
import type { AxiosError } from "axios"
import { toast } from "sonner"
import { format } from "date-fns"
import { cn } from "@/lib/utils"
import {
  invoiceDisplayStatus,
  invoiceStatusClass,
  invoiceStatusLabel,
} from "@/lib/invoiceStatus"
import { Link, useRevalidator } from "react-router-dom"
import PurchaseOrderUpdates from "./PurchaseOrderUpdates"
import PurchaseOrderDisbursements from "./PurchaseOrderDisbursements"
import PurchaseOrderDeliveriesTable from "./PurchaseOrderDeliveriesTable"
import PurchaseOrderOnPurchaseDeliveriesTable from "./PurchaseOrderOnPurchaseDeliveriesTable"
import PurchaseOrderDisbursementViewDialog from "./PurchaseOrderDisbursementViewDialog"
import PurchaseOrderDisbursementUpdateDialog from "./PurchaseOrderDisbursementUpdateDialog"
import CreatePurchaseOrderDisbursementDialog from "./CreatePurchaseOrderDisbursementDialog"
import CancelRemainingDialog from "./CancelRemainingDialog"
import PurchasePaymentViewDialog from "@/components/purchasing/purchase_payments/PurchasePaymentViewDialog"
import InvoiceViewDialog from "@/components/purchasing/purchase_payments/InvoiceViewDialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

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
  const [cancelItem, setCancelItem] = useState<PurchaseItem | null>(null)

  const [openDelivery, setOpenDelivery] = useState(false)
  const [currentPO, setCurrentPO] = useState<PurchaseOrder | null>(null)
  const [isDownloading, setIsDownloading] = useState(false)

  const [viewDisbursement, setViewDisbursement] =
    useState<CashDisbursementRequest | null>(null)
  const [editDisbursement, setEditDisbursement] =
    useState<CashDisbursementRequest | null>(null)
  const [openEditDisbursement, setOpenEditDisbursement] = useState(false)
  const [openCreateDisbursement, setOpenCreateDisbursement] = useState(false)

  const [openCancelPO, setOpenCancelPO] = useState(false)
  const [cancelConfirm, setCancelConfirm] = useState("")
  const [cancelReason, setCancelReason] = useState("")
  const [isCancelling, setIsCancelling] = useState(false)

  const [viewPayment, setViewPayment] = useState<PaymentPurchase | null>(null)
  const [viewInvoiceId, setViewInvoiceId] = useState<string | null>(null)

  const revalidator = useRevalidator()
  const refresh = () => revalidator.revalidate()

  const { user } = useAuth()

  const handleDownloadPdf = async () => {
    try {
      setIsDownloading(true)
      await downloadPurchaseOrderPdf(PO.id, PO.po_number)
      toast.success("Purchase order PDF downloaded")
    } catch {
      toast.error("Failed to download purchase order PDF")
    } finally {
      setIsDownloading(false)
    }
  }

  const cancelConfirmValid = cancelConfirm.trim().toUpperCase() === "CONFIRM"
  const cancelReasonValid = cancelReason.trim().length >= 3

  const handleCancelPO = async () => {
    if (!cancelConfirmValid || !cancelReasonValid) return

    const reason = cancelReason.trim()

    try {
      setIsCancelling(true)
      const response = await cancelPO(PO.id, reason)
      toast.success(response?.message ?? "Purchase order cancelled.")
      setOpenCancelPO(false)
      setCancelConfirm("")
      setCancelReason("")
      setPO((prev) => ({ ...prev, status: "cancelled", cancel_reason: reason }))
      refresh()
    } catch (error) {
      const axiosError = error as AxiosError<{
        message?: string
        errors?: Record<string, string[]>
      }>
      toast.error(
        axiosError.response?.data?.errors?.cancel_reason?.[0] ??
          axiosError.response?.data?.message ??
          "Failed to cancel the purchase order."
      )
    } finally {
      setIsCancelling(false)
    }
  }

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPO(purchaseOrder)
  }, [purchaseOrder])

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
  const shippingCharge = parseFloat(PO.shipping_charge) || 0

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

  const isPending = status === "pending"
  const isRejected = status === "declined"
  const isCancelled = status === "cancelled"

  const accentColor =
    statusBadgeVariant === "destructive" ? "bg-destructive" : "bg-primary"

  const sortedItems = [...(PO.purchase_items ?? [])]
  const deliveries = PO.deliveries ?? []
  const paymentRecords = PO.payment_purchases ?? []
  const isNet = PO.payment_terms === "net_15"
  const isOnPurchase = PO.payment_terms === "on_purchase"

  // Net 15 orders raise one invoice per delivery, so the two records are
  // presented together in a single paginated table.
  const showCombinedDeliveries = isNet && deliveries.length > 0

  const invoices = PO.invoices ?? []
  const isFullyPaid =
    isNet &&
    invoices.length > 0 &&
    invoices.every(
      (invoice: Invoice) => invoice.payment_status?.toLowerCase() === "paid"
    )

  // A purchase order is globally "short" when any of its lines was closed with
  // a shortfall (fulfillment_status = cancelled_remaining). A cancelled order is
  // not short - every line was intentionally released, so the badge is hidden.
  const isShort =
    status !== "cancelled" &&
    sortedItems.some(
      (item) => item.fulfillment_status === "cancelled_remaining"
    )

  const roleSegment =
    user?.active_role === "property_custodian" ? "pc" : user?.active_role

  // An administrator reviews purchase orders but never mutates them; only the
  // property custodian records deliveries, raises disbursements and closes
  // lines short.
  const isPropertyCustodian = user?.active_role === "property_custodian"

  const canCreateDelivery =
    (status === "approved" || status === "partially_delivered") &&
    isPropertyCustodian

  const canDownloadPdf = ["approved", "partially_delivered", "completed"].includes(
    status
  )

  // The money already committed to pay for this order. Once it covers the
  // order total there is nothing left to fund, so the fallback request is
  // hidden.
  const disbursedTotal = Number(PO.disbursed_total ?? 0)
  const isFullyDisbursed = total > 0 && disbursedTotal + 1e-9 >= total

  // The manual fallback for a price mismatch — only pay-on-purchase orders
  // are settled by cash, only once approved, and only the property custodian
  // raises it (an administrator only views purchase orders).
  const canCreateDisbursement =
    status === "approved" &&
    PO.payment_terms === "on_purchase" &&
    isPropertyCustodian &&
    !isFullyDisbursed

  // A whole order can only be cancelled while it is still open for ordering
  // (pending/approved) and nothing has been delivered against it. Only the
  // property custodian cancels; admins only review.
  const canCancelPO =
    isPropertyCustodian &&
    (status === "pending" || status === "approved") &&
    deliveries.length === 0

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

              {isShort && (
                <Badge
                  variant="destructive"
                  className="gap-1.5 rounded-full text-xs font-medium"
                >
                  <AlertTriangle className="h-3 w-3" />
                  Short
                </Badge>
              )}

              {isFullyPaid && (
                <Badge className="gap-1.5 rounded-full border-emerald-500/30 bg-emerald-600 text-xs font-medium text-white">
                  <CheckCircle2 className="h-3 w-3" />
                  Paid
                </Badge>
              )}
            </div>

            <div>
              <p className="text-xs font-medium tracking-[0.2em] text-muted-foreground uppercase">
                Purchase Order
              </p>
              <h1 className="mt-1 font-mono text-3xl font-semibold tracking-tight sm:text-4xl">
                {PO.po_number}
              </h1>
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
              <span className="flex items-center gap-1.5">
                <CalendarIcon className="h-3.5 w-3.5" />
                Created {createdDate}
              </span>
              {PO.needed_at && (
                <span className="flex items-center gap-1.5">
                  <ClockIcon className="h-3.5 w-3.5" />
                  Needed {formatDate(PO.needed_at)}
                </span>
              )}
            </div>

            {isOnPurchase && paymentRecords.length > 0 && (
              <div className="flex flex-wrap gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setViewPayment(paymentRecords[0])}
                  className="group flex min-w-[210px] cursor-pointer items-center gap-3 rounded-xl border border-emerald-500/30 bg-gradient-to-r from-emerald-500/10 via-emerald-500/5 to-transparent px-4 py-3 text-left shadow-sm transition-all hover:border-emerald-500/50 hover:from-emerald-500/20 hover:shadow-md active:scale-[0.99]"
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-600 ring-1 ring-emerald-500/25 dark:text-emerald-400">
                    <Receipt className="h-4 w-4" />
                  </span>
                  <span className="flex min-w-0 flex-col leading-tight">
                    <span className="text-[10px] font-semibold tracking-wider text-emerald-700/70 uppercase dark:text-emerald-400/70">
                      Payment
                    </span>
                    <span className="text-sm font-semibold tabular-nums">
                      {formatCurrency(
                        Number(paymentRecords[0].amount_paid) || 0
                      )}
                    </span>
                    <span className="truncate text-[11px] text-muted-foreground">
                      {paymentRecords[0].paid_at
                        ? format(
                            new Date(paymentRecords[0].paid_at),
                            "MMM d, yyyy"
                          )
                        : "Recorded"}
                    </span>
                  </span>
                  <Eye className="ml-1 h-4 w-4 shrink-0 text-muted-foreground/60 transition-colors group-hover:text-emerald-600 dark:group-hover:text-emerald-400" />
                </button>
              </div>
            )}
          </div>

          <div className="flex shrink-0 flex-col items-stretch gap-3 sm:flex-row sm:items-start lg:flex-col lg:items-end">
            <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto sm:justify-end lg:w-[300px] lg:justify-end">
              {canDownloadPdf && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={handleDownloadPdf}
                  disabled={isDownloading}
                  className="cursor-pointer gap-1.5 shadow-sm transition-all active:scale-[0.98]"
                >
                  <Download className="h-4 w-4" />
                  {isDownloading ? "Downloading…" : "Download PDF"}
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
                  Record Delivery
                </Button>
              )}

              {canCreateDisbursement && (
                <Button
                  type="button"
                  size="sm"
                  onClick={() => setOpenCreateDisbursement(true)}
                  className="cursor-pointer gap-1.5 bg-emerald-600 shadow-sm transition-all hover:bg-emerald-700 hover:shadow-md active:scale-[0.98]"
                >
                  <Wallet className="h-4 w-4" />
                  Request Cash Disbursement
                </Button>
              )}

              {canCancelPO && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => setOpenCancelPO(true)}
                  className="cursor-pointer gap-1.5 text-destructive shadow-sm transition-all hover:bg-destructive/10 hover:text-destructive active:scale-[0.98]"
                >
                  <Ban className="h-4 w-4" />
                  Cancel PO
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
                  {!isRejected && PO.approved_at && (
                    <p className="mt-0.5 text-[11px] text-muted-foreground">
                      {formatDateTime(PO.approved_at)}
                    </p>
                  )}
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

        {/* ─── PO-level cancellation reason banner ─── */}
        {isCancelled && PO.cancel_reason && (
          <div className="relative mt-6 flex items-start gap-3 rounded-xl border border-amber-500/30 bg-amber-500/5 p-4">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-500/10">
              <Ban className="h-4 w-4 text-amber-600 dark:text-amber-400" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[10px] font-semibold tracking-wider text-amber-700 uppercase dark:text-amber-400">
                Reason for Cancellation
              </p>
              <p className="mt-0.5 text-sm leading-relaxed break-words text-amber-700/90 dark:text-amber-400/90">
                {PO.cancel_reason}
              </p>
            </div>
          </div>
        )}

        <div className="relative mt-8 grid grid-cols-2 gap-px overflow-hidden rounded-xl border bg-border sm:grid-cols-3 lg:grid-cols-4">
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
            label="Shipping"
            value={formatCurrency(shippingCharge)}
            icon={Truck}
          />
          <Stat
            label="Total"
            value={formatCurrency(total)}
            icon={CreditCard}
            accent
          />
          <Stat
            label="Payment Method"
            value={PO.payment_method ? PO.payment_method.toUpperCase() : "—"}
            icon={Wallet}
          />
          <Stat
            label="Payment Terms"
            value={
              PO.payment_terms
                ? PO.payment_terms === "on_purchase"
                  ? "Pay on Purchase"
                  : "Net 15"
                : "—"
            }
            icon={Receipt}
          />
        </div>

        {/* ─── Remarks (shown only when present) ─── */}
        {PO.remarks && PO.remarks.trim() !== "" && (
          <div className="relative mt-6 overflow-hidden rounded-xl border bg-background/70 backdrop-blur">
            <div className="flex items-stretch">
              <div className="flex w-1 shrink-0 bg-primary/60" />
              <div className="flex flex-1 items-start gap-3 p-4">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10">
                  <MessageSquareText className="h-4 w-4 text-primary" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
                    Remarks
                  </p>
                  <p className="mt-1 text-sm leading-relaxed break-words whitespace-pre-wrap">
                    {PO.remarks}
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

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

      {/* ─── Purchase Items, then Deliveries below ─── */}
      <div className="space-y-6">
        <div>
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
                      <TableHead className="w-[22%]">Item</TableHead>
                      <TableHead className="w-[16%]">Description</TableHead>
                      <TableHead className="w-[7%] text-right">Qty</TableHead>
                      <TableHead className="w-[8%] text-right">
                        Delivered
                      </TableHead>
                      <TableHead className="w-[12%] text-right">
                        Unit Price
                      </TableHead>
                      <TableHead className="w-[10%] text-right">
                        Total
                      </TableHead>
                      <TableHead className="w-[13%] text-center">
                        Status
                      </TableHead>
                      <TableHead className="w-[8%]">Requests</TableHead>
                      <TableHead className="w-[4%] text-right">
                        <span className="sr-only">Actions</span>
                      </TableHead>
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

                      const canCancelRemaining =
                        isPropertyCustodian &&
                        !item.fulfillment_status &&
                        (itemStatus === "approved" ||
                          itemStatus === "partially_delivered")

                      return (
                        <TableRow key={item.id}>
                          <TableCell>
                            <div className="leading-tight font-medium">
                              {itemDetail?.id && roleSegment ? (() => {
                                const isCasket = itemDetail.item?.type === "casket"
                                const casketId = itemDetail.casket_id || itemDetail.casket?.id
                                const href = isCasket && casketId
                                  ? `/${roleSegment}/inventory/caskets/${casketId}`
                                  : `/${roleSegment}/inventory/items/${itemDetail.id}`
                                return (
                                  <Link
                                    to={href}
                                    className="hover:text-primary hover:underline"
                                  >
                                    {itemDetail.item?.name || "—"}
                                  </Link>
                                )
                              })() : (
                                itemDetail?.item?.name || "—"
                              )}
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

                          <TableCell className="text-right align-top font-mono tabular-nums text-muted-foreground">
                            {formatQuantity(
                              parseFloat(
                                String(item.number_of_deliveries ?? 0)
                              ) || 0
                            )}
                          </TableCell>

                          <TableCell className="text-right align-top font-mono tabular-nums">
                            {formatCurrency(unitPrice)}
                          </TableCell>

                          <TableCell className="text-right align-top font-medium tabular-nums">
                            {formatCurrency(totalPrice)}
                          </TableCell>

                          <TableCell className="align-top">
                            <div className="flex flex-col items-center gap-1.5">
                              {item.fulfillment_status !==
                                "cancelled_remaining" && (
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
                                  {isItemDeclined && (
                                    <Ban className="h-3 w-3" />
                                  )}
                                  {itemStatus.replace("_", " ")}
                                </Badge>
                              )}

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

                              {item.fulfillment_status && (
                                <Badge
                                  variant={
                                    item.fulfillment_status ===
                                    "cancelled_remaining"
                                      ? "destructive"
                                      : "outline"
                                  }
                                  className={cn(
                                    "gap-1 capitalize",
                                    item.fulfillment_status !==
                                      "cancelled_remaining" && "text-[10px]"
                                  )}
                                >
                                  {item.fulfillment_status ===
                                  "cancelled_remaining"
                                    ? "Cancelled remaining"
                                    : item.fulfillment_status}
                                </Badge>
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

                          <TableCell className="align-top pr-4 text-right">
                            {canCancelRemaining ? (
                              <DropdownMenu>
                                <DropdownMenuTrigger
                                  render={
                                    <Button
                                      variant="ghost"
                                      size="icon"
                                      className="h-8 w-8 cursor-pointer"
                                    />
                                  }
                                >
                                  <MoreHorizontal className="h-4 w-4" />
                                  <span className="sr-only">Actions</span>
                                </DropdownMenuTrigger>

                                <DropdownMenuContent
                                  align="end"
                                  className="w-44"
                                >
                                  <DropdownMenuItem
                                    className="cursor-pointer"
                                    onClick={() => setCancelItem(item)}
                                  >
                                    <AlertTriangle className="mr-2 h-4 w-4" />
                                    Cancel remaining
                                  </DropdownMenuItem>
                                </DropdownMenuContent>
                              </DropdownMenu>
                            ) : (
                              <span className="text-xs text-muted-foreground">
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
                          colSpan={9}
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

        <div>
          <div className="mb-4 flex items-baseline justify-between">
            <h2 className="flex items-center gap-2 text-lg font-semibold tracking-tight">
              <Truck className="h-4 w-4 text-muted-foreground" />
              {showCombinedDeliveries ? "Deliveries & Invoices" : "Deliveries"}
            </h2>
            <span className="text-xs text-muted-foreground">
              {deliveries.length}
            </span>
          </div>

          {showCombinedDeliveries ? (
            <PurchaseOrderDeliveriesTable
              deliveries={deliveries}
              invoices={invoices}
              roleSegment={roleSegment}
              onViewInvoice={setViewInvoiceId}
            />
          ) : isOnPurchase ? (
            <PurchaseOrderOnPurchaseDeliveriesTable
              deliveries={deliveries}
              roleSegment={roleSegment}
            />
          ) : (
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
                    {deliveries.map((delivery) => {
                      const isInHouse = delivery.delivery_source === "in_house"
                      const rider = delivery.rider
                      const riderName = rider
                        ? [rider.f_name, rider.l_name].filter(Boolean).join(" ")
                        : null

                      return (
                        <Link
                          key={delivery.id}
                          to={`/${roleSegment}/deliveries/${delivery.id}`}
                          className="block px-4 py-3 transition-colors hover:bg-muted/40"
                        >
                          <div className="font-mono text-sm font-semibold">
                            {isInHouse
                              ? (riderName ?? "In-House Delivery")
                              : (delivery.delivery_number ?? "—")}
                          </div>
                          {isInHouse && rider?.code ? (
                            <div className="mt-0.5 text-xs text-muted-foreground">
                              Rider Code: {rider.code}
                            </div>
                          ) : null}
                          <div className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
                            <ClockIcon className="h-3 w-3 shrink-0" />
                            <span className="truncate">
                              {formatDateTime(delivery.delivered_at)}
                            </span>
                          </div>
                        </Link>
                      )
                    })}
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      {/* ─── Invoices / Payment Records ─── */}
      {!isOnPurchase && !showCombinedDeliveries && (
      <div>
        <div className="mb-4 flex items-baseline justify-between">
          <h2 className="flex items-center gap-2 text-lg font-semibold tracking-tight">
            {isNet ? (
              <Receipt className="h-4 w-4 text-muted-foreground" />
            ) : (
              <CreditCard className="h-4 w-4 text-muted-foreground" />
            )}
            {isNet ? "Invoices" : "Payment Records"}
          </h2>
          <span className="text-xs text-muted-foreground">
            {isNet
              ? `${invoices.length} invoice${invoices.length !== 1 ? "s" : ""}`
              : `${paymentRecords.length} record${paymentRecords.length !== 1 ? "s" : ""}`}
          </span>
        </div>

        {isNet ? (
          <Card className="gap-0 overflow-hidden py-0">
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/50 hover:bg-muted/50">
                      <TableHead className="pl-6">Invoice</TableHead>
                      <TableHead>Delivery</TableHead>
                      <TableHead>Payment Batch</TableHead>
                      <TableHead className="text-right">Total</TableHead>
                      <TableHead className="text-right">Remaining</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="pr-6 text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {invoices.length === 0 ? (
                      <TableRow>
                        <TableCell
                          colSpan={7}
                          className="h-40 text-center text-muted-foreground"
                        >
                          <div className="flex flex-col items-center justify-center gap-3">
                            <div className="rounded-full bg-muted p-3">
                              <Receipt
                                className="h-5 w-5 text-muted-foreground"
                                strokeWidth={1.5}
                              />
                            </div>
                            <div>
                              <p className="text-sm font-medium text-foreground">
                                No invoices yet
                              </p>
                              <p className="mt-0.5 text-xs text-muted-foreground">
                                Record an invoice from each net 15 delivery.
                              </p>
                            </div>
                          </div>
                        </TableCell>
                      </TableRow>
                    ) : (
                      invoices.map((invoice: Invoice) => {
                        const invoiceStatus = invoiceDisplayStatus(invoice)

                        return (
                          <TableRow
                            key={invoice.id}
                            className="transition-colors hover:bg-muted/40"
                          >
                            <TableCell className="pl-6 font-mono text-xs font-semibold">
                              {invoice.invoice_number}
                            </TableCell>
                            <TableCell className="text-muted-foreground">
                              {invoice.delivery?.delivery_number ?? "—"}
                            </TableCell>
                            <TableCell className="font-mono text-xs">
                              {invoice.payment_batch?.code ?? "—"}
                            </TableCell>
                            <TableCell className="text-right font-medium tabular-nums">
                              {formatCurrency(Number(invoice.total) || 0)}
                            </TableCell>
                            <TableCell className="text-right font-medium tabular-nums">
                              {formatCurrency(
                                Number(invoice.remaining_balance) || 0
                              )}
                            </TableCell>
                            <TableCell>
                              <Badge
                                variant="outline"
                                className={cn(invoiceStatusClass(invoiceStatus))}
                              >
                                {invoiceStatusLabel(invoiceStatus)}
                              </Badge>
                            </TableCell>
                            <TableCell className="pr-6 text-right">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setViewInvoiceId(invoice.id)}
                                className="cursor-pointer gap-1.5"
                              >
                                <Eye className="h-3.5 w-3.5" />
                                View
                              </Button>
                            </TableCell>
                          </TableRow>
                        )
                      })
                    )}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        ) : (
        <Card className="gap-0 overflow-hidden py-0">
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/50 hover:bg-muted/50">
                    <TableHead className="pl-6">Date Paid</TableHead>
                    <TableHead className="text-right">Amount</TableHead>
                    <TableHead>Method</TableHead>
                    <TableHead>Receipt No.</TableHead>
                    <TableHead>Recorded By</TableHead>
                    <TableHead>Notes</TableHead>
                    <TableHead className="pr-6 text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paymentRecords.length === 0 ? (
                    <TableRow>
                      <TableCell
                        colSpan={7}
                        className="h-40 text-center text-muted-foreground"
                      >
                        <div className="flex flex-col items-center justify-center gap-3">
                          <div className="rounded-full bg-muted p-3">
                            <CreditCard
                              className="h-5 w-5 text-muted-foreground"
                              strokeWidth={1.5}
                            />
                          </div>
                          <div>
                            <p className="text-sm font-medium text-foreground">
                              No payments recorded yet
                            </p>
                            <p className="mt-0.5 text-xs text-muted-foreground">
                              Payments for this purchase order will appear here.
                            </p>
                          </div>
                        </div>
                      </TableCell>
                    </TableRow>
                  ) : (
                    paymentRecords.map((payment) => {
                      const employee = payment.recorded_by
                      const recordedName = employee
                        ? [employee.f_name, employee.l_name]
                            .filter(Boolean)
                            .join(" ")
                        : "—"
                      return (
                        <TableRow
                          key={payment.id}
                          className="transition-colors hover:bg-muted/40"
                        >
                          <TableCell className="pl-6">
                            {payment.paid_at
                              ? format(new Date(payment.paid_at), "MMM d, yyyy")
                              : "—"}
                          </TableCell>
                          <TableCell className="text-right font-medium tabular-nums">
                            {formatCurrency(Number(payment.amount_paid) || 0)}
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline" className="capitalize">
                              {payment.payment_method}
                            </Badge>
                          </TableCell>
                          <TableCell className="font-mono text-sm text-muted-foreground">
                            {payment.receipt_number || "—"}
                          </TableCell>
                          <TableCell>{recordedName}</TableCell>
                          <TableCell className="text-muted-foreground">
                            {payment.notes || "—"}
                          </TableCell>
                          <TableCell className="pr-6 text-right">
                            <Button
                              variant="outline"
                              size="sm"
                              className="cursor-pointer"
                              onClick={() => setViewPayment(payment)}
                            >
                              <Eye className="mr-1 h-3.5 w-3.5" />
                              View
                            </Button>
                          </TableCell>
                        </TableRow>
                      )
                    })
                  )}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
        )}
      </div>
      )}

      {!isNet && PO.cash_disbursements && (
        <PurchaseOrderDisbursements
          data={PO.cash_disbursements}
          currentUserId={user?.id}
          onView={(request) => setViewDisbursement(request)}
          onEdit={(request) => {
            setEditDisbursement(request)
            setOpenEditDisbursement(true)
          }}
        />
      )}

      {status !== "draft" && <PurchaseOrderUpdates updates={PO.updates} />}

      {currentPO && (
        <CreateDeliveryFormDialog
          purchase_order_id={currentPO.id}
          open={openDelivery}
          setOpen={setOpenDelivery}
        />
      )}

      {cancelItem && (
        <CancelRemainingDialog
          key={cancelItem.id}
          open
          onOpenChange={(next) => {
            if (!next) setCancelItem(null)
          }}
          purchaseOrderId={PO.id}
          item={cancelItem}
          onSuccess={refresh}
        />
      )}

      <PurchaseOrderDisbursementViewDialog
        open={viewDisbursement !== null}
        onOpenChange={(open) => {
          if (!open) setViewDisbursement(null)
        }}
        request={viewDisbursement}
        currentUserId={user?.id}
        currentEmployeeId={user?.employee?.id}
        onChanged={refresh}
        onEdit={(request) => {
          setViewDisbursement(null)
          setEditDisbursement(request)
          setOpenEditDisbursement(true)
        }}
      />

      <PurchaseOrderDisbursementUpdateDialog
        open={openEditDisbursement}
        setOpen={setOpenEditDisbursement}
        request={editDisbursement}
        onSuccess={refresh}
      />

      <CreatePurchaseOrderDisbursementDialog
        open={openCreateDisbursement}
        setOpen={setOpenCreateDisbursement}
        purchaseOrder={PO}
        onSuccess={refresh}
      />

      <PurchasePaymentViewDialog
        open={viewPayment !== null}
        onOpenChange={(open) => {
          if (!open) setViewPayment(null)
        }}
        payment={viewPayment}
        poNumber={PO.po_number}
        supplierName={PO.supplier?.name ?? null}
      />

      <InvoiceViewDialog
        key={viewInvoiceId ?? "none"}
        open={viewInvoiceId !== null}
        onOpenChange={(open) => {
          if (!open) setViewInvoiceId(null)
        }}
        invoiceId={viewInvoiceId}
      />

      {/* ─── Cancel whole PO confirmation ─── */}
      <AlertDialog
        open={openCancelPO}
        onOpenChange={(open) => {
          if (isCancelling) return
          setOpenCancelPO(open)
          if (!open) {
            setCancelConfirm("")
            setCancelReason("")
          }
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Cancel purchase order?</AlertDialogTitle>
            <AlertDialogDescription>
              This cancels <strong>{PO.po_number}</strong> and returns every
              linked request to the request pool so it can be ordered again. The
              admin will be notified. This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>

          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="po-cancel-reason" className="text-sm font-medium">
                Reason for cancellation{" "}
                <span className="text-destructive">*</span>
              </Label>
              <Textarea
                id="po-cancel-reason"
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                placeholder="Explain why this purchase order is being cancelled…"
                rows={3}
                maxLength={1000}
                autoComplete="off"
                disabled={isCancelling}
                className="resize-none"
              />
              <p className="text-xs text-muted-foreground">
                Stored on the order and shown in its details for the record.
              </p>
            </div>

            <div className="space-y-2">
              <p className="text-sm text-muted-foreground">
                Type <span className="font-mono font-semibold">CONFIRM</span> to
                continue.
              </p>
              <div className="relative">
                <Input
                  value={cancelConfirm}
                  onChange={(e) => setCancelConfirm(e.target.value)}
                  placeholder="CONFIRM"
                  autoComplete="off"
                  disabled={isCancelling}
                  aria-invalid={cancelConfirm.length > 0 && !cancelConfirmValid}
                  className={cn(
                    "pr-9 font-mono tracking-wide",
                    cancelConfirmValid &&
                      "border-emerald-500/60 focus-visible:ring-emerald-500/30"
                  )}
                />
                {cancelConfirmValid && (
                  <CheckCircle2 className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-emerald-600 dark:text-emerald-400" />
                )}
              </div>
              {cancelConfirmValid && (
                <p className="flex items-center gap-1.5 text-xs font-medium text-emerald-600 dark:text-emerald-400">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Confirmation matches — you can now cancel the order.
                </p>
              )}
            </div>
          </div>

          <AlertDialogFooter>
            <AlertDialogCancel
              className="cursor-pointer"
              disabled={isCancelling}
            >
              Keep order
            </AlertDialogCancel>

            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault()
                void handleCancelPO()
              }}
              disabled={
                isCancelling || !cancelConfirmValid || !cancelReasonValid
              }
              className="cursor-pointer bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {isCancelling ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Cancelling…
                </>
              ) : (
                <>
                  <Ban className="mr-2 h-4 w-4" />
                  Cancel purchase order
                </>
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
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
