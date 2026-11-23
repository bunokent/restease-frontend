import { useEffect, useState } from "react"
import { clientService, type ServicePackage } from "@/services/client.service"
import { AvailablePackageCard } from "./AvailablePackageCard"
import { Skeleton } from "@/components/ui/skeleton"
import { toast } from "sonner"
import { PackageSearch } from "lucide-react"

interface AvailablePackagesListProps {
  onPackagePress: (pkg: ServicePackage) => void
  onPreOrder: (pkg: ServicePackage) => void
}

/**
 * Available service packages: a snap carousel on phones and a responsive grid
 * from md upwards. Mirrors the mobile AvailablePackagesList concept.
 */
export function AvailablePackagesList({
  onPackagePress,
  onPreOrder,
}: AvailablePackagesListProps) {
  const [packages, setPackages] = useState<ServicePackage[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false

    const fetchPackages = async () => {
      try {
        setLoading(true)
        const list = await clientService.getAvailablePackages()
        if (!cancelled) setPackages(list)
      } catch (err) {
        console.error("Failed to fetch packages:", err)
        if (!cancelled) {
          toast.error("Failed to load available packages. Please try again.")
          setPackages([])
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    fetchPackages()
    return () => {
      cancelled = true
    }
  }, [])

  if (loading) {
    return (
      <div className="flex gap-3 overflow-hidden md:grid md:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <Skeleton
            key={i}
            className="h-40 w-[16.5rem] shrink-0 rounded-2xl md:w-auto"
          />
        ))}
      </div>
    )
  }

  if (packages.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-border bg-card px-4 py-8 text-center">
        <PackageSearch className="h-6 w-6 text-muted-foreground/70" />
        <p className="text-sm text-muted-foreground">
          No packages available at the moment.
        </p>
      </div>
    )
  }

  return (
    <div className="scrollbar-hide -mx-1 flex snap-x snap-mandatory gap-3 overflow-x-auto px-1 pb-2 md:mx-0 md:grid md:grid-cols-2 md:overflow-visible md:px-0 md:pb-0 lg:grid-cols-3">
      {packages.map((item) => (
        <AvailablePackageCard
          key={item.id}
          pkg={item}
          onPress={() => onPackagePress(item)}
          onPreOrder={() => onPreOrder(item)}
        />
      ))}
    </div>
  )
}
