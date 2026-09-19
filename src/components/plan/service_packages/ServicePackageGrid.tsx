// components/plan/ServicePackageGrid.tsx
import { Edit, Trash2, Package, Users, Wallet } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { cn } from "@/lib/utils"
import type { ServicePackage } from "@/types/plan.type"

interface ServicePackageGridProps {
  servicePackages: ServicePackage[]
  loading?: boolean
  onEdit?: (servicePackage: ServicePackage) => void
  onDelete?: (servicePackage: ServicePackage) => void
  emptyMessage?: string
  emptySubmessage?: string
  skeletonCount?: number
}

const ServicePackageGrid: React.FC<ServicePackageGridProps> = ({
  servicePackages,
  loading = false,
  onEdit,
  onDelete,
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
                <Skeleton className="h-8 w-8 rounded-md" />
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
      <Card className="py-12 text-center">
        <CardContent>
          <Package className="mx-auto h-12 w-12 text-muted-foreground" />
          <h3 className="mt-4 text-lg font-semibold">{emptyMessage}</h3>
          <p className="text-sm text-muted-foreground">{emptySubmessage}</p>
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

        return (
          <Card
            key={sp.id}
            className="group relative flex flex-col overflow-hidden transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md"
          >
            {/* Left accent bar (status) */}
            <div
              className={cn(
                "absolute inset-y-0 left-0 w-1",
                isActive ? "bg-emerald-500" : "bg-muted-foreground/40"
              )}
            />

            <CardHeader className="pl-5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  {/* Status badge + casket */}
                  <div className="mb-2 flex items-center gap-2">
                    <Badge
                      variant="outline"
                      className={cn(
                        "h-5 gap-1 rounded-full px-2 text-[10px] font-medium",
                        isActive
                          ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                          : "border-muted-foreground/20 bg-muted text-muted-foreground"
                      )}
                    >
                      <span
                        className={cn(
                          "h-1.5 w-1.5 rounded-full",
                          isActive ? "bg-emerald-500" : "bg-muted-foreground/60"
                        )}
                      />
                      {isActive ? "Active" : "Inactive"}
                    </Badge>

                    {sp.casket && (
                      <span
                        className="truncate text-[11px] text-muted-foreground"
                        title={sp.casket.type}
                      >
                        {sp.casket.type}
                      </span>
                    )}
                  </div>

                  {/* Name */}
                  <CardTitle className="line-clamp-1 text-base">
                    {sp.name}
                  </CardTitle>

                  {/* Description */}
                  <CardDescription className="mt-1 line-clamp-2 min-h-[2.5rem]">
                    {sp.description}
                  </CardDescription>
                </div>

                {/* Actions */}
                <div className="flex gap-0.5 opacity-0 transition-opacity group-hover:opacity-100">
                  {onEdit && (
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      onClick={() => onEdit(sp)}
                    >
                      <Edit className="h-4 w-4" />
                    </Button>
                  )}
                  {onDelete && (
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-muted-foreground hover:text-destructive"
                      onClick={() => onDelete(sp)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              </div>
            </CardHeader>

            <CardContent className="mt-auto pl-5">
              {/* Price block */}
              <div className="mb-3 rounded-lg border bg-muted/30 px-3 py-2.5">
                <div className="flex items-baseline justify-between">
                  <div>
                    <p className="text-[10px] font-medium tracking-wide text-muted-foreground uppercase">
                      Price
                    </p>
                    <p className="text-lg leading-tight font-bold tracking-tight text-foreground">
                      ₱{sp.price}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-[10px] font-medium tracking-wide text-muted-foreground uppercase">
                      Base
                    </p>
                    <p className="text-sm font-medium text-muted-foreground">
                      ₱{sp.base_price}
                    </p>
                  </div>
                </div>
              </div>

              {/* Meta row */}
              <div className="flex items-center gap-3 border-t pt-3 text-xs text-muted-foreground">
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
