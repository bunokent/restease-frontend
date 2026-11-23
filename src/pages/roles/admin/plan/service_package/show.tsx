// pages/roles/admin/plan/service_package/Show.tsx
import { useEffect, useState } from "react"
import { useParams, useNavigate } from "react-router-dom"
import { motion } from "framer-motion"
import {
  ArrowLeft,
  Package,
  Users,
  Wallet,
  Pencil,
  Calendar,
  CheckCircle2,
  XCircle,
  TrendingUp,
  Tag,
  Layers,
  Receipt,
  Sparkles,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { Skeleton } from "@/components/ui/skeleton"
import { fetchServicePackage } from "@/services/service-package.service"
import type { ServicePackage } from "@/types/service-package.type"
import { cn } from "@/lib/utils"
import { useAuth } from "@/contexts/AuthContext"

/* ─────────────────────────────────────────────
   Helpers
   ───────────────────────────────────────────── */

// Payment frequency labels — keys match the API response exactly.
// The backend returns "one_time_payment", not "one_time", so we
// type the record as a plain string map to avoid TS errors.
const PAYMENT_LABELS: Record<string, string> = {
  monthly: "Monthly",
  one_time: "One-time",
  one_time_payment: "One-time",
}

/**
 * Safely parse a price value that may come from the API as:
 *   - a plain number:            52000
 *   - a numeric string:          "52000.00"
 *   - a comma-formatted string:  "25,000.00"
 *   - a currency string:         "₱25,000.00"
 */
const parsePrice = (value: string | number | null | undefined): number => {
  if (value === null || value === undefined) return 0
  if (typeof value === "number") return value
  const cleaned = value.replace(/[₱,\s]/g, "")
  const num = parseFloat(cleaned)
  return isNaN(num) ? 0 : num
}

const formatCurrency = (value: string | number | null | undefined) => {
  const num = parsePrice(value)
  return `₱${num.toLocaleString("en-PH", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`
}

const formatDate = (date: string) => {
  return new Date(date).toLocaleDateString("en-PH", {
    year: "numeric",
    month: "long",
    day: "numeric",
  })
}

const round2 = (value: number) => Math.round(value * 100) / 100

/* ─────────────────────────────────────────────
   Loading skeleton
   ───────────────────────────────────────────── */

const ShowSkeleton = () => (
  <div className="container mx-auto p-4 sm:p-6 lg:p-8">
    <Skeleton className="mb-6 h-9 w-32" />
    <div className="mb-6 flex items-start justify-between gap-4">
      <div className="space-y-3">
        <Skeleton className="h-9 w-64" />
        <Skeleton className="h-5 w-96" />
        <Skeleton className="h-6 w-24 rounded-full" />
      </div>
      <Skeleton className="h-10 w-28" />
    </div>
    <div className="grid gap-4 md:grid-cols-3">
      {Array.from({ length: 3 }).map((_, i) => (
        <Skeleton key={i} className="h-32 w-full rounded-xl" />
      ))}
    </div>
    <Skeleton className="mt-6 h-64 w-full rounded-xl" />
  </div>
)

/* ─────────────────────────────────────────────
   Stat card
   ───────────────────────────────────────────── */

interface StatCardProps {
  icon: React.ElementType
  label: string
  value: string
  subvalue?: string
  accent?: "default" | "emerald" | "blue" | "amber"
  delay?: number
}

const StatCard = ({
  icon: Icon,
  label,
  value,
  subvalue,
  accent = "default",
  delay = 0,
}: StatCardProps) => {
  const accentStyles = {
    default: "bg-muted text-muted-foreground",
    emerald: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
    blue: "bg-blue-500/10 text-blue-600 dark:text-blue-400",
    amber: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.3 }}
    >
      <Card className="overflow-hidden">
        <CardContent className="flex items-start gap-3 p-5">
          <div
            className={cn(
              "flex h-10 w-10 shrink-0 items-center justify-center rounded-lg",
              accentStyles[accent]
            )}
          >
            <Icon className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-medium tracking-wider text-muted-foreground uppercase">
              {label}
            </p>
            <p className="mt-1 truncate text-xl font-bold tracking-tight">
              {value}
            </p>
            {subvalue && (
              <p className="mt-0.5 truncate text-xs text-muted-foreground">
                {subvalue}
              </p>
            )}
          </div>
        </CardContent>
      </Card>
    </motion.div>
  )
}

/* ─────────────────────────────────────────────
   Page
   ───────────────────────────────────────────── */

const ServicePackageShow = () => {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { user } = useAuth()

  // The page is shared by admin and frontdesk — links stay within the
  // active role's area so neither role gets bounced to a 404.
  const prefix = user?.active_role === "admin" ? "/admin" : "/frontdesk"

  const [servicePackage, setServicePackage] = useState<ServicePackage | null>(
    null
  )
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!id) return
    const load = async () => {
      setLoading(true)
      setError(null)
      try {
        const res = await fetchServicePackage(id)
        setServicePackage(res?.data ?? null)
      } catch (err: any) {
        setError(
          err.response?.data?.message ?? "Failed to load service package"
        )
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [id])

  if (loading) return <ShowSkeleton />

  if (error || !servicePackage) {
    return (
      <div className="container mx-auto p-4 sm:p-6 lg:p-8">
        <Button
          variant="ghost"
          onClick={() => navigate(`${prefix}/service-packages`)}
          className="mb-4 gap-2"
        >
          <ArrowLeft className="h-4 w-4" /> Back
        </Button>
        <Card>
          <CardContent className="flex flex-col items-center py-16 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-destructive/10">
              <XCircle className="h-8 w-8 text-destructive" />
            </div>
            <h3 className="mt-4 text-lg font-semibold">
              {error ?? "Service package not found"}
            </h3>
            <p className="mt-1 text-sm text-muted-foreground">
              The package you're looking for may have been deleted or never
              existed.
            </p>
            <Button
              variant="outline"
              className="mt-6"
              onClick={() => navigate(`${prefix}/service-packages`)}
            >
              Back to Service Packages
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  const sp = servicePackage
  const isActive = sp.status === "active"
  const inclusionCount = sp.inclusions_count ?? sp.inclusions?.length ?? 0
  const paymentCount = sp.available_payment_frequencies?.length ?? 0

  // Parse prices safely — handles "25,000.00" strings and numbers
  const price = parsePrice(sp.price)
  const basePrice = parsePrice(sp.base_price)
  const discountPercent =
    basePrice > 0 ? ((basePrice - price) / basePrice) * 100 : 0
  const savings = basePrice - price
  const savingsPercent = discountPercent

  // One-time payment special discount (applies only when paying in full).
  const oneTimeDiscount = parsePrice(sp.one_time_payment_discount ?? 0)
  const hasOneTimeDiscount =
    !isNaN(oneTimeDiscount) &&
    oneTimeDiscount > 0 &&
    sp.available_payment_frequencies?.includes("one_time_payment")
  const oneTimePrice = hasOneTimeDiscount
    ? round2(price * (1 - oneTimeDiscount / 100))
    : null

  return (
    <div className="container mx-auto p-4 sm:p-6 lg:p-8">
      {/* Back button */}
      <motion.div
        initial={{ opacity: 0, x: -8 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.2 }}
      >
        <Button
          variant="ghost"
          size="sm"
          onClick={() => navigate(`${prefix}/service-packages`)}
          className="mb-4 -ml-2 gap-2 text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Service Packages
        </Button>
      </motion.div>

      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between"
      >
        <div className="flex items-start gap-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <Package className="h-7 w-7" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
                {sp.name}
              </h1>
              <Badge
                variant="outline"
                className={cn(
                  "h-6 gap-1.5 rounded-full px-2.5 text-[11px] font-medium",
                  isActive
                    ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                    : "border-muted-foreground/20 bg-muted text-muted-foreground"
                )}
              >
                <span
                  className={cn(
                    "h-1.5 w-1.5 rounded-full",
                    isActive
                      ? "animate-pulse bg-emerald-500"
                      : "bg-muted-foreground/60"
                  )}
                />
                {isActive ? "Active" : "Inactive"}
              </Badge>
            </div>
            <p className="mt-1.5 max-w-2xl text-sm text-muted-foreground">
              {sp.description}
            </p>
            <div className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground">
              <Calendar className="h-3.5 w-3.5" />
              <span>Created {formatDate(sp.created_at)}</span>
            </div>
          </div>
        </div>

        <Button
          variant="outline"
          className="gap-2 self-start"
          onClick={() => navigate(`${prefix}/service-packages/${sp.id}/edit`)}
        >
          <Pencil className="h-4 w-4" />
          Edit Package
        </Button>
      </motion.div>

      {/* Stat cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          icon={Tag}
          label="Package Price"
          value={formatCurrency(sp.price)}
          subvalue={`Base: ${formatCurrency(sp.base_price)}`}
          accent="emerald"
          delay={0.05}
        />
        <StatCard
          icon={TrendingUp}
          label={savings > 0 ? "Customer Savings" : "Price Adjustment"}
          value={
            savings > 0
              ? formatCurrency(savings)
              : savings < 0
                ? `+${formatCurrency(Math.abs(savings))}`
                : "—"
          }
          subvalue={
            savings !== 0 && savingsPercent !== 0
              ? `${savingsPercent > 0 ? "" : "+"}${Math.abs(savingsPercent).toFixed(1)}% ${savings > 0 ? "discount" : "markup"}`
              : "No difference from base"
          }
          accent={savings > 0 ? "emerald" : savings < 0 ? "amber" : "default"}
          delay={0.1}
        />
        <StatCard
          icon={Wallet}
          label="Payment Options"
          value={`${paymentCount}`}
          subvalue={
            paymentCount > 0
              ? "frequency option" + (paymentCount !== 1 ? "s" : "")
              : "none configured"
          }
          accent="blue"
          delay={0.15}
        />
        <StatCard
          icon={Users}
          label="Inclusions"
          value={`${inclusionCount}`}
          subvalue={
            inclusionCount > 0
              ? "service item" + (inclusionCount !== 1 ? "s" : "")
              : "none attached"
          }
          accent="amber"
          delay={0.2}
        />
      </div>

      {/* Main grid: details + casket + inclusions */}
      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        {/* Left: Details */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25, duration: 0.3 }}
          className="space-y-6 lg:col-span-2"
        >
          {/* Payment frequencies */}
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Receipt className="h-4 w-4 text-muted-foreground" />
                <CardTitle className="text-base">Payment Frequencies</CardTitle>
              </div>
              <CardDescription>
                Available payment schedules for this package
              </CardDescription>
            </CardHeader>
            <CardContent>
              {paymentCount > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {sp.available_payment_frequencies.map((freq) => (
                    <Badge
                      key={freq}
                      variant="secondary"
                      className="gap-1.5 px-3 py-1.5 text-xs font-medium"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                      {PAYMENT_LABELS[freq] ?? freq}
                    </Badge>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">
                  No payment frequencies configured.
                </p>
              )}
            </CardContent>
          </Card>

          {/* Inclusions */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-muted-foreground" />
                  <CardTitle className="text-base">
                    Inclusions
                    {inclusionCount > 0 && (
                      <span className="ml-2 text-sm font-normal text-muted-foreground">
                        ({inclusionCount})
                      </span>
                    )}
                  </CardTitle>
                </div>
              </div>
              <CardDescription>
                Services bundled with this package
              </CardDescription>
            </CardHeader>
            <CardContent>
              {sp.inclusions && sp.inclusions.length > 0 ? (
                <ul className="grid gap-3 sm:grid-cols-2">
                  {sp.inclusions.map((inc) => (
                    <li
                      key={inc.id}
                      className="group flex items-start gap-3 rounded-lg border bg-card/50 p-3 transition-colors hover:bg-accent/50"
                    >
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
                        <Layers className="h-4 w-4" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">
                          {inc.name}
                        </p>
                        {inc.description && (
                          <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">
                            {inc.description}
                          </p>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="flex flex-col items-center justify-center rounded-lg border border-dashed py-8 text-center">
                  <Layers className="h-8 w-8 text-muted-foreground/50" />
                  <p className="mt-2 text-sm text-muted-foreground">
                    No inclusions attached to this package.
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>

        {/* Right: Casket + price breakdown */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3, duration: 0.3 }}
          className="space-y-6"
        >
          {/* Casket card */}
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Package className="h-4 w-4 text-muted-foreground" />
                <CardTitle className="text-base">Casket</CardTitle>
              </div>
            </CardHeader>
            <CardContent>
              {sp.casket ? (
                <div className="space-y-3">
                  <div className="rounded-lg bg-muted/40 p-4">
                    <p className="text-[11px] font-medium tracking-wider text-muted-foreground uppercase">
                      Type
                    </p>
                    <p className="mt-0.5 text-lg font-semibold">
                      {sp.casket.type}
                    </p>
                  </div>
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <div>
                      <p className="text-xs text-muted-foreground">Color</p>
                      <p className="font-medium">{sp.casket.color ?? "—"}</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Size</p>
                      <p className="font-medium">{sp.casket.size ?? "—"}</p>
                    </div>
                  </div>
                  <Separator />
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">Casket Price</span>
                    <span className="font-semibold">
                      {formatCurrency(sp.casket.price)}
                    </span>
                  </div>
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">
                  No casket assigned.
                </p>
              )}
            </CardContent>
          </Card>

          {/* Price summary */}
          <Card className="border-primary/20 bg-primary/5">
            <CardHeader>
              <CardTitle className="text-base">Price Summary</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Base Price</span>
                <span className="font-medium">
                  {formatCurrency(sp.base_price)}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Package Price</span>
                <span className="font-medium">{formatCurrency(sp.price)}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Discount</span>
                <span className="font-medium">
                  {discountPercent.toFixed(1)}%
                </span>
              </div>
              {hasOneTimeDiscount && (
                <>
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">
                      One-Time Payment Discount
                    </span>
                    <span className="font-medium text-emerald-600 dark:text-emerald-400">
                      –{oneTimeDiscount.toFixed(1)}%
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground line-through">
                      Regular Price
                    </span>
                    <span className="font-medium line-through text-muted-foreground">
                      {formatCurrency(sp.price)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                      One-Time Payment Price
                    </span>
                    <span className="font-bold text-emerald-600 dark:text-emerald-400">
                      {formatCurrency(oneTimePrice)}
                    </span>
                  </div>
                  <Separator />
                </>
              )}
              <Separator />
              <div className="flex items-center justify-between">
                <span className="font-medium">
                  {savings > 0
                    ? "Customer Savings"
                    : savings < 0
                      ? "Markup"
                      : "Difference"}
                </span>
                <span
                  className={cn(
                    "font-bold",
                    savings > 0
                      ? "text-emerald-600 dark:text-emerald-400"
                      : savings < 0
                        ? "text-amber-600 dark:text-amber-400"
                        : "text-muted-foreground"
                  )}
                >
                  {savings === 0
                    ? "—"
                    : `${savings > 0 ? "" : "+"}${formatCurrency(Math.abs(savings))}`}
                </span>
              </div>
              {savings !== 0 && basePrice > 0 && (
                <p className="text-center text-xs text-muted-foreground">
                  {savings > 0
                    ? `${Math.abs(savingsPercent).toFixed(1)}% below base price`
                    : `${Math.abs(savingsPercent).toFixed(1)}% above base price`}
                </p>
              )}
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </div>
  )
}

export default ServicePackageShow
