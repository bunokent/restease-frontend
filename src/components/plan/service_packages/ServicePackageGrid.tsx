// components/plan/service_packages/ServicePackageGrid.tsx
import { Package, Users, Wallet } from "lucide-react"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { Skeleton } from "@/components/ui/skeleton"
import { cn } from "@/lib/utils"
import type { ServicePackage } from "@/types/service-package.type"

interface ServicePackageGridProps {
  servicePackages: ServicePackage[]
  loading?: boolean
  onCardClick?: (servicePackage: ServicePackage) => void
  emptyMessage?: string
  emptySubmessage?: string
  skeletonCount?: number
}

const ServicePackageGrid: React.FC<ServicePackageGridProps> = ({
  servicePackages,
  loading = false,
  onCardClick,
  emptyMessage = "No service packages",
  emptySubmessage = "Create your first service package",
  skeletonCount = 6,
}) => {
  /* ─────────── Loading ─────────── */
  if (loading) {
    return (
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: skeletonCount }).map((_, i) => (
          <Card key={i}>
            <CardHeader>
              <div className="flex items-start justify-between">
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-5 w-20 rounded-full" />
                  <Skeleton className="h-6 w-3/4" />
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-2/3" />
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <Skeleton className="h-16 w-full rounded-lg" />
            </CardContent>
          </Card>
        ))}
      </div>
    )
  }

  /* ─────────── Empty ─────────── */
  if (servicePackages.length === 0) {
    return (
      <Card className="border-dashed py-16 text-center">
        <CardContent className="flex flex-col items-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-muted">
            <Package className="h-6 w-6 text-muted-foreground" />
          </div>
          <h3 className="mt-4 text-base font-semibold">{emptyMessage}</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            {emptySubmessage}
          </p>
        </CardContent>
      </Card>
    )
  }

  /* ─────────── Cards ─────────── */
  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
      {servicePackages.map((sp) => {
        const isActive = sp.status === "active"
        const inclusionCount = sp.inclusions_count ?? sp.inclusions?.length ?? 0
        const paymentCount = sp.available_payment_frequencies?.length ?? 0
        const isClickable = !!onCardClick

        const oneTimeDiscount = parseFloat(
          String(sp.one_time_payment_discount ?? ""),
        )
        const hasOneTimeDiscount =
          !isNaN(oneTimeDiscount) &&
          oneTimeDiscount > 0 &&
          sp.available_payment_frequencies?.includes("one_time_payment")
        const discountedPrice = hasOneTimeDiscount
          ? parseFloat(sp.price) * (1 - oneTimeDiscount / 100)
          : null

        return (
          <Card
            key={sp.id}
            role={isClickable ? "button" : undefined}
            tabIndex={isClickable ? 0 : undefined}
            onClick={() => onCardClick?.(sp)}
            onKeyDown={(e) => {
              if (!isClickable) return
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault()
                onCardClick?.(sp)
              }
            }}
            className={cn(
              "group relative flex flex-col border-border/60 bg-card transition-all duration-200",
              "hover:border-border hover:shadow-sm",
              isClickable &&
                "cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            )}
          >
            {/* Status accent bar */}
            <div
              className={cn(
                "absolute inset-y-0 left-0 w-[3px]",
                isActive ? "bg-emerald-500" : "bg-muted-foreground/30"
              )}
            />

            <CardHeader className="pb-3 pl-6">
              <div className="min-w-0">
                {/* Status + casket */}
                <div className="mb-2.5 flex items-center gap-2">
                  <div className="flex items-center gap-1.5">
                    <span
                      className={cn(
                        "h-1.5 w-1.5 rounded-full",
                        isActive ? "bg-emerald-500" : "bg-muted-foreground/50"
                      )}
                    />
                    <span
                      className={cn(
                        "text-[11px] font-medium tracking-wide uppercase",
                        isActive
                          ? "text-emerald-600 dark:text-emerald-400"
                          : "text-muted-foreground"
                      )}
                    >
                      {isActive ? "Active" : "Inactive"}
                    </span>
                  </div>

                  {sp.casket && (
                    <>
                      <span className="text-muted-foreground/30">•</span>
                      <span
                        className="truncate text-[11px] text-muted-foreground"
                        title={sp.casket.type}
                      >
                        {sp.casket.type}
                      </span>
                    </>
                  )}
                </div>

                {/* Name */}
                <CardTitle className="line-clamp-1 text-[15px] font-semibold tracking-tight">
                  {sp.name}
                </CardTitle>

                {/* Description */}
                <CardDescription className="mt-1 line-clamp-2 min-h-[2.25rem] text-[13px] leading-snug">
                  {sp.description}
                </CardDescription>
              </div>
            </CardHeader>

            <CardContent className="mt-auto space-y-3 pl-6">
              {/* Price section */}
              <div className="flex items-baseline justify-between">
                <div>
                  {hasOneTimeDiscount ? (
                    <>
                      <p className="text-[10px] font-medium tracking-wider text-muted-foreground uppercase">
                        Package Price
                      </p>
                      <p className="mt-0.5 text-xl font-bold tracking-tight text-foreground line-through">
                        ₱{sp.price}
                      </p>
                      <p className="mt-1 text-sm font-semibold text-emerald-600 dark:text-emerald-400">
                        One-Time Payment Price:
                      </p>
                      <p className="mt-0.5 text-2xl font-bold tracking-tight text-foreground">
                        ₱{discountedPrice!.toFixed(2)}
                      </p>
                      <Badge
                        variant="default"
                        className="mt-1 inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300 text-[10px] font-semibold uppercase tracking-tighter"
                      >
                        <span className="h-1.5 w-1.5 rounded-full bg-amber-500 dark:bg-amber-400" />
                        One-Time Payment Special
                      </Badge>
                    </>
                  ) : (
                    <>
                      <p className="text-[10px] font-medium tracking-wider text-muted-foreground uppercase">
                        Package Price
                      </p>
                      <p className="mt-0.5 text-xl font-bold tracking-tight text-foreground">
                        ₱{sp.price}
                      </p>
                    </>
                  )}
                </div>
                <div className="text-right">
                  <p className="text-[10px] font-medium tracking-wider text-muted-foreground uppercase">
                    Base
                  </p>
                  <p className="mt-0.5 text-[13px] font-medium text-muted-foreground">
                    ₱{sp.base_price}
                  </p>
                </div>
              </div>

              <Separator className="bg-border/60" />

              {/* Meta row */}
              <div className="flex items-center gap-4 text-[12px] text-muted-foreground">
                <div className="flex items-center gap-1.5">
                  <Wallet className="h-3.5 w-3.5" />
                  <span>
                    {paymentCount} payment{paymentCount !== 1 ? "s" : ""}
                  </span>
                </div>

                <div className="flex items-center gap-1.5">
                  <Users className="h-3.5 w-3.5" />
                  <span>
                    {inclusionCount} inclusion
                    {inclusionCount !== 1 ? "s" : ""}
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>
        )
      })}
    </div>
  )
}

export default ServicePackageGrid
