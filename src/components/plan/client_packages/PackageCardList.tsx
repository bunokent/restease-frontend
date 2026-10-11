import * as React from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Package,
  CreditCard,
  Eye,
  Edit,
  AlertTriangle,
  CheckCircle2,
  Clock,
  FileText,
  FileDown,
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
}: {
  pkg: ClientPackage
  onViewPackage: (pkg: ClientPackage) => void
  onProcessPayment: (pkg: ClientPackage) => void
  onViewInvoices: (detail: ClientPackageDetail) => void
  onEditPackage?: (pkg: ClientPackage) => void
  onTransferPackage: (pkg: ClientPackage) => void 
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
  const packageName = pkg.service_package?.name || `Package ${pkg.id}`

  const canTransfer = (pkg: ClientPackage) => {
    const s = (pkg.status || "").toLowerCase()
    const hasBeneficiary = Boolean(pkg.details?.[0]?.beneficiary)
    return s !== "used" && s !== "transferred" && hasBeneficiary
  }

  console.log(detail)

  return (
    <Card className="flex flex-col transition-shadow hover:shadow-md">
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
            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              <Badge variant={packageStatusVariant(pkg.status)} className="capitalize">
                {pkg.status || "unknown"}
              </Badge>
              {detail && (
                <Badge variant={paymentStatusVariant(paymentStatus)} className="gap-1">
                  <StatusIcon className="h-3 w-3" />
                  {paymentStatusLabel(paymentStatus)}
                </Badge>
              )}
            </div>
          </div>

          {onEditPackage && (
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 shrink-0 text-muted-foreground hover:text-foreground"
              aria-label={`Edit ${packageName}`}
              onClick={() => onEditPackage(pkg)}
            >
              <Edit className="h-4 w-4" />
            </Button>
          )}
        </div>
      </CardHeader>

      {/* ---------- Body ---------- */}
      <CardContent className="flex flex-1 flex-col gap-4">
        {detail ? (
          <>
            {/* Hero: Remaining balance */}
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

            {/* Progress */}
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

            {/* Compact facts grid */}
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
        ) : (
          <p className="text-sm text-muted-foreground">No details available</p>
        )}

        {/* ---------- Actions ---------- */}
        <div className="mt-auto flex justify-end items-center gap-2 border-t pt-3">
          {!isFullyPaid && user!.active_role === "admin" &&(
            <Button
              variant="outline"
              size="sm"
              className="flex-1 gap-1.5"
              onClick={() => onProcessPayment(pkg)}
            >
              <CreditCard className="h-3.5 w-3.5" />
              Process Payment
            </Button>
          )}
          <Button
            variant="outline"
            size="sm"
            className="gap-1.5"
            onClick={() => onTransferPackage(pkg)}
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
          <Button
            variant="ghost"
            size="sm"
            className="gap-1.5"
            onClick={() => onViewPackage(pkg)}
          >
            <Eye className="h-3.5 w-3.5" />
            Details
          </Button>
          {detail && (
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 shrink-0"
              aria-label="View invoices"
              onClick={() => onViewInvoices(detail)}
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
        />
      ))}
    </div>
  )
}

export default PackageCardList