import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import {
  Box,
  Calendar,
  CheckCircle2,
  Palette,
  Ruler,
  Users,
  Wallet,
} from "lucide-react"
import type { ClientPackage, Casket } from "@/types/plan.type"

interface PackageDetailsModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  selectedPackage: ClientPackage | null
  formatDate: (dateString: string | null | undefined) => string
  formatCurrency: (amount: number | string | undefined) => string
}

// ---------- Helpers ----------

const statusVariant = (
  status?: string
): "default" | "secondary" | "destructive" | "outline" => {
  switch ((status || "").toLowerCase()) {
    case "active":
    case "fully_paid":
    case "completed":
      return "default"
    case "overdue":
      return "destructive"
    case "partial":
    case "in_progress":
      return "secondary"
    default:
      return "outline"
  }
}

const humanize = (value?: string) =>
  value ? value.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()) : "N/A"

// ---------- Small presentational helpers ----------

const Section = ({
  title,
  icon: Icon,
  children,
}: {
  title: string
  icon?: React.ElementType
  children: React.ReactNode
}) => (
  <section className="space-y-3">
    <div className="flex items-center gap-2">
      {Icon && <Icon className="h-4 w-4 text-muted-foreground" />}
      <h4 className="text-sm font-semibold text-foreground">{title}</h4>
    </div>
    {children}
  </section>
)

const StatCard = ({
  label,
  value,
  valueClassName,
  hint,
}: {
  label: string
  value: React.ReactNode
  valueClassName?: string
  hint?: string
}) => (
  <div className="rounded-lg border bg-card p-3">
    <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
      {label}
    </p>
    <p className={`mt-1 text-base font-semibold tabular-nums ${valueClassName ?? ""}`}>
      {value}
    </p>
    {hint && <p className="mt-0.5 text-xs text-muted-foreground">{hint}</p>}
  </div>
)

const InfoRow = ({ label, value }: { label: string; value: React.ReactNode }) => (
  <div className="flex items-center justify-between gap-3 py-1.5">
    <span className="text-sm text-muted-foreground">{label}</span>
    <span className="text-sm font-medium text-right">{value}</span>
  </div>
)

// ---------- Casket card ----------

const CasketCard = ({
  casket,
  formatCurrency,
}: {
  casket: Casket
  formatCurrency: (v: number | string | undefined) => string
}) => (
  <div className="rounded-lg border bg-muted/30 p-4">
    <div className="flex items-start justify-between gap-4">
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <Box className="h-4 w-4 text-muted-foreground shrink-0" />
          <p className="font-semibold text-sm truncate" title={casket.type}>
            {casket.type}
          </p>
        </div>
        <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
          <div className="flex items-center gap-2">
            <Palette className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
            <div>
              <p className="text-xs text-muted-foreground">Color</p>
              <p className="font-medium">{casket.color}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Ruler className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
            <div>
              <p className="text-xs text-muted-foreground">Size</p>
              <p className="font-medium">{casket.size}</p>
            </div>
          </div>
        </div>
      </div>
      <div className="shrink-0 text-right">
        <p className="text-xs text-muted-foreground">Casket Price</p>
        <p className="text-base font-semibold tabular-nums">
          {formatCurrency(casket.price)}
        </p>
      </div>
    </div>
  </div>
)

// ---------- Main component ----------

const PackageDetailsModal = ({
  open,
  onOpenChange,
  selectedPackage,
  formatDate,
  formatCurrency,
}: PackageDetailsModalProps) => {
  if (!selectedPackage) return null

  const pkgDetail = selectedPackage.details?.[0]
  const servicePackage = selectedPackage.service_package
  const casket = servicePackage?.casket
  const inclusions = servicePackage?.inclusions ?? []
  const beneficiaries = pkgDetail?.beneficiaries ?? []

  const paymentProgress = Math.min(
    Math.max(pkgDetail?.payment_progress ?? 0, 0),
    100
  )
  const isFullyPaid = pkgDetail?.payment_status === "fully_paid"

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto max-w-4xl!">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {servicePackage?.name ?? "Package Details"}
            {selectedPackage.status && (
              <Badge variant={statusVariant(selectedPackage.status)} className="capitalize">
                {selectedPackage.status}
              </Badge>
            )}
          </DialogTitle>
          <DialogDescription>
            {servicePackage?.description ?? "Package information"}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-2">
          {/* ---------- Summary ---------- */}
          <div className="grid grid-cols-2 gap-3">
            <StatCard
              label="Quantity"
              value={selectedPackage.quantity}
            />
            <StatCard
              label="Base Price"
              value={formatCurrency(servicePackage?.base_price)}
            />
          </div>

          {/* ---------- Casket ---------- */}
          {casket && (
            <Section title="Casket" icon={Box}>
              <CasketCard casket={casket} formatCurrency={formatCurrency} />
            </Section>
          )}

          {/* ---------- Payment ---------- */}
          {pkgDetail && (
            <Section title="Payment" icon={Wallet}>
              {/* Hero row */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <StatCard
                  label={isFullyPaid ? "Fully Paid" : "Remaining"}
                  value={formatCurrency(pkgDetail.remaining_balance ?? 0)}
                  valueClassName={
                    isFullyPaid
                      ? "text-green-600 dark:text-green-500"
                      : "text-amber-600 dark:text-amber-500"
                  }
                  hint={`Total: ${formatCurrency(pkgDetail.total_amount)}`}
                />
                <StatCard
                  label="Paid"
                  value={formatCurrency(pkgDetail.total_paid ?? 0)}
                  valueClassName="text-green-600 dark:text-green-500"
                />
                <StatCard
                  label="Per Installment"
                  value={formatCurrency(pkgDetail.amount_per_installment ?? 0)}
                  hint={humanize(pkgDetail.mode_of_payment)}
                />
              </div>

              {/* Progress bar */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">Progress</span>
                  <span className="font-medium tabular-nums">{paymentProgress}%</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                  <div
                    className={
                      "h-full transition-all " +
                      (isFullyPaid ? "bg-green-500" : "bg-primary")
                    }
                    style={{ width: `${paymentProgress}%` }}
                  />
                </div>
              </div>

              {/* Meta rows */}
              <div className="rounded-lg border bg-card px-4">
                <InfoRow
                  label="Payment Status"
                  value={
                    <Badge variant={statusVariant(pkgDetail.payment_status)} className="capitalize">
                      {humanize(pkgDetail.payment_status)}
                    </Badge>
                  }
                />
                <Separator />
                <InfoRow
                  label="Mode of Payment"
                  value={humanize(pkgDetail.mode_of_payment)}
                />
                <Separator />
                <InfoRow
                  label="Installment Term"
                  value={
                    pkgDetail.installment_term
                      ? `${pkgDetail.installment_term} ${
                          pkgDetail.installment_term === 1 ? "Year" : "Years"
                        }`
                      : "—"
                  }
                />
                <Separator />
                <InfoRow
                  label="Service Status"
                  value={
                    <Badge variant={statusVariant(pkgDetail.service_status)} className="capitalize">
                      {humanize(pkgDetail.service_status)}
                    </Badge>
                  }
                />
              </div>
            </Section>
          )}

          {/* ---------- Schedule ---------- */}
          {pkgDetail && (
            <Section title="Schedule" icon={Calendar}>
              <div className="rounded-lg border bg-card px-4">
                <InfoRow
                  label="Payment Start"
                  value={formatDate(pkgDetail.payment_start_date)}
                />
                <Separator />
                <InfoRow
                  label="Payment End"
                  value={formatDate(pkgDetail.payment_end_date)}
                />
                <Separator />
                <InfoRow
                  label="Service Start"
                  value={formatDate(pkgDetail.service_start_date)}
                />
                <Separator />
                <InfoRow
                  label="Service End"
                  value={formatDate(pkgDetail.service_end_date)}
                />
              </div>
            </Section>
          )}

          {/* ---------- Inclusions ---------- */}
          {inclusions.length > 0 && (
            <Section title={`Inclusions (${inclusions.length})`} icon={CheckCircle2}>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {inclusions.map((inclusion) => (
                  <div
                    key={inclusion.id}
                    className="rounded-lg border bg-card p-3"
                  >
                    <div className="flex items-start gap-2">
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 text-green-600 dark:text-green-500 shrink-0" />
                      <div className="min-w-0">
                        <p className="font-medium text-sm">{inclusion.name}</p>
                        {inclusion.description && (
                          <p className="mt-0.5 text-xs text-muted-foreground">
                            {inclusion.description}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </Section>
          )}

          {/* ---------- Beneficiaries ---------- */}
          {beneficiaries.length > 0 && (
            <Section title={`Beneficiaries (${beneficiaries.length})`} icon={Users}>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {beneficiaries.map((beneficiary) => (
                  <div
                    key={beneficiary.id}
                    className="rounded-lg border bg-card p-3"
                  >
                    <p className="font-medium text-sm">{beneficiary.name}</p>
                    <div className="mt-1 space-y-0.5 text-xs text-muted-foreground">
                      <p>
                        <span className="text-muted-foreground/70">Relationship:</span>{" "}
                        <span className="text-foreground capitalize">
                          {beneficiary.beneficiary_relationship}
                        </span>
                      </p>
                      <p>
                        <span className="text-muted-foreground/70">Birthdate:</span>{" "}
                        <span className="text-foreground">
                          {formatDate(beneficiary.beneficiary_birthdate)}
                        </span>
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </Section>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}

export default PackageDetailsModal