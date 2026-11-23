// components/plan/service_packages/ServicePackageDetailDialog.tsx
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Separator } from "@/components/ui/separator"
import { Check, Package, Wallet, Layers } from "lucide-react"
import type { ServicePackage } from "@/types/service-package.type"

interface ServicePackageDetailDialogProps {
  servicePackage: ServicePackage | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onEnquire?: (servicePackage: ServicePackage) => void
}

const PAYMENT_LABELS: Record<string, string> = {
  monthly: "Monthly",
  one_time_payment: "One-Time Payment",
}

const ServicePackageDetailDialog = ({
  servicePackage,
  open,
  onOpenChange,
  onEnquire,
}: ServicePackageDetailDialogProps) => {
  if (!servicePackage) return null

  const isActive = servicePackage.status === "active"
  const frequencies = servicePackage.available_payment_frequencies ?? []
  const inclusions = servicePackage.inclusions ?? []

  const oneTimeDiscount = parseFloat(
    String(servicePackage.one_time_payment_discount ?? ""),
  )
  const hasOneTimeDiscount =
    !isNaN(oneTimeDiscount) &&
    oneTimeDiscount > 0 &&
    frequencies.includes("one_time_payment")
  const discountedPrice = hasOneTimeDiscount
    ? parseFloat(servicePackage.price) * (1 - oneTimeDiscount / 100)
    : null

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className={[
          "w-full sm:max-w-2xl",
          "max-h-[90vh]",
          "grid grid-rows-[auto_1fr_auto]",
          "gap-0 overflow-hidden p-0",
        ].join(" ")}
      >
        {/* ───── Header ───── */}
        <DialogHeader className="border-b px-6 py-5">
          <div className="flex items-start gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary/10">
              <Package className="h-6 w-6 text-primary" />
            </div>

            <div className="min-w-0 flex-1">
              <DialogTitle className="text-xl leading-tight">
                {servicePackage.name}
              </DialogTitle>

              <div className="mt-2 flex flex-wrap items-center gap-2">
                <Badge
                  variant="outline"
                  className={
                    isActive
                      ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                      : "border-muted-foreground/20 bg-muted text-muted-foreground"
                  }
                >
                  <span
                    className={`mr-1.5 h-1.5 w-1.5 rounded-full ${
                      isActive ? "bg-emerald-500" : "bg-muted-foreground/60"
                    }`}
                  />
                  {isActive ? "Active" : "Inactive"}
                </Badge>

                {servicePackage.casket && (
                  <span className="text-xs text-muted-foreground">
                    {servicePackage.casket.type}
                  </span>
                )}
              </div>

              <DialogDescription className="mt-3 text-sm leading-relaxed">
                {servicePackage.description}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        {/* ───── Body ───── */}
        <ScrollArea className="min-h-0">
          <div className="space-y-6 px-6 py-6">
            {/* Price block */}
            <div className="rounded-lg border bg-muted/30 px-4 py-3">
              <div className="flex items-baseline justify-between">
                <div>
                  {hasOneTimeDiscount ? (
                    <>
                      <p className="text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
                        Package Price
                      </p>
                      <p className="text-2xl font-bold tracking-tight text-foreground line-through">
                        ₱{servicePackage.price}
                      </p>
                      <p className="mt-1 text-sm font-semibold text-emerald-600 dark:text-emerald-400">
                        One-Time Payment Price:
                      </p>
                      <p className="mt-0.5 text-2xl font-bold tracking-tight text-foreground">
                        ₱{discountedPrice!.toFixed(2)}
                      </p>
                    </>
                  ) : (
                    <>
                      <p className="text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
                        Package Price
                      </p>
                      <p className="text-2xl font-bold tracking-tight text-foreground">
                        ₱{servicePackage.price}
                      </p>
                    </>
                  )}
                </div>
                <div className="text-right">
                  <p className="text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
                    Base Price
                  </p>
                  <p className="text-sm font-medium text-muted-foreground">
                    ₱{servicePackage.base_price}
                  </p>
                </div>
              </div>
              {hasOneTimeDiscount && (
                <p className="mt-2 inline-flex items-center gap-1 px-2 py-1 rounded-md bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300 text-xs font-semibold uppercase tracking-tighter">
                  <span className="h-2 w-2 rounded-full bg-amber-500 dark:bg-amber-400" />
                  One-Time Payment Special Discount
                </p>
              )}
            </div>

            {/* Payment options */}
            {frequencies.length > 0 && (
              <div>
                <h4 className="mb-3 flex items-center gap-2 text-sm font-semibold text-foreground">
                  <Wallet className="h-4 w-4 text-primary" />
                  Payment Options
                </h4>
                <div className="flex flex-wrap gap-2">
                  {frequencies.map((freq) => (
                    <Badge
                      key={freq}
                      variant="secondary"
                      className="rounded-full px-3 py-1 text-xs"
                    >
                      {PAYMENT_LABELS[freq] ?? freq}
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            <Separator />

            {/* Casket info */}
            {servicePackage.casket && (
              <div>
                <h4 className="mb-3 flex items-center gap-2 text-sm font-semibold text-foreground">
                  <Layers className="h-4 w-4 text-primary" />
                  Casket
                </h4>
                <div className="rounded-lg border bg-card px-4 py-3">
                  <p className="text-sm font-medium text-foreground">
                    {servicePackage.casket.type}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {servicePackage.casket.color} · {servicePackage.casket.size}
                  </p>
                </div>
              </div>
            )}

            <Separator />

            {/* Inclusions */}
            <div>
              <h4 className="mb-3 flex items-center gap-2 text-sm font-semibold text-foreground">
                <Check className="h-4 w-4 text-primary" />
                What's Included
                <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-normal text-muted-foreground">
                  {inclusions.length}
                </span>
              </h4>

              {inclusions.length > 0 ? (
                <ul className="space-y-2">
                  {inclusions.map((inclusion) => (
                    <li
                      key={inclusion.id}
                      className="flex items-start gap-3 rounded-lg border bg-card px-3 py-2.5"
                    >
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-foreground">
                          {inclusion.name}
                        </p>
                        {inclusion.description && (
                          <p className="mt-0.5 text-xs text-muted-foreground">
                            {inclusion.description}
                          </p>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-muted-foreground">
                  No inclusions listed for this package.
                </p>
              )}
            </div>
          </div>
        </ScrollArea>

        {/* ───── Footer ───── */}
        <DialogFooter className="border-t bg-muted/30 px-6 py-4">
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            Close
          </Button>
          {onEnquire && (
            <Button onClick={() => onEnquire(servicePackage)}>
              Enquire Now
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export default ServicePackageDetailDialog
