// pages/services/Index.tsx
import { useEffect, useMemo, useState } from "react"
import { motion, AnimatePresence } from "framer-motion"
import {
  Search,
  X,
  ArrowLeft,
  Package,
  AlertCircle,
  SlidersHorizontal,
  Check,
  Wallet,
  Layers,
} from "lucide-react"
import { Link } from "react-router-dom"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Separator } from "@/components/ui/separator"
import { fetchServicePackages } from "@/services/service-package.service"
import type { ServicePackage } from "@/types/plan.type"
import { cn } from "@/lib/utils"

/* ─────────────────────────────────────────────
   Payment frequency labels
   ───────────────────────────────────────────── */

const PAYMENT_LABELS: Record<string, string> = {
  monthly: "Monthly",
  quarterly: "Quarterly",
  annually: "Annually",
  one_time_payment: "One-Time Payment",
}

/* ─────────────────────────────────────────────
   Sort options
   ───────────────────────────────────────────── */

const SORT_OPTIONS = [
  { value: "name:asc", label: "Name (A–Z)" },
  { value: "name:desc", label: "Name (Z–A)" },
  { value: "price:asc", label: "Price (Low → High)" },
  { value: "price:desc", label: "Price (High → Low)" },
  { value: "created_at:desc", label: "Newest" },
] as const

type SortValue = (typeof SORT_OPTIONS)[number]["value"]

/* ─────────────────────────────────────────────
   Page
   ───────────────────────────────────────────── */

const ServicesPage = () => {
  const [packages, setPackages] = useState<ServicePackage[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [search, setSearch] = useState("")
  const [sort, setSort] = useState<SortValue>("name:asc")

  const [selected, setSelected] = useState<ServicePackage | null>(null)
  const [modalOpen, setModalOpen] = useState(false)

  /* ─────────── Load ─────────── */

  useEffect(() => {
    const load = async () => {
      setLoading(true)
      setError(null)
      try {
        const res = await fetchServicePackages({ status: "active" })
        setPackages(res?.data?.service_packages ?? [])
      } catch (err: any) {
        setError(err.response?.data?.message ?? "Failed to load services")
        setPackages([])
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [])

  /* ─────────── Filter + sort ─────────── */

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()

    const result = packages.filter((sp) => {
      if (!q) return true
      return (
        sp.name.toLowerCase().includes(q) ||
        sp.description.toLowerCase().includes(q) ||
        sp.inclusions?.some((i) => i.name.toLowerCase().includes(q))
      )
    })

    const [by, order] = sort.split(":")

    return [...result].sort((a, b) => {
      let cmp = 0
      if (by === "name") {
        cmp = a.name.localeCompare(b.name)
      } else if (by === "price") {
        const aPrice = parseFloat(a.price.replace(/,/g, ""))
        const bPrice = parseFloat(b.price.replace(/,/g, ""))
        cmp = aPrice - bPrice
      } else if (by === "created_at") {
        cmp =
          new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
      }
      return order === "desc" ? -cmp : cmp
    })
  }, [packages, search, sort])

  const hasFilters = !!search
  const clearFilters = () => setSearch("")

  /* ─────────── Render ─────────── */

  return (
    <div className="min-h-screen bg-background">
      {/* ─────────────────────────────────────
          Compact Header (matches announcements)
         ───────────────────────────────────── */}
      <div className="border-b bg-muted/20">
        <div className="container mx-auto px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
          <Button
            variant="ghost"
            size="sm"
            asChild
            className="mb-3 -ml-2 h-7 text-muted-foreground hover:text-foreground"
          >
            <Link to="/">
              <ArrowLeft className="mr-1.5 h-3.5 w-3.5" />
              Back
            </Link>
          </Button>

          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between"
          >
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                Service Packages
              </h1>
              <p className="mt-1 text-sm text-muted-foreground">
                Explore our comprehensive funeral service packages designed to
                honor your loved ones with dignity and care.
              </p>
            </div>

            {/* Compact meta chips */}
            {!loading && !error && packages.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                <Badge variant="outline" className="h-6 gap-1 px-2 text-[11px]">
                  <Package className="h-3 w-3" />
                  {packages.length} available
                </Badge>
              </div>
            )}
          </motion.div>
        </div>
      </div>

      {/* ─────────────────────────────────────
          Sticky Toolbar
         ───────────────────────────────────── */}
      <div className="sticky top-0 z-30 border-b bg-background/80 backdrop-blur-lg supports-[backdrop-filter]:bg-background/60">
        <div className="container mx-auto px-4 py-3 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            {/* Search */}
            <div className="relative w-full lg:max-w-xs">
              <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search packages, inclusions..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="h-9 pr-9 pl-9"
              />
              {search && (
                <button
                  onClick={() => setSearch("")}
                  className="absolute top-1/2 right-2 -translate-y-1/2 rounded-full p-1 text-muted-foreground transition-colors hover:bg-muted"
                  aria-label="Clear search"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            {/* Sort */}
            <div className="flex items-center gap-2">
              <SlidersHorizontal className="hidden h-3.5 w-3.5 text-muted-foreground sm:block" />
              <Select
                value={sort}
                onValueChange={(v) => setSort(v as SortValue)}
              >
                <SelectTrigger className="h-9 w-[190px] text-xs sm:text-sm">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {SORT_OPTIONS.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>
      </div>

      {/* ─────────────────────────────────────
          Content
         ───────────────────────────────────── */}
      <div className="container mx-auto px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
        {/* Loading */}
        {loading && (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[...Array(6)].map((_, i) => (
              <Card key={i}>
                <CardHeader>
                  <Skeleton className="mb-3 h-14 w-14 rounded-full" />
                  <Skeleton className="mb-2 h-6 w-3/4" />
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="mt-1 h-4 w-2/3" />
                </CardHeader>
                <CardContent>
                  <Skeleton className="h-8 w-1/2" />
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {/* Error */}
        {!loading && error && (
          <Card className="border-destructive/30 bg-destructive/5">
            <CardContent className="flex flex-col items-center gap-3 py-14 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-destructive/10">
                <AlertCircle className="h-6 w-6 text-destructive" />
              </div>
              <h3 className="text-base font-semibold">Something went wrong</h3>
              <p className="max-w-sm text-sm text-muted-foreground">{error}</p>
            </CardContent>
          </Card>
        )}

        {/* Empty */}
        {!loading && !error && filtered.length === 0 && (
          <Card className="border-dashed">
            <CardContent className="flex flex-col items-center gap-3 py-16 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-muted">
                <Package className="h-7 w-7 text-muted-foreground/60" />
              </div>
              <div className="space-y-1">
                <h3 className="text-base font-semibold">
                  {hasFilters
                    ? "No matching packages"
                    : "No service packages available"}
                </h3>
                <p className="max-w-sm text-sm text-muted-foreground">
                  {hasFilters
                    ? "Try adjusting your search."
                    : "Check back later for updates."}
                </p>
              </div>
              {hasFilters && (
                <Button variant="outline" size="sm" onClick={clearFilters}>
                  Clear search
                </Button>
              )}
            </CardContent>
          </Card>
        )}

        {/* Results */}
        {!loading && !error && filtered.length > 0 && (
          <>
            <div className="mb-5 text-sm text-muted-foreground">
              Showing{" "}
              <span className="font-medium text-foreground">
                {filtered.length}
              </span>{" "}
              {filtered.length === 1 ? "package" : "packages"}
              {search && (
                <>
                  {" "}
                  for{" "}
                  <span className="font-medium text-foreground">
                    "{search}"
                  </span>
                </>
              )}
            </div>

            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              <AnimatePresence mode="popLayout">
                {filtered.map((sp, index) => (
                  <motion.div
                    key={sp.id}
                    layout
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.97 }}
                    transition={{
                      delay: Math.min(index * 0.04, 0.3),
                      duration: 0.35,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                  >
                    <Card
                      onClick={() => {
                        setSelected(sp)
                        setModalOpen(true)
                      }}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault()
                          setSelected(sp)
                          setModalOpen(true)
                        }
                      }}
                      className="group flex h-full cursor-pointer flex-col transition-all duration-300 hover:-translate-y-1 hover:border-primary/20 hover:shadow-xl focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
                    >
                      <CardHeader>
                        <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-primary/10 transition-colors group-hover:bg-primary/20">
                          <Package className="h-7 w-7 text-primary" />
                        </div>
                        <CardTitle className="text-xl">{sp.name}</CardTitle>
                        <CardDescription className="line-clamp-3">
                          {sp.description}
                        </CardDescription>
                      </CardHeader>

                      <CardContent className="mt-auto">
                        <div className="mb-4">
                          <p className="text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
                            Starting at
                          </p>
                          <p className="text-2xl font-bold tracking-tight text-foreground">
                            ₱{sp.price}
                          </p>
                        </div>

                        {sp.inclusions && sp.inclusions.length > 0 && (
                          <div className="text-xs text-muted-foreground">
                            {sp.inclusions.length} inclusion
                            {sp.inclusions.length !== 1 ? "s" : ""}
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          </>
        )}
      </div>

      {/* ─────────────────────────────────────
          Detail Modal
         ───────────────────────────────────── */}
      <ServiceDetailModal
        servicePackage={selected}
        open={modalOpen}
        onOpenChange={setModalOpen}
      />
    </div>
  )
}

/* ─────────────────────────────────────────────
   Inline detail modal
   ───────────────────────────────────────────── */

interface ServiceDetailModalProps {
  servicePackage: ServicePackage | null
  open: boolean
  onOpenChange: (open: boolean) => void
}

const ServiceDetailModal = ({
  servicePackage,
  open,
  onOpenChange,
}: ServiceDetailModalProps) => {
  if (!servicePackage) return null

  const frequencies = servicePackage.available_payment_frequencies ?? []
  const inclusions = servicePackage.inclusions ?? []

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
        {/* Header */}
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

        {/* Body */}
        <ScrollArea className="min-h-0">
          <div className="space-y-6 px-6 py-6">
            {/* Price */}
            <div className="rounded-lg border bg-muted/30 px-4 py-3">
              <div className="flex items-baseline justify-between">
                <div>
                  <p className="text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
                    Package Price
                  </p>
                  <p className="text-2xl font-bold tracking-tight text-foreground">
                    ₱{servicePackage.price}
                  </p>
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
            </div>

            {/* Payment options */}
            {frequencies.length > 0 && (
              <div>
                <h4 className="mb-3 flex items-center gap-2 text-sm font-semibold">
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

            {/* Casket */}
            {servicePackage.casket && (
              <>
                <Separator />
                <div>
                  <h4 className="mb-3 flex items-center gap-2 text-sm font-semibold">
                    <Layers className="h-4 w-4 text-primary" />
                    Casket
                  </h4>
                  <div className="rounded-lg border bg-card px-4 py-3">
                    <p className="text-sm font-medium text-foreground">
                      {servicePackage.casket.type}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {servicePackage.casket.color} ·{" "}
                      {servicePackage.casket.size}
                    </p>
                  </div>
                </div>
              </>
            )}

            {/* Inclusions */}
            <Separator />
            <div>
              <h4 className="mb-3 flex items-center gap-2 text-sm font-semibold">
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

        {/* Footer */}
        <DialogFooter className="border-t bg-muted/30 px-6 py-4">
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            Close
          </Button>
          <Button asChild>
            <Link
              to="/#contact"
              className="inline-flex items-center gap-2 whitespace-nowrap"
            >
              Inquire Now
            </Link>
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export default ServicesPage
