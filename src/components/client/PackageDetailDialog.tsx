import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Box, CheckCircle2, Gift, Percent } from "lucide-react"
import type { ClientPackage, ServicePackage } from "@/types/plan.type.ts"
import { formatMoney, formatPeso, toNumber } from "@/lib/money"

type PackageLike = ServicePackage | ClientPackage

interface PackageDetailDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  pkg: PackageLike | null
}

const isClientPackage = (pkg: PackageLike): pkg is ClientPackage =>
  "service_package" in pkg

/**
 * Full package detail dialog. Mirrors the mobile PackageDetailModal concept,
 * adapted for web with shadcn/ui. Accepts either a catalog `ServicePackage`
 * or a client's `ClientPackage` and normalises to the service package.
 */
export function PackageDetailDialog({
  open,
  onOpenChange,
  pkg,
}: PackageDetailDialogProps) {
  const servicePackage = pkg
    ? isClientPackage(pkg)
      ? pkg.service_package
      : pkg
    : null
  const quantity = pkg && isClientPackage(pkg) ? pkg.quantity : undefined

  if (!servicePackage) return null

  const inclusions = servicePackage.inclusions ?? []
  const subtotal = toNumber(servicePackage.price) * (quantity ?? 1)

  const oneTimeDiscount = toNumber(servicePackage.one_time_payment_discount)
  const hasOneTimeDiscount =
    oneTimeDiscount > 0 &&
    servicePackage.available_payment_frequencies?.includes("one_time_payment")
  const discountedPrice = hasOneTimeDiscount
    ? toNumber(servicePackage.price) * (1 - oneTimeDiscount / 100)
    : null

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] w-[calc(100%-1.5rem)] max-w-2xl overflow-y-auto p-0 sm:max-w-2xl">
        <DialogHeader className="border-b border-border/60 p-5 pr-12 text-left">
          <DialogTitle className="text-xl font-bold tracking-tight sm:text-2xl">
            {servicePackage.name}
          </DialogTitle>
          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
            <span className="text-xl font-bold text-primary sm:text-2xl">
              ₱{formatMoney(discountedPrice ?? servicePackage.price)}
            </span>
            {hasOneTimeDiscount && (
              <span className="text-sm text-muted-foreground line-through">
                ₱{formatMoney(servicePackage.price)}
              </span>
            )}
            {toNumber(servicePackage.base_price) > 0 &&
              toNumber(servicePackage.base_price) !==
                toNumber(servicePackage.price) && (
                <span className="text-sm text-muted-foreground line-through">
                  ₱{formatMoney(servicePackage.base_price)}
                </span>
              )}
            {quantity != null && quantity > 1 && (
              <span className="text-sm text-muted-foreground">
                × {quantity}
              </span>
            )}
          </div>
          {servicePackage.description && (
            <DialogDescription className="mt-1 text-sm leading-relaxed text-muted-foreground">
              {servicePackage.description}
            </DialogDescription>
          )}
        </DialogHeader>

        {hasOneTimeDiscount && (
          <div className="px-5">
            <section className="rounded-xl border border-primary/20 bg-primary/10 p-4">
              <div className="flex items-start gap-3">
                <Percent className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                <div className="text-sm leading-relaxed">
                  <p className="font-semibold text-primary">
                    One-Time Payment Special
                  </p>
                  <p className="mt-0.5">
                    Pay once and save {oneTimeDiscount}% — pay only{" "}
                    <span className="font-bold">
                      {formatPeso(discountedPrice)}
                    </span>{" "}
                    instead of {formatPeso(servicePackage.price)}.
                  </p>
                </div>
              </div>
            </section>
          </div>
        )}

        <div className="space-y-5 p-5">
          {/* Casket details */}
          {servicePackage.casket && (
            <section className="rounded-xl border border-primary/20 bg-primary/10 p-4">
              <div className="mb-2 flex items-center gap-2">
                <Box className="h-4 w-4 text-primary" />
                <h4 className="text-sm font-semibold text-primary">
                  Casket details
                </h4>
              </div>
              <dl className="grid grid-cols-2 gap-3 text-sm">
                <div>
                  <dt className="text-xs text-muted-foreground">Type</dt>
                  <dd className="text-foreground">
                    {servicePackage.casket.type}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Color</dt>
                  <dd className="text-foreground">
                    {servicePackage.casket.color}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Size</dt>
                  <dd className="text-foreground">
                    {servicePackage.casket.size}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Price</dt>
                  <dd className="text-foreground">
                    ₱{formatMoney(servicePackage.casket.price)}
                  </dd>
                </div>
              </dl>
            </section>
          )}

          {/* Payment options */}
          {!!servicePackage.available_payment_frequencies?.length && (
            <section>
              <h4 className="mb-2 text-sm font-semibold text-card-foreground">
                Payment options
              </h4>
              <div className="flex flex-wrap gap-2">
                {servicePackage.available_payment_frequencies.map((freq) => {
                  const isOneTime = freq === "one_time_payment"
                  return (
                    <span
                      key={freq}
                      className={`rounded-full px-3 py-1 text-xs font-medium capitalize ${
                        isOneTime && hasOneTimeDiscount
                          ? "border bg-primary/10 text-primary"
                          : "bg-primary/10 text-primary"
                      }`}
                    >
                      {freq.replace(/_/g, " ")}
                      {isOneTime && hasOneTimeDiscount && (
                        <span className="text-white"> (−{oneTimeDiscount}%)</span>
                      )}
                    </span>
                  )
                })}
              </div>
            </section>
          )}

          {/* Inclusions */}
          <section>
            <h4 className="mb-2 flex items-center gap-2 text-sm font-semibold text-card-foreground">
              <Gift className="h-4 w-4 text-primary" />
              Inclusions ({inclusions.length})
            </h4>
            {inclusions.length > 0 ? (
              <div className="max-h-64 space-y-2 overflow-y-auto rounded-xl bg-muted/50 p-3">
                {inclusions.map((inc, idx) => (
                  <div
                    key={inc.id ?? idx}
                    className="rounded-lg border border-border bg-card p-3"
                  >
                    <div className="flex items-start gap-2">
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-500" />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-card-foreground">
                          {inc.name}
                        </p>
                        {inc.description && (
                          <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                            {inc.description}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="rounded-xl border border-dashed border-border bg-muted/40 p-4 text-sm text-muted-foreground">
                No inclusions listed for this package.
              </p>
            )}
          </section>

          {/* Summary */}
          <section className="rounded-xl border border-primary/20 bg-primary/10 p-4">
            <div className="flex items-end justify-between gap-4">
              <div>
                <p className="text-xs text-muted-foreground">
                  {quantity != null && quantity > 1
                    ? "Subtotal"
                    : "Total price"}
                </p>
                <p className="text-lg font-bold text-primary">
                  ₱{formatMoney(subtotal)}
                </p>
              </div>
              {quantity != null && quantity > 1 && (
                <p className="text-xs text-muted-foreground">
                  ₱{formatMoney(servicePackage.price)} × {quantity}
                </p>
              )}
            </div>
          </section>
        </div>

        <div className="border-t border-border/60 p-4 sm:p-5">
          <Button
            onClick={() => onOpenChange(false)}
            className="h-11 w-full rounded-xl"
          >
            Close
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
