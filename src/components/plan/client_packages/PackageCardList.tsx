import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Link } from "react-router-dom"
import {
  CreditCard,
  Download,
  AlertTriangle,
  CheckCircle2,
  Clock,
  FileText,
  FileDown,
  Loader2,
  RotateCcw,
} from "lucide-react"
import type { ClientPackage, ClientPackageDetail } from "@/types/plan.type"
import { useAuth } from "@/contexts/AuthContext"

interface PackageCardListProps {
  packages: ClientPackage[]
  onViewPackage: (pkg: ClientPackage) => void
  onProcessPayment: (pkg: ClientPackage) => void
  onViewInvoices: (detail: ClientPackageDetail) => void
  onTransferPackage: (pkg: ClientPackage) => void
  /** Download the completion certificate for a fully paid package. */
  onDownloadCertificate?: (pkg: ClientPackage) => void
  downloadingCertificateId?: number | null
}

// ---------- Helpers ----------

const formatCurrency = (amount: number | string | null | undefined): string => {
  if (amount === null || amount === undefined || amount === "") return "₱0.00"
  const num = typeof amount === "string" ? parseFloat(amount.replace(/,/g, "")) : amount
  if (isNaN(num)) return "₱0.00"
  return `₱${num.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`
}

type PaymentStatus = "fully_paid" | "overdue" | "partial" | "pending" | string

const paymentStatusVariant = (
  status: PaymentStatus
): "default" | "destructive" | "secondary" | "outline" => {
  switch (status?.toLowerCase()) {
    case "fully_paid":
      return "default"
    case "overdue":
      return "destructive"
    case "partial":
      return "secondary"
    default:
      return "outline"
  }
}

const paymentStatusIcon = (status: PaymentStatus) => {
  switch (status?.toLowerCase()) {
    case "fully_paid":
      return <CheckCircle2 className="h-3 w-3" />
    case "overdue":
      return <AlertTriangle className="h-3 w-3" />
    case "partial":
    default:
      return <Clock className="h-3 w-3" />
  }
}

const paymentStatusLabel = (status: PaymentStatus): string =>
  status ? status.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()) : "N/A"

const packageStatusVariant = (
  status?: string
): "default" | "secondary" | "outline" | "destructive" => {
  switch ((status || "").toLowerCase()) {
    case "active":
      return "default"
    case "ready_for_use":
      return "default"
    case "completed":
      return "secondary"
    case "inactive":
      return "secondary"
    case "lapsed":
      return "destructive"
    default:
      return "outline"
  }
}

// Consecutive unpaid installments that are already past due. This mirrors the
// backend's MonitorPackageOverdue counter but is derived from the invoices the
// card is rendering, so it clears immediately once the overdue invoices are
// paid instead of waiting for the scheduled monitor command to run.
const computeConsecutiveOverdueMonths = (
  detail: ClientPackageDetail | undefined
): number => {
  if (!detail?.payment_invoices) return 0

  const today = new Date()
  today.setHours(0, 0, 0, 0)

  const invoices = [...detail.payment_invoices].sort(
    (a, b) => a.installment_number - b.installment_number
  )

  let count = 0

  for (const invoice of invoices) {
    const isUnpaid =
      invoice.status === "pending" || invoice.status === "overdue"

    if (!isUnpaid) {
      // A settled/cancelled installment breaks the consecutive streak.
      count = 0
      continue
    }

    if (!invoice.due_date) break

    const due = new Date(invoice.due_date)
    if (Number.isNaN(due.getTime())) break

    due.setHours(0, 0, 0, 0)
    if (due >= today) break

    count++
  }

  return count
}

// Check if the next upcoming due date is within 7 days (Payment Due Soon).
const isPaymentDueSoon = (detail: ClientPackageDetail | undefined): boolean => {
  if (!detail?.payment_invoices) return false
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const sevenDaysLater = new Date(today)
  sevenDaysLater.setDate(sevenDaysLater.getDate() + 7)

  return detail.payment_invoices.some((inv) => {
    if (inv.status === 'paid' || inv.status === 'cancelled') return false
    if (!inv.due_date) return false
    const due = new Date(inv.due_date)
    due.setHours(0, 0, 0, 0)
    return due >= today && due <= sevenDaysLater
  })
}

const PackageCard = ({
  pkg,
  onViewPackage,
  onProcessPayment,
  onViewInvoices,
  onTransferPackage,
  onDownloadCertificate,
  downloadingCertificateId,
}: {
  pkg: ClientPackage
  onViewPackage: (pkg: ClientPackage) => void
  onProcessPayment: (pkg: ClientPackage) => void
  onViewInvoices: (detail: ClientPackageDetail) => void
  onTransferPackage: (pkg: ClientPackage) => void
  onDownloadCertificate?: (pkg: ClientPackage) => void
  downloadingCertificateId?: number | null
}) => {
  const detail = pkg.details?.[0]
  const { user } = useAuth()

  // The service package detail page lives under the active role's area —
  // admin and frontdesk both have it, but the path prefix differs.
  const rolePrefix = user?.active_role === "admin" ? "/admin" : "/frontdesk"
  const servicePackageId = pkg.service_package?.id
  const servicePackagePath = servicePackageId
    ? `${rolePrefix}/service-packages/${servicePackageId}`
    : null

  const paymentStatus = detail?.payment_status ?? "pending"
  const paymentPercentage = Math.min(Math.max(detail?.payment_progress ?? 0, 0), 100)
  const remainingBalance = detail?.remaining_balance ?? 0
  const totalPaid = detail?.total_paid ?? 0
  const totalAmount = detail?.total_amount ?? 0
  const isFullyPaid = paymentStatus === "fully_paid"
  // Only surface the detail's payment status when it needs attention
  // (overdue) or the package is done (fully paid).
  const showPaymentStatus =
    paymentStatus === "overdue" || paymentStatus === "fully_paid"

  const packageName =
    pkg.service_package?.name || pkg.package_no || `Package ${pkg.id}`

  const statusLower = (pkg.status || "").toLowerCase()
  const transferred = statusLower === "transferred"
  const isUsed = statusLower === "used"
  const isInactive = statusLower === "inactive"
  const isLapsed = statusLower === "lapsed"
  const isActive = statusLower === "active" || statusLower === "ready_for_use"

  // Reinstatement eligibility: inactive, not already reinstated, not lapsed.
  const reinstatementUsed = detail?.reinstatement_used ?? false
  // Derived from the current invoices so it disappears as soon as the overdue
  // installments are paid (the stored backend counter is only refreshed by the
  // scheduled monitoring command).
  const consecutiveOverdueMonths = computeConsecutiveOverdueMonths(detail)
  const lapseReason = detail?.lapse_reason
  const canReinstate = isInactive && !reinstatementUsed

  // Fields used only by the transferred view
  const transferredTo = (pkg as any).transferred_to_package?.client
  const transferredToName = transferredTo
    ? `${transferredTo.f_name ?? ""} ${transferredTo.l_name ?? ""}`.trim()
    : (pkg as any).transferred_to_name || "—"
  const transferredAt = (pkg as any).transferred_at as string | undefined
  const remainingAtTransfer = remainingBalance

  const canTransfer = (p: ClientPackage) => {
    const s = (p.status || "").toLowerCase()
    const hasBeneficiary = Boolean(p.details?.[0]?.beneficiary)
    return s !== "used" && s !== "transferred" && s !== "lapsed" && hasBeneficiary
  }

  const unpaidOverdueCount = detail?.payment_invoices?.filter(
    (inv) => (inv.status === 'pending' || inv.status === 'overdue') &&
      inv.due_date && new Date(inv.due_date) < new Date()
  ).length ?? 0

  return (
    <Card
      role="button"
      tabIndex={0}
      aria-label={`View details for ${packageName}`}
      onClick={() => onViewPackage(pkg)}
      onKeyDown={(e) => {
        if (e.target !== e.currentTarget) return
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault()
          onViewPackage(pkg)
        }
      }}
      className={
        "flex cursor-pointer flex-col transition-shadow hover:shadow-md focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none " +
        (transferred ? "border-dashed bg-muted/30" : "")
      }
    >
      {/* ---------- Header ---------- */}
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <CardTitle className="text-base font-semibold truncate">
              {servicePackagePath ? (
                <Link
                  to={servicePackagePath}
                  title={`View service package: ${packageName}`}
                  onClick={(e) => e.stopPropagation()}
                  onKeyDown={(e) => {
                    // Keep Enter/Space on the link from also triggering the
                    // card's own click handler.
                    if (e.key === "Enter" || e.key === " ") e.stopPropagation()
                  }}
                  className="hover:text-primary hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                >
                  {packageName}
                </Link>
              ) : (
                <span title={packageName}>{packageName}</span>
              )}
            </CardTitle>
            <p className="mt-0.5 font-mono text-xs text-muted-foreground">
              {pkg.package_no}
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              <Badge
                variant={packageStatusVariant(pkg.status)}
                className="capitalize"
              >
                {pkg.status || "unknown"}
              </Badge>

              {/* Package-specific status notices */}
              {isLapsed && (
                <Badge variant="destructive" className="text-[10px] px-2 py-0.5">
                  Lapsed
                </Badge>
              )}
              {canReinstate && (
                <Badge variant="outline" className="text-[10px] px-2 py-0.5 border-amber-400/50 bg-amber-50 text-amber-800 dark:border-amber-400 dark:bg-amber-900/30">
                  Reinstatement Available
                </Badge>
              )}

              {/* Only show payment badge for non-transferred packages whose
                  payment status is overdue or fully paid */}
              {detail && !transferred && showPaymentStatus && (
                <Badge
                  variant={paymentStatusVariant(paymentStatus)}
                  className="gap-1"
                >
                  {paymentStatusIcon(paymentStatus)}
                  {paymentStatusLabel(paymentStatus)}
                  {isLapsed ? '' : unpaidOverdueCount > 0 && (
                    <span className="text-[10px] ml-1 text-destructive">
                      {unpaidOverdueCount} overdue
                    </span>
                  )}
                </Badge>
              )}
            </div>

            {/* Overdue warning / months overdue indicator */}
            {!transferred && detail && !isFullyPaid && !isLapsed && (
              <div className="mt-2 flex items-center gap-1.5 text-xs">
                {consecutiveOverdueMonths > 0 && (
                  <span className="flex items-center gap-1 text-red-600 dark:text-red-400 font-medium">
                    <AlertTriangle className="h-3 w-3" />
                    {consecutiveOverdueMonths === 1
                      ? '1 month overdue'
                      : `${consecutiveOverdueMonths} consecutive months overdue`}
                  </span>
                )}
                {isPaymentDueSoon(detail) && consecutiveOverdueMonths === 0 && (
                  <span className="flex items-center gap-1 text-amber-600 dark:text-amber-400 font-medium">
                    <Clock className="h-3 w-3" />
                    Payment due soon
                  </span>
                )}
              </div>
            )}

            {/* Lapsed reason */}
            {isLapsed && lapseReason && (
              <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                Reason: {lapseReason}
              </p>
            )}

            {/* Reinstatement notice */}
            {canReinstate && (
              <p className="mt-1 text-xs text-amber-600 dark:text-amber-400 bg-amber-50/50 dark:bg-amber-900/20 px-2 py-1 rounded">
                One-time reinstatement available — pay the outstanding balance to reactivate.
              </p>
            )}
          </div>

        </div>
      </CardHeader>

      {/* ---------- Body ---------- */}
      <CardContent className="flex flex-1 flex-col gap-4">
        {!detail ? (
          <p className="text-sm text-muted-foreground">No details available</p>
        ) : transferred ? (
          /* ================= TRANSFERRED VIEW ================= */
          <>
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                Transferred Out
              </p>
              <p className="mt-0.5 text-lg font-semibold text-muted-foreground">
                This plan is no longer active for this holder
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Handed over on {transferredAt}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 border-t pt-3 text-xs">
              <div className="col-span-2">
                <p className="text-muted-foreground">Transferred To</p>
                <p className="mt-0.5 font-medium truncate" title={transferredToName}>
                  {transferredToName}
                </p>
              </div>
              <div>
                <p className="text-muted-foreground">Original Total</p>
                <p className="mt-0.5 font-medium tabular-nums">
                  {formatCurrency(totalAmount)}
                </p>
              </div>
              <div>
                <p className="text-muted-foreground">Paid Before Transfer</p>
                <p className="mt-0.5 font-medium tabular-nums text-green-600 dark:text-green-500">
                  {formatCurrency(totalPaid)}
                </p>
              </div>
              <div>
                <p className="text-muted-foreground">Balance at Transfer</p>
                <p className="mt-0.5 font-medium tabular-nums">
                  {formatCurrency(remainingAtTransfer)}
                </p>
              </div>
              <div>
                <p className="text-muted-foreground">Beneficiary</p>
                <p className="mt-0.5 font-medium truncate" title={detail.beneficiary?.name || "None"}>
                  {detail.beneficiary ? detail.beneficiary.name : "None"}
                </p>
              </div>
            </div>
          </>
        ) : (
          /* ================= ACTIVE / INACTIVE VIEW ================= */
          <>
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                {isFullyPaid ? "Fully Paid" : "Remaining Balance"}
              </p>
              <p
                className={
                  "mt-0.5 text-2xl font-semibold tabular-nums " +
                  (isFullyPaid
                    ? "text-green-600 dark:text-green-500"
                    : "text-foreground")
                }
              >
                {formatCurrency(remainingBalance)}
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                of {formatCurrency(totalAmount)}
              </p>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground">Progress</span>
                <span className="font-medium tabular-nums">{paymentPercentage}%</span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                <div
                  className={
                    "h-full transition-all " +
                    (isFullyPaid ? "bg-green-500" : "bg-primary")
                  }
                  style={{ width: `${paymentPercentage}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground">Paid</span>
                <span className="font-medium tabular-nums text-green-600 dark:text-green-500">
                  {formatCurrency(totalPaid)}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 border-t pt-3 text-xs">
              <div>
                <p className="text-muted-foreground">Mode</p>
                <p className="mt-0.5 font-medium capitalize">
                  {detail.payment_frequency?.replace(/_/g, " ") || "N/A"}
                </p>
              </div>
              <div>
                <p className="text-muted-foreground">Term</p>
                <p className="mt-0.5 font-medium">
                  {detail.installment_term
                    ? `${detail.installment_term} ${detail.installment_term === 1 ? "Year" : "Years"}`
                    : "—"}
                </p>
              </div>
              <div>
                <p className="text-muted-foreground">Quantity</p>
                <p className="mt-0.5 font-medium tabular-nums">{pkg.quantity}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Beneficiary</p>
                <p className="mt-0.5 font-medium tabular-nums">
                  {detail.beneficiary ? detail.beneficiary.name : "None"}
                </p>
              </div>
            </div>
          </>
        )}

        {/* ---------- Actions ---------- */}
        <div className="mt-auto flex justify-end items-center gap-2 border-t pt-3">
          {/* Payment / Reinstatement */}
          {!transferred && !isFullyPaid && user?.active_role === "admin" && (
            <Button
              variant={isLapsed ? "outline" : (canReinstate ? "default" : "outline")}
              size="sm"
              className="flex-1 gap-1.5"
              disabled={isLapsed || (isInactive && reinstatementUsed)}
              onClick={(e) => {
                e.stopPropagation()
                onProcessPayment(pkg)
              }}
            >
              {isLapsed ? (
                <>
                  <AlertTriangle className="h-3.5 w-3.5" />
                  Payment Blocked
                </>
              ) : canReinstate ? (
                <>
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reinstate
                </>
              ) : (
                <>
                  <CreditCard className="h-3.5 w-3.5" />
                  Payment
                </>
              )}
            </Button>
          )}

          {/* Transfer: hidden for transferred packages */}
          {!transferred && (
            <Button
              variant="outline"
              size="sm"
              className="gap-1.5"
              onClick={(e) => {
                e.stopPropagation()
                onTransferPackage(pkg)
              }}
              disabled={!canTransfer(pkg)}
              title={
                canTransfer(pkg)
                  ? "Download transfer form for signing"
                  : "This package can no longer be transferred"
              }
            >
              <FileDown className="h-3.5 w-3.5" />
              Transfer
            </Button>
          )}

          {/* Certificate: only for fully paid, non-transferred, non-used packages */}
          {!transferred && !isUsed && isFullyPaid && onDownloadCertificate && (
            <Button
              variant="outline"
              size="sm"
              className="gap-1.5"
              disabled={downloadingCertificateId === pkg.id}
              onClick={(e) => {
                e.stopPropagation()
                onDownloadCertificate(pkg)
              }}
            >
              {downloadingCertificateId === pkg.id ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Download className="h-3.5 w-3.5" />
              )}
              Certificate
            </Button>
          )}

          {detail && (
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 shrink-0"
              aria-label="View invoices"
              onClick={(e) => {
                e.stopPropagation()
                onViewInvoices(detail)
              }}
            >
              <FileText className="h-4 w-4" />
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  )
}

// ---------- List ----------

const PackageCardList = ({
  packages,
  onViewPackage,
  onProcessPayment,
  onViewInvoices,
  onTransferPackage,
  onDownloadCertificate,
  downloadingCertificateId,
}: PackageCardListProps) => {

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
      {packages.map((pkg) => (
        <PackageCard
          key={pkg.id}
          pkg={pkg}
          onViewPackage={onViewPackage}
          onProcessPayment={onProcessPayment}
          onViewInvoices={onViewInvoices}
          onTransferPackage={onTransferPackage}
          onDownloadCertificate={onDownloadCertificate}
          downloadingCertificateId={downloadingCertificateId}
        />
      ))}
    </div>
  )
}

export default PackageCardList
