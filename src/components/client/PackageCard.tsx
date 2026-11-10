import { useState } from "react"
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible"
import {
  AlertTriangle,
  Box,
  Calendar,
  CheckCircle2,
  ChevronDown,
  CreditCard,
  Gift,
  Users,
} from "lucide-react"
import type { ClientPackage, ServicePackage } from "@/types/plan.type.ts"
import { StatusPill, type PillTone } from "./StatusPill"
import { cn } from "@/lib/utils"
import { formatMoney } from "@/lib/money"

const statusTone = (status?: string): PillTone => {
  switch (status?.toLowerCase()) {
    case "active":
    case "paid":
    case "completed":
    case "fully_paid":
      return "success"
    case "pending":
    case "in_progress":
    case "partial":
      return "warning"
    case "cancelled":
    case "expired":
    case "lapsed":
    case "inactive":
    case "overdue":
      return "danger"
    default:
      return "muted"
  }
}

const prettify = (value?: string | null) =>
  value ? value.replace(/_/g, " ") : "—"

/** Backend adds these derived fields to some client package responses. */
type ClientPackageWithOverdue = ClientPackage & {
  months_overdue?: number
  overdue_payment_count?: number
  overdue_amount?: number
  reinstatement_fee_amount?: number
}

interface PackageCardProps {
  pkg: ClientPackage
  onViewInclusions?: (pkg: ServicePackage) => void
  className?: string
}

function MetaRow({
  icon: Icon,
  label,
  children,
}: {
  icon: React.ElementType
  label: string
  children: React.ReactNode
}) {
  return (
    <div className="flex items-start gap-2">
      <Icon className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
      <p className="min-w-0 text-sm leading-snug text-muted-foreground">
        <span className="font-semibold text-foreground">{label}:</span>{" "}
        {children}
      </p>
    </div>
  )
}

/**
 * Detailed client package card. Mirrors the mobile PackageCard concept,
 * adapted for web with shadcn/ui and a mobile-first stacked layout.
 */
export function PackageCard({
  pkg,
  onViewInclusions,
  className,
}: PackageCardProps) {
  const [showInclusions, setShowInclusions] = useState(false)

  const servicePackage = pkg?.service_package
  const detail = pkg?.details?.[0]

  // A package without its definition or its detail row cannot be rendered —
  // skip it rather than crash the whole list.
  if (!servicePackage || !detail) return null

  const inclusions = servicePackage.inclusions ?? []
  const beneficiary = detail.beneficiary

  const installmentAmount = detail.payment_amount
    ? formatMoney(detail.payment_amount)
    : "—"

  // ---------- Overdue info ----------
  const pkgAny = pkg as ClientPackageWithOverdue
  const monthsOverdue =
    typeof pkgAny.months_overdue === "number" ? pkgAny.months_overdue : 0
  const overduePaymentCount =
    typeof pkgAny.overdue_payment_count === "number"
      ? pkgAny.overdue_payment_count
      : 0
  const overdueAmount =
    typeof pkgAny.overdue_amount === "number" ? pkgAny.overdue_amount : 0
  const reinstatementFeeAmount =
    typeof pkgAny.reinstatement_fee_amount === "number"
      ? pkgAny.reinstatement_fee_amount
      : 0
  const isInactive = pkg.status?.toLowerCase() === "inactive"
  const isOverdueNoticeable =
    isInactive && (monthsOverdue > 0 || overduePaymentCount > 0)

  return (
    <div
      className={cn(
        "flex h-full flex-col rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-5",
        className
      )}
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <h3 className="text-base leading-snug font-bold tracking-tight text-card-foreground sm:text-lg">
            {servicePackage.name}
          </h3>
          <p className="mt-1 text-lg font-bold tracking-tight text-primary sm:text-xl">
            ₱{formatMoney(servicePackage.price)}
          </p>
        </div>
        <StatusPill tone={statusTone(pkg.status)} label={pkg.status} />
      </div>

      {isOverdueNoticeable && (
        <div className="mt-2 flex items-start gap-1.5 rounded-lg bg-destructive/10 px-2.5 py-1.5">
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-destructive" />
          <span className="text-xs font-semibold text-destructive">
            Overdue {monthsOverdue}mo • {overduePaymentCount} payment(s)
          </span>
        </div>
      )}

      {servicePackage.description && (
        <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-muted-foreground">
          {servicePackage.description}
        </p>
      )}

      {/* Casket details */}
      {servicePackage.casket && (
        <div className="mt-3 rounded-xl bg-primary/10 p-3">
          <div className="mb-1.5 flex items-center gap-2">
            <Box className="h-4 w-4 text-primary" />
            <span className="text-sm font-semibold text-primary">
              Casket details
            </span>
          </div>
          <dl className="grid grid-cols-2 gap-x-3 gap-y-1 text-sm text-foreground">
            <div className="col-span-1">
              <dt className="text-xs text-muted-foreground">Type</dt>
              <dd>{servicePackage.casket.type}</dd>
            </div>
            <div className="col-span-1">
              <dt className="text-xs text-muted-foreground">Color</dt>
              <dd>{servicePackage.casket.color}</dd>
            </div>
            <div className="col-span-1">
              <dt className="text-xs text-muted-foreground">Size</dt>
              <dd>{servicePackage.casket.size}</dd>
            </div>
            <div className="col-span-1">
              <dt className="text-xs text-muted-foreground">Price</dt>
              <dd>₱{formatMoney(servicePackage.casket.price)}</dd>
            </div>
          </dl>
        </div>
      )}

      {/* Inclusions accordion */}
      {inclusions.length > 0 && (
        <div className="mt-3 overflow-hidden rounded-xl border border-border/60 bg-muted/60">
          <Collapsible open={showInclusions} onOpenChange={setShowInclusions}>
            <CollapsibleTrigger className="flex w-full items-center justify-between gap-3 p-3 text-left">
              <span className="flex items-center gap-2">
                <Gift className="h-4 w-4 text-primary" />
                <span className="text-sm font-semibold text-foreground">
                  Inclusions ({inclusions.length})
                </span>
              </span>
              <span className="flex items-center gap-1">
                <span className="text-xs font-medium text-primary">
                  {showInclusions ? "Hide" : "Show"}
                </span>
                <ChevronDown
                  className={cn(
                    "h-4 w-4 text-primary transition-transform",
                    showInclusions && "rotate-180"
                  )}
                />
              </span>
            </CollapsibleTrigger>
            <CollapsibleContent className="space-y-2 p-3 pt-0">
              {inclusions.map((inclusion) => (
                <div
                  key={inclusion.id}
                  className="rounded-lg border border-border bg-card p-3"
                >
                  <div className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-500" />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-card-foreground">
                        {inclusion.name}
                      </p>
                      {inclusion.description && (
                        <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                          {inclusion.description}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </CollapsibleContent>
          </Collapsible>
        </div>
      )}

      {onViewInclusions && (
        <button
          type="button"
          className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-primary/20 bg-primary/10 py-2.5 text-sm font-medium text-primary transition-colors hover:bg-primary/15"
          onClick={() => onViewInclusions(servicePackage)}
        >
          <Gift className="h-4 w-4" />
          View full package details
        </button>
      )}

      {/* Service schedule */}
      <div className="mt-4 space-y-1.5 border-t border-border pt-4">
        <MetaRow icon={Calendar} label="Service">
          {detail.service_start_date || "—"} – {detail.service_end_date || "—"}
        </MetaRow>
        <MetaRow icon={CreditCard} label="Payment">
          {prettify(detail.payment_frequency)}
          {detail.installment_term
            ? ` • ${detail.installment_term} term(s)`
            : ""}
        </MetaRow>
        <MetaRow icon={CreditCard} label="Per installment">
          ₱{installmentAmount}
        </MetaRow>
        <MetaRow icon={Users} label="Quantity">
          {pkg.quantity}
        </MetaRow>
      </div>

      {/* Status chips */}
      <div className="mt-4 flex flex-wrap gap-2">
        <StatusPill
          tone={statusTone(detail.payment_status)}
          label={`Payment: ${prettify(detail.payment_status)}`}
        />
        <StatusPill
          tone={statusTone(detail.service_status)}
          label={`Service: ${prettify(detail.service_status)}`}
        />
      </div>

      {/* Overdue details */}
      {isOverdueNoticeable && (
        <div className="mt-4 rounded-xl border border-destructive/20 bg-destructive/5 p-3">
          <p className="mb-2 text-[11px] font-semibold tracking-wide text-destructive uppercase">
            Overdue — reinstatement required
          </p>
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <p className="text-muted-foreground">Months overdue</p>
              <p className="mt-0.5 font-mono font-semibold text-destructive">
                {monthsOverdue}
              </p>
            </div>
            <div>
              <p className="text-muted-foreground">Payments overdue</p>
              <p className="mt-0.5 font-mono font-semibold text-destructive">
                {overduePaymentCount}
              </p>
            </div>
            <div>
              <p className="text-muted-foreground">Overdue balance</p>
              <p className="mt-0.5 font-mono font-semibold text-destructive">
                ₱{formatMoney(overdueAmount)}
              </p>
            </div>
            {reinstatementFeeAmount > 0 && (
              <div>
                <p className="text-muted-foreground">Reinstatement fee</p>
                <p className="mt-0.5 font-mono font-semibold text-destructive">
                  ₱{formatMoney(reinstatementFeeAmount)}
                </p>
              </div>
            )}
          </div>
          <p className="mt-2 text-xs leading-relaxed text-destructive/80">
            Pay the full overdue balance
            {reinstatementFeeAmount > 0 ? " plus the reinstatement fee" : ""} to
            reinstate this package.
          </p>
        </div>
      )}

      {/* Beneficiary */}
      <div className="mt-4 border-t border-border pt-4">
        <div className="flex items-center gap-2">
          <Users className="h-4 w-4 text-primary" />
          <span className="text-sm font-semibold text-card-foreground">
            Beneficiary
          </span>
        </div>
        {beneficiary ? (
          <div className="mt-1 flex items-center justify-between gap-3">
            <p className="truncate text-sm text-muted-foreground">
              {beneficiary.name}
            </p>
            <p className="shrink-0 text-xs text-muted-foreground capitalize">
              {beneficiary.beneficiary_relationship}
            </p>
          </div>
        ) : (
          <p className="mt-1 text-sm text-muted-foreground">
            No beneficiary recorded.
          </p>
        )}
      </div>
    </div>
  )
}

export default PackageCard
