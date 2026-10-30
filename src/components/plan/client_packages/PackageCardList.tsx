import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  CreditCard,
  Download,
  Edit,
  AlertTriangle,
  CheckCircle2,
  Clock,
  FileText,
  FileDown,
  Loader2,
} from "lucide-react"
import type { ClientPackage, ClientPackageDetail } from "@/types/plan.type"
import { useAuth } from "@/contexts/AuthContext";

interface PackageCardListProps {
  packages: ClientPackage[]
  onViewPackage: (pkg: ClientPackage) => void
  onProcessPayment: (pkg: ClientPackage) => void
  onViewInvoices: (detail: ClientPackageDetail) => void
  onEditPackage?: (pkg: ClientPackage) => void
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
      return CheckCircle2
    case "overdue":
      return AlertTriangle
    case "partial":
      return Clock
    default:
      return Clock
  }
}

const paymentStatusLabel = (status: PaymentStatus): string =>
  status ? status.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()) : "N/A"

const packageStatusVariant = (
  status?: string
): "default" | "secondary" | "outline" => {
  switch ((status || "").toLowerCase()) {
    case "active":
      return "default"
    case "completed":
      return "secondary"
    default:
      return "outline"
  }
}

const PackageCard = ({
  pkg,
  onViewPackage,
  onProcessPayment,
  onViewInvoices,
  onEditPackage,
  onTransferPackage,
  onDownloadCertificate,
  downloadingCertificateId,
}: {
  pkg: ClientPackage
  onViewPackage: (pkg: ClientPackage) => void
  onProcessPayment: (pkg: ClientPackage) => void
  onViewInvoices: (detail: ClientPackageDetail) => void
  onEditPackage?: (pkg: ClientPackage) => void
  onTransferPackage: (pkg: ClientPackage) => void
  onDownloadCertificate?: (pkg: ClientPackage) => void
  downloadingCertificateId?: number | null
}) => {
  const detail = pkg.details?.[0]
  const { user } = useAuth()

  const paymentStatus = detail?.payment_status ?? "pending"
  const paymentPercentage = Math.min(Math.max(detail?.payment_progress ?? 0, 0), 100)
  const remainingBalance = detail?.remaining_balance ?? 0
  const totalPaid = detail?.total_paid ?? 0
  const totalAmount = detail?.total_amount ?? 0
  const isFullyPaid = paymentStatus === "fully_paid"

  const StatusIcon = paymentStatusIcon(paymentStatus)
  const packageName =
    pkg.service_package?.name || pkg.package_no || `Package ${pkg.id}`

  const transferred = (pkg.status || "").toLowerCase() === "transferred"

  // Fields used only by the transferred view — adjust names to match your API
  const transferredTo = (pkg as any).transferred_to_package?.client
  const transferredToName = transferredTo
    ? `${transferredTo.f_name ?? ""} ${transferredTo.l_name ?? ""}`.trim()
    : (pkg as any).transferred_to_name || "—"
  const transferredAt = (pkg as any).transferred_at as string | undefined
  const remainingAtTransfer = remainingBalance

  const canTransfer = (p: ClientPackage) => {
    const s = (p.status || "").toLowerCase()
    const hasBeneficiary = Boolean(p.details?.[0]?.beneficiary)
    return s !== "used" && s !== "transferred" && hasBeneficiary
  }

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
            <CardTitle
              className="text-base font-semibold truncate"
              title={packageName}
            >
              {packageName}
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

              {/* Only show payment badge for non-transferred packages */}
              {detail && !transferred && (
                <Badge
                  variant={paymentStatusVariant(paymentStatus)}
                  className="gap-1"
                >
                  <StatusIcon className="h-3 w-3" />
                  {paymentStatusLabel(paymentStatus)}
                </Badge>
              )}
            </div>
          </div>

          {onEditPackage && !transferred && (
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 shrink-0 text-muted-foreground hover:text-foreground"
              aria-label={`Edit ${packageName}`}
              onClick={(e) => {
                e.stopPropagation()
                onEditPackage(pkg)
              }}
            >
              <Edit className="h-4 w-4" />
            </Button>
          )}
        </div>
      </CardHeader>

      {/* ---------- Body ---------- */}
      <CardContent className="flex flex-1 flex-col gap-4">
        {!detail ? (
          <p className="text-sm text-muted-foreground">No details available</p>
        ) : transferred ? (
          /* ================= TRANSFERRED VIEW ================= */
          <>
            {/* Hero: Transferred out, not remaining balance */}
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

            {/* Transfer summary grid */}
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
          /* ================= ACTIVE VIEW (unchanged) ================= */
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
          {/* Payment: only for active, unpaid packages */}
          {!transferred && !isFullyPaid && user?.active_role === "admin" && (
            <Button
              variant="outline"
              size="sm"
              className="flex-1 gap-1.5"
              onClick={(e) => {
                e.stopPropagation()
                onProcessPayment(pkg)
              }}
            >
              <CreditCard className="h-3.5 w-3.5" />
              Payment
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

          {/* Certificate: only for fully paid, non-transferred packages */}
          {!transferred && isFullyPaid && onDownloadCertificate && (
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
  onEditPackage,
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
          onEditPackage={onEditPackage}
          onTransferPackage={onTransferPackage}
          onDownloadCertificate={onDownloadCertificate}
          downloadingCertificateId={downloadingCertificateId}
        />
      ))}
    </div>
  )
}

export default PackageCardList