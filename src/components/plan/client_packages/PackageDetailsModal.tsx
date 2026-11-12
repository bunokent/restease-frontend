import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import {
  Box,
  Calendar,
  CheckCircle2,
  Palette,
  Pencil,
  Ruler,
  Users,
  Wallet,
} from "lucide-react"
import type { ClientPackage, Casket } from "@/types/plan.type"
import ScrollbarStyle from "@/components/case/ScrollbarStyle"
import { useAutoHideScrollbar } from "@/hooks/useAutoHideScrollbar"

interface PackageDetailsModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  selectedPackage: ClientPackage | null
  formatDate: (dateString: string | null | undefined) => string
  formatCurrency: (amount: number | string | undefined) => string
  /** Opens the edit form for this package. */
  onEditPackage?: (pkg: ClientPackage) => void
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

// ---------- Progress ring ----------

const ProgressRing = ({
  value,
  size = 92,
  stroke = 8,
  tone = "primary",
}: {
  value: number
  size?: number
  stroke?: number
  tone?: "primary" | "emerald"
}) => {
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  const offset = c - (Math.min(Math.max(value, 0), 100) / 100) * c
  const color = tone === "emerald" ? "stroke-emerald-500" : "stroke-primary"
  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg
        width={size}
        height={size}
        className="-rotate-90"
        aria-hidden="true"
      >
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          strokeWidth={stroke}
          className="fill-none stroke-muted"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={offset}
          className={`fill-none transition-all duration-500 ${color}`}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-lg font-semibold tabular-nums">
          {Math.round(value)}%
        </span>
        <span className="text-[10px] uppercase tracking-wide text-muted-foreground">
          Paid
        </span>
      </div>
    </div>
  )
}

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

const STATUS_STYLES: Record<
  string,
  { label: string; className: string; dot: string }
> = {
  active: {
    label: "Active",
    className:
      "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950 dark:text-emerald-400 dark:border-emerald-900",
    dot: "bg-emerald-500",
  },
  inactive: {
    label: "Inactive",
    className:
      "bg-zinc-50 text-zinc-600 border-zinc-200 dark:bg-zinc-900 dark:text-zinc-400 dark:border-zinc-800",
    dot: "bg-zinc-400",
  },
  deceased: {
    label: "Deceased",
    className:
      "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950 dark:text-rose-400 dark:border-rose-900",
    dot: "bg-rose-500",
  },
}

const StatusBadge = ({ status }: { status: string }) => {
  const s = STATUS_STYLES[status] ?? STATUS_STYLES.inactive
  return (
    <span
      className={
        "inline-flex items-center gap-1 rounded-full border px-1.5 py-0.5 text-[10px] font-medium " +
        s.className
      }
    >
      <span className={"h-1.5 w-1.5 rounded-full " + s.dot} />
      {s.label}
    </span>
  )
}

// ---------- Main component ----------

const PackageDetailsModal = ({
  open,
  onOpenChange,
  selectedPackage,
  formatDate,
  formatCurrency,
  onEditPackage,
}: PackageDetailsModalProps) => {
  /* ---------- Auto-hide scrollbar ref ---------- */
  const scrollRef = useAutoHideScrollbar<HTMLDivElement>()

  if (!selectedPackage) return null

  const pkgDetail = selectedPackage.details?.[0]
  const servicePackage = selectedPackage.service_package
  const casket = servicePackage?.casket
  const inclusions = servicePackage?.inclusions ?? []
  const beneficiary = pkgDetail?.beneficiary ?? null

  const paymentProgress = Math.min(
    Math.max(pkgDetail?.payment_progress ?? 0, 0),
    100
  )
  const isFullyPaid = pkgDetail?.payment_status === "fully_paid"

  // Packages that are awaiting case approval, already used, or lapsed can no
  // longer be edited. Editing is still allowed for every other status.
  const packageStatus = (selectedPackage.status || "").toLowerCase()
  const isLapsed = packageStatus === "lapsed"
  const canUpdate =
    packageStatus !== "subject_for_approval" &&
    packageStatus !== "used" &&
    !isLapsed

  return (
    <>
      <ScrollbarStyle />

      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="flex max-h-[90vh] max-w-4xl! flex-col gap-0 overflow-hidden p-0">
          {/* -------- Header -------- */}
          <DialogHeader className="shrink-0 border-b bg-muted/30 px-6 py-5 pr-14">
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0 space-y-1">
                <DialogTitle className="flex flex-wrap items-center gap-2">
                  {servicePackage?.name ?? "Package Details"}
                  {selectedPackage.status && (
                    <Badge
                      variant={statusVariant(selectedPackage.status)}
                      className="capitalize"
                    >
                      {selectedPackage.status}
                    </Badge>
                  )}
                </DialogTitle>
                <DialogDescription>
                  {servicePackage?.description ?? "Package information"}
                </DialogDescription>
                <p className="text-xs text-muted-foreground">
                  Package No:{" "}
                  <span className="font-mono font-medium text-foreground">
                    {selectedPackage.package_no}
                  </span>
                </p>
              </div>

              {onEditPackage && (canUpdate || isLapsed) && (
                <div className="flex shrink-0 flex-col items-end gap-1.5">
                  <Button
                    variant={isLapsed ? "destructive" : "outline"}
                    size="sm"
                    className="gap-1.5"
                    disabled={isLapsed}
                    title={
                      isLapsed
                        ? "This package is lapsed and can no longer be updated."
                        : undefined
                    }
                    onClick={() => {
                      onOpenChange(false)
                      onEditPackage(selectedPackage)
                    }}
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Update
                  </Button>
                  {isLapsed && (
                    <p className="max-w-48 text-right text-[11px] font-medium text-destructive">
                      Lapsed packages cannot be updated.
                    </p>
                  )}
                </div>
              )}
            </div>
          </DialogHeader>

          {/* -------- Scrollable body -------- */}
          <div
            ref={scrollRef}
            data-scrollbar="fancy"
            className="min-h-0 flex-1 overflow-y-auto px-6 py-6"
          >
            <div className="space-y-6">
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
                  <div className="space-y-4">
                    {/* Hero payment summary */}
                    <div className="rounded-lg border bg-card p-4">
                      <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-center sm:gap-6">
                        <ProgressRing
                          value={paymentProgress}
                          tone={isFullyPaid ? "emerald" : "primary"}
                        />
                        <div className="grid flex-1 grid-cols-1 gap-3 sm:grid-cols-3">
                          <StatCard
                            label="Total"
                            value={formatCurrency(pkgDetail.total_amount)}
                          />
                          <StatCard
                            label="Paid"
                            value={formatCurrency(pkgDetail.total_paid ?? 0)}
                            valueClassName="text-emerald-600 dark:text-emerald-500"
                          />
                          <StatCard
                            label={isFullyPaid ? "Fully Paid" : "Remaining"}
                            value={formatCurrency(pkgDetail.remaining_balance ?? 0)}
                            valueClassName={
                              isFullyPaid
                                ? "text-emerald-600 dark:text-emerald-500"
                                : "text-amber-600 dark:text-amber-500"
                            }
                          />
                        </div>
                      </div>
                    </div>

                    {/* Secondary detail */}
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                      <StatCard
                        label="Per Payment"
                        value={formatCurrency(pkgDetail.payment_amount ?? 0)}
                        hint={humanize(pkgDetail.payment_frequency)}
                      />
                      <StatCard
                        label="Installment Term"
                        value={
                          pkgDetail.installment_term
                            ? `${pkgDetail.installment_term} ${
                                pkgDetail.installment_term === 1 ? "Year" : "Years"
                              }`
                            : "—"
                        }
                      />
                      <StatCard
                        label="Service Status"
                        value={
                          <Badge
                            variant={statusVariant(pkgDetail.service_status)}
                            className="capitalize"
                          >
                            {humanize(pkgDetail.service_status)}
                          </Badge>
                        }
                      />
                    </div>

                    {/* Meta rows */}
                    <div className="rounded-lg border bg-card px-4">
                      <InfoRow
                        label="Payment Status"
                        value={
                          <Badge
                            variant={statusVariant(pkgDetail.payment_status)}
                            className="capitalize"
                          >
                            {humanize(pkgDetail.payment_status)}
                          </Badge>
                        }
                      />
                      <Separator />
                      <InfoRow
                        label="Payment Frequency"
                        value={humanize(pkgDetail.payment_frequency)}
                      />
                    </div>
                  </div>
                </Section>
              )}

              {/* ---------- Schedule ---------- */}
              {pkgDetail && (
                <Section title="Schedule" icon={Calendar}>
                  <div className="rounded-lg border bg-card px-4">
                    <InfoRow
                      label="Created At"
                      value={formatDate(pkgDetail.created_at)}
                    />
                    <InfoRow
                      label="Payment Start"
                      value={formatDate(pkgDetail.payment_start_date)}
                    />
                    <Separator />
                    <InfoRow
                      label="Payment End"
                      value={formatDate(pkgDetail.payment_end_date)}
                    />
                  </div>
                </Section>
              )}

              {/* ---------- Inclusions ---------- */}
              {inclusions.length > 0 && (
                <Section
                  title={`Inclusions (${inclusions.length})`}
                  icon={CheckCircle2}
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {inclusions.map((inclusion) => (
                      <div
                        key={inclusion.id}
                        className="rounded-lg border bg-card p-3"
                      >
                        <div className="flex items-start gap-2">
                          <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 text-emerald-600 dark:text-emerald-500 shrink-0" />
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

              {/* ---------- Beneficiary ---------- */}
              {beneficiary && (
                <Section title="Beneficiary" icon={Users}>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <div className="relative rounded-lg border bg-card p-3">
                      {/* Status badge */}
                      <div className="absolute right-2 top-2">
                        <StatusBadge status={beneficiary.status ?? "active"} />
                      </div>

                      <p
                        className="truncate pr-16 text-sm font-medium"
                        title={beneficiary.name}
                      >
                        {beneficiary.name}
                      </p>

                      <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-muted-foreground">
                        <span className="truncate">
                          <span className="text-muted-foreground/70">Relationship:</span>{" "}
                          <span className="text-foreground capitalize">
                            {beneficiary.beneficiary_relationship}
                          </span>
                        </span>
                        {beneficiary.age !== undefined && (
                          <span className="truncate">
                            <span className="text-muted-foreground/70">Age:</span>{" "}
                            <span className="text-foreground">{beneficiary.age}</span>
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </Section>
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}

export default PackageDetailsModal