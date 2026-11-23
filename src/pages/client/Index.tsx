import { useEffect, useState } from "react"
import { Link, useSearchParams } from "react-router-dom"
import { clientService, type Client } from "@/services/client.service"
import type { ServicePackage } from "@/types/plan.type"
import {
  ArrowRight,
  CheckCircle2,
  FileText,
  Package,
  PackagePlus,
  RefreshCw,
  Wallet,
  WifiOff,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { StatCard } from "@/components/client/StatCard"
import { AvailablePackagesList } from "@/components/client/AvailablePackagesList"
import { PackageDetailDialog } from "@/components/client/PackageDetailDialog"
import { ClientPreOrderDialog } from "@/components/client/ClientPreOrderDialog"
import EmptyState from "@/components/EmptyState"
import { toast } from "sonner"
import { cn } from "@/lib/utils"
import { formatPeso, toNumber } from "@/lib/money"

/**
 * Client dashboard. Mirrors the mobile client index screen concept:
 * profile header, stat tiles, payment progress, quick actions, and
 * available packages — laid out mobile-first.
 */
export default function ClientDashboard() {
  const [clientData, setClientData] = useState<Client | null>(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [selectedPackage, setSelectedPackage] = useState<ServicePackage | null>(
    null
  )
  const [preOrderOpen, setPreOrderOpen] = useState(false)
  const [preOrderPackageId, setPreOrderPackageId] = useState<number | null>(null)
  const [searchParams, setSearchParams] = useSearchParams()

  // A visitor pre-register deep link arrives as /client?preorder=<package id>.
  const preorderParam = searchParams.get("preorder")
  const parsedQueryId = preorderParam === null ? undefined : Number(preorderParam)
  const queryPackageId =
    parsedQueryId !== undefined && Number.isFinite(parsedQueryId)
      ? parsedQueryId
      : null
  const isPreOrderOpen = preOrderOpen || preorderParam !== null
  const effectivePackageId =
    preorderParam !== null ? queryPackageId : preOrderPackageId

  const handlePreOrderOpenChange = (open: boolean) => {
    setPreOrderOpen(open)
    if (!open) {
      setPreOrderPackageId(null)
      if (preorderParam !== null) {
        const next = new URLSearchParams(searchParams)
        next.delete("preorder")
        setSearchParams(next, { replace: true })
      }
    }
  }

  const loadClientData = async (showLoading = true) => {
    try {
      if (showLoading) setLoading(true)
      else setRefreshing(true)
      const data = await clientService.getClientData()
      setClientData(data)
    } catch (error: any) {
      const message =
        error?.message || "Failed to load client data. Please try again."
      // Keep any existing data on screen when a refresh fails.
      if (!clientData) toast.error(message)
      else toast.error("Couldn't refresh", { description: message })
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }

  useEffect(() => {
    loadClientData()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  if (loading) {
    return (
      <div className="space-y-5">
        <Skeleton className="h-28 w-full rounded-2xl" />
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-24 rounded-2xl" />
          ))}
        </div>
        <Skeleton className="h-24 w-full rounded-2xl" />
        <Skeleton className="h-40 w-full rounded-2xl" />
      </div>
    )
  }

  if (!clientData) {
    return (
      <EmptyState
        icon={WifiOff}
        title="Unable to load your data"
        description="Please check your internet connection and try again."
        action={
          <Button onClick={() => loadClientData()} className="h-10 px-5">
            Try again
          </Button>
        }
      />
    )
  }

  const totalPackages = clientData.packages?.length || 0

  const totalAmount = (clientData.packages ?? []).reduce((sum, pkg) => {
    const price = toNumber(pkg.service_package?.price)
    return sum + price * (pkg.quantity || 1)
  }, 0)

  const remainingBalance = (clientData.packages ?? []).reduce(
    (sum, pkg) => sum + toNumber(pkg.details?.[0]?.remaining_balance),
    0
  )

  const totalPaid = (clientData.packages ?? []).reduce(
    (sum, pkg) => sum + toNumber(pkg.details?.[0]?.total_paid),
    0
  )

  const progress =
    totalAmount > 0 ? Math.round((totalPaid / totalAmount) * 100) : 0

  const initial = (clientData.f_name?.charAt(0) || "C").toUpperCase()

  return (
    <div className="space-y-5">
      {/* Greeting hero */}
      <section className="relative overflow-hidden rounded-2xl bg-primary p-5 text-primary-foreground shadow-sm sm:p-6">
        <div className="pointer-events-none absolute -top-10 -right-10 h-36 w-36 rounded-full bg-primary-foreground/10" />
        <div className="relative flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-medium tracking-wide text-primary-foreground/70 uppercase">
              Welcome back
            </p>
            <h1 className="mt-0.5 truncate text-xl font-bold tracking-tight sm:text-2xl">
              Hi, {clientData.f_name || "Client"}
            </h1>
            <p className="mt-1 truncate text-sm text-primary-foreground/85">
              {clientData.email}
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => loadClientData(false)}
              disabled={refreshing}
              aria-label="Refresh dashboard"
              className="h-9 w-9 rounded-full text-primary-foreground hover:bg-primary-foreground/15 hover:text-primary-foreground"
            >
              <RefreshCw
                className={cn("h-4 w-4", refreshing && "animate-spin")}
              />
            </Button>
            <div className="flex h-11 w-11 items-center justify-center rounded-full border border-primary-foreground/25 bg-primary-foreground/15">
              <span className="text-lg font-bold">{initial}</span>
            </div>
          </div>
        </div>
      </section>

      {/* Stats */}
      <section
        aria-label="Account summary"
        className="grid grid-cols-2 gap-3 lg:grid-cols-4"
      >
        <StatCard
          label="Packages"
          value={String(totalPackages)}
          icon={<Package />}
          tone="primary"
          caption="availed"
        />
        <StatCard
          label="Total cost"
          value={formatPeso(totalAmount)}
          icon={<Wallet />}
          tone="muted"
        />
        <StatCard
          label="Balance"
          value={formatPeso(remainingBalance)}
          icon={<Wallet />}
          tone="warning"
        />
        <StatCard
          label="Paid"
          value={formatPeso(totalPaid)}
          icon={<CheckCircle2 />}
          tone="success"
        />
      </section>

      {/* Payment progress */}
      <section className="rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-5">
        <div className="mb-3 flex items-start justify-between gap-3">
          <div>
            <p className="font-semibold text-card-foreground">
              Payment progress
            </p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {formatPeso(totalPaid)} paid of {formatPeso(totalAmount)}
            </p>
          </div>
          <div className="rounded-full bg-primary/10 px-3 py-1 text-sm font-bold text-primary">
            {progress}%
          </div>
        </div>
        <div
          className="h-2 w-full overflow-hidden rounded-full bg-muted"
          role="progressbar"
          aria-valuenow={progress}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div
            className="h-full rounded-full bg-primary transition-all duration-500"
            style={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
          />
        </div>
      </section>

      {/* Quick actions */}
      <section className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <Link
          to="/client/packages"
          className="flex items-center gap-3 rounded-2xl border border-primary/20 bg-primary/10 p-4 text-primary transition-colors hover:bg-primary/15"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/15">
            <Package className="h-4 w-4" />
          </span>
          <span className="min-w-0 flex-1 truncate text-sm font-semibold">
            My packages
          </span>
          <ArrowRight className="h-4 w-4 shrink-0" />
        </Link>
        <Link
          to="/client/invoices"
          className="flex items-center gap-3 rounded-2xl border border-primary/20 bg-primary/10 p-4 text-primary transition-colors hover:bg-primary/15"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/15">
            <FileText className="h-4 w-4" />
          </span>
          <span className="min-w-0 flex-1 truncate text-sm font-semibold">
            Invoices
          </span>
          <ArrowRight className="h-4 w-4 shrink-0" />
        </Link>
        <button
          type="button"
          onClick={() => {
            setPreOrderPackageId(null)
            setPreOrderOpen(true)
          }}
          className="flex items-center gap-3 rounded-2xl border border-primary/20 bg-primary/10 p-4 text-left text-primary transition-colors hover:bg-primary/15"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/15">
            <PackagePlus className="h-4 w-4" />
          </span>
          <span className="min-w-0 flex-1 truncate text-sm font-semibold">
            Pre-order a package
          </span>
          <ArrowRight className="h-4 w-4 shrink-0" />
        </button>
      </section>

      {/* Available packages */}
      <section>
        <div className="mb-3 flex items-center justify-between gap-3 px-0.5">
          <h2 className="text-base font-semibold tracking-tight text-foreground">
            Available packages
          </h2>
          <Link
            to="/client/packages"
            className="flex items-center gap-1 text-sm font-medium text-primary hover:underline"
          >
            <span>View all</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        <AvailablePackagesList
          onPackagePress={(pkg) => setSelectedPackage(pkg)}
          onPreOrder={(pkg) => {
            setPreOrderPackageId(pkg.id)
            setPreOrderOpen(true)
          }}
        />
      </section>

      <PackageDetailDialog
        open={selectedPackage !== null}
        onOpenChange={(open) => {
          if (!open) setSelectedPackage(null)
        }}
        pkg={selectedPackage}
      />

      <ClientPreOrderDialog
        open={isPreOrderOpen}
        onOpenChange={handlePreOrderOpenChange}
        initialPackageId={effectivePackageId}
      />
    </div>
  )
}
