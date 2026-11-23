import { ChevronRight, Gift, Percent } from "lucide-react"
import type { ServicePackage } from "@/types/plan.type.ts"
import { cn } from "@/lib/utils"
import { formatPeso, toNumber } from "@/lib/money"
import { Button } from "@/components/ui/button"

interface AvailablePackageCardProps {
  pkg: ServicePackage
  onPress: () => void
  onPreOrder: () => void
  className?: string
}

/**
 * Compact card for an available service package. Mirrors the mobile
 * AvailablePackageCard concept, adapted for web as a tappable card that works
 * both in a horizontal mobile carousel and a desktop grid. Tapping the card
 * opens the details dialog; the Pre-Order button opens the client pre-order
 * dialog with this package preselected.
 */
export function AvailablePackageCard({
  pkg,
  onPress,
  onPreOrder,
  className,
}: AvailablePackageCardProps) {
  const frequencies = Array.isArray(pkg.available_payment_frequencies)
    ? pkg.available_payment_frequencies
    : []

  const oneTimeDiscount = toNumber(pkg.one_time_payment_discount)
  const hasOneTimeDiscount =
    oneTimeDiscount > 0 && frequencies.includes("one_time_payment")
  const discountedPrice = hasOneTimeDiscount
    ? toNumber(pkg.price) * (1 - oneTimeDiscount / 100)
    : null

  return (
    <div
      role="button"
      tabIndex={0}
      aria-label={`View details for ${pkg.name}`}
      onClick={onPress}
      onKeyDown={(e) => {
        if (e.target !== e.currentTarget) return
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault()
          onPress()
        }
      }}
      className={cn(
        "group flex h-full w-[16.5rem] shrink-0 snap-start cursor-pointer flex-col rounded-2xl border border-border bg-card p-4 text-left shadow-sm transition-all hover:border-primary/40 hover:shadow-md focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none md:w-auto md:shrink",
        className
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <h3 className="line-clamp-2 text-sm leading-snug font-semibold text-card-foreground">
          {pkg.name}
        </h3>
        <ChevronRight className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
      </div>

      {hasOneTimeDiscount && (
        <div className="mt-1 flex items-center gap-2">
          <span
            className="inline-flex items-center justify-center rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-semibold ring-1 ring-primary/20"
          >
            <Percent className="mr-1.5 h-3 w-3" />
            One-time payment special
          </span>
          <span className="text-[10px] font-medium text-muted-foreground">
            Save {oneTimeDiscount}%
          </span>
        </div>
      )}
      <p className="mt-1 text-lg font-bold tracking-tight text-primary">
        {formatPeso(discountedPrice ?? pkg.price)}
      </p>
      {hasOneTimeDiscount && (
        <p className="text-xs text-muted-foreground line-through">
          {formatPeso(pkg.price)}
        </p>
      )}

      {pkg.description && (
        <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
          {pkg.description}
        </p>
      )}

      <div className="mt-auto pt-3">
        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <Gift className="h-3.5 w-3.5" />
          <span>{pkg.inclusions?.length ?? 0} inclusions</span>
        </div>

        {frequencies.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {frequencies.slice(0, 2).map((freq) => (
              <span
                key={freq}
                className="rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-medium text-primary capitalize"
              >
                {freq.replace(/_/g, " ")}
              </span>
            ))}
            {frequencies.length > 2 && (
              <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] text-muted-foreground">
                +{frequencies.length - 2}
              </span>
            )}
          </div>
        )}

        <Button
          type="button"
          size="sm"
          className="mt-3 w-full"
          aria-label={`Pre-order ${pkg.name}`}
          onClick={(e) => {
            e.stopPropagation()
            onPreOrder()
          }}
        >
          Pre-Order
        </Button>
      </div>
    </div>
  )
}
