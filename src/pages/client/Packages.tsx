import { useEffect, useState } from "react"
import { useSearchParams } from "react-router-dom"
import { clientService, type Client } from "@/services/client.service"
import type { ServicePackage } from "@/types/plan.type"
import { Package } from "lucide-react"
import { Skeleton } from "@/components/ui/skeleton"
import EmptyState from "@/components/EmptyState"
import { ClientPageHeader } from "@/components/client/ClientPageHeader"
import { PackageCard } from "@/components/client/PackageCard"
import { PackageDetailDialog } from "@/components/client/PackageDetailDialog"
import { AvailablePackagesList } from "@/components/client/AvailablePackagesList"
import { ClientPreOrderDialog } from "@/components/client/ClientPreOrderDialog"
import { toast } from "sonner"

/**
 * Client packages page. Mirrors the mobile client package screen concept:
 * active packages listed with PackageCard, plus available packages to browse.
 */
export default function ClientPackages() {
  const [clientData, setClientData] = useState<Client | null>(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [selectedPackage, setSelectedPackage] = useState<ServicePackage | null>(
    null
  )
  const [preOrderOpen, setPreOrderOpen] = useState(false)
  const [preOrderPackageId, setPreOrderPackageId] = useState<number | null>(null)
  const [searchParams, setSearchParams] = useSearchParams()

  // /services/:id/pre-register redirects clients here with the package id.
  const preorderParam = searchParams.get("preorder")
  const parsedQueryId = preorderParam === null ? null : Number(preorderParam)
  const queryPackageId =
    parsedQueryId !== null && Number.isFinite(parsedQueryId) ? parsedQueryId : null
  const effectivePackageId =
    preorderParam !== null ? queryPackageId : preOrderPackageId
  const isPreOrderOpen = preOrderOpen || preorderParam !== null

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
      toast.error(
        error?.message || "Failed to load package data. Please try again."
      )
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }

  useEffect(() => {
    loadClientData()
  }, [])

  const packages = clientData?.packages ?? []

  return (
    <div className="space-y-6">
      <ClientPageHeader
        title="My packages"
        subtitle="Details of your active plans"
        onRefresh={() => loadClientData(false)}
        refreshing={refreshing}
      />

      {/* Active packages */}
      {loading ? (
        <div className="grid gap-4 lg:grid-cols-2">
          {[0, 1].map((i) => (
            <Skeleton key={i} className="h-72 rounded-2xl" />
          ))}
        </div>
      ) : packages.length > 0 ? (
        <div className="grid gap-4 lg:grid-cols-2">
          {packages.map((pkg) => (
            <PackageCard
              key={pkg.id}
              pkg={pkg}
              onViewInclusions={(servicePackage) =>
                setSelectedPackage(servicePackage)
              }
            />
          ))}
        </div>
      ) : (
        <EmptyState
          icon={Package}
          title="No active packages"
          description="You don't have any active packages yet. Browse the available plans below to get started."
        />
      )}

      {/* Available packages */}
      <section>
        <div className="mb-3 flex items-center justify-between gap-3 px-0.5">
          <h2 className="text-base font-semibold tracking-tight text-foreground">
            Available packages
          </h2>
          <p className="text-xs text-muted-foreground">
            Tap a plan for details or pre-order directly
          </p>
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

      {effectivePackageId !== null && (
        <ClientPreOrderDialog
          open={isPreOrderOpen}
          onOpenChange={handlePreOrderOpenChange}
          initialPackageId={effectivePackageId}
        />
      )}
    </div>
  )
}
