// pages/roles/admin/plan/service_package/Index.tsx
import { useEffect, useState, useCallback } from "react"
import { useNavigate } from "react-router-dom"
import { Plus, RefreshCw, Search, X, Filter, Package, AlertCircle } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import ServicePackageGrid from "@/components/plan/service_packages/ServicePackageGrid"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import ServicePackageFormDialog from "@/components/plan/service_packages/ServicePackageFormDialog"
import {
  fetchServicePackages,
  fetchInclusions,
  createServicePackage,
  fetchCaskets,
} from "@/services/service-package.service"
import type {
  ServicePackage,
  Casket,
  Inclusion,
} from "@/types/plan.type"
import type {
  ServicePackageFilters,
  CreateServicePackageRequest,
} from "@/types/service-package.type.ts"
import { cn } from "@/lib/utils"

/* ─────────────────────────────────────────────
   Defaults
   ───────────────────────────────────────────── */

const DEFAULT_FILTERS: ServicePackageFilters = {
  page: 1,
  limit: 9,
  sort_by: "created_at",
  sort_order: "desc",
}

/* ─────────────────────────────────────────────
   Debounce hook
   ───────────────────────────────────────────── */

function useDebouncedValue<T>(value: T, delay = 400): T {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay)
    return () => clearTimeout(t)
  }, [value, delay])
  return debounced
}

/* ─────────────────────────────────────────────
   Page
   ───────────────────────────────────────────── */

const ServicePackageIndex = () => {
  const navigate = useNavigate()

  /* ─── List state ─── */
  const [servicePackages, setServicePackages] = useState<ServicePackage[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [pagination, setPagination] = useState<any>(null)

  /* ─── Search + filters ─── */
  const [searchInput, setSearchInput] = useState("")
  const search = useDebouncedValue(searchInput, 400)
  const [filters, setFilters] = useState<ServicePackageFilters>(DEFAULT_FILTERS)

  /* ─── Form dialog state ─── */
  const [formOpen, setFormOpen] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  /* ─── Form options (caskets + inclusions) ─── */
  const [caskets, setCaskets] = useState<Casket[]>([])
  const [inclusions, setInclusions] = useState<Inclusion[]>([])
  const [optionsLoading, setOptionsLoading] = useState(false)

  /* ─────────── Merge debounced search into filters ─────────── */

  useEffect(() => {
    setFilters((f) => ({
      ...f,
      search: search.trim() || undefined,
      page: 1,
    }))
  }, [search])

  /* ─────────── Load list ─────────── */

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetchServicePackages(filters)
      setServicePackages(res?.data?.service_packages ?? [])
      setPagination(res?.meta ?? null)
    } catch (err: any) {
      setError(err.response?.data?.message ?? "Failed to load service packages")
      setServicePackages([])
      setPagination(null)
    } finally {
      setLoading(false)
    }
  }, [filters])

  useEffect(() => {
    load()
  }, [load])

  /* ─────────── Load form options lazily when dialog opens ─────────── */

  useEffect(() => {
    if (!formOpen) return
    if (caskets.length > 0 && inclusions.length > 0) return

    const loadOptions = async () => {
      setOptionsLoading(true)
      try {
        const [casketsRes, inclusionsRes] = await Promise.all([
          fetchCaskets(),
          fetchInclusions(),
        ])

        setCaskets(casketsRes?.data ?? [])
        setInclusions(inclusionsRes?.data?.inclusions ?? [])
      } catch (err) {
        console.error("Failed to load form options:", err)
      } finally {
        setOptionsLoading(false)
      }
    }

    loadOptions()
  }, [formOpen, caskets.length, inclusions.length])

  /* ─────────── Filters ─────────── */

  const updateFilter = <K extends keyof ServicePackageFilters>(
    key: K,
    value: ServicePackageFilters[K]
  ) => {
    setFilters((f) => ({ ...f, [key]: value, page: 1 }))
  }

  const handleResetFilters = () => {
    setSearchInput("")
    setFilters(DEFAULT_FILTERS)
  }

  const hasActiveFilters =
    !!searchInput || filters.status !== undefined || !!filters.casket_id

  /* ─────────── Handlers ─────────── */

  const handleCreateClick = () => {
    setFormOpen(true)
  }

  const handleCardClick = (sp: ServicePackage) => {
    navigate(`${sp.id}`)
  }

  const handleSubmit = async (data: CreateServicePackageRequest) => {
    setSubmitting(true)
    try {
      await createServicePackage(data)
      setFormOpen(false)
      await load()
    } catch (err: any) {
      console.error("Failed to save service package:", {
        status: err?.response?.status,
        statusText: err?.response?.statusText,
        data: err?.response?.data,
        message: err?.message,
        errors: err?.response?.data?.errors,
      })
      throw err
    } finally {
      setSubmitting(false)
    }
  }

  /* ─────────── Render ─────────── */

  return (
    <div className="container mx-auto p-4 sm:p-6 lg:p-8">
      {/* Flash error */}
      {error && (
        <div className="mb-4 flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Page header */}
      <div className="relative overflow-hidden rounded-2xl border bg-gradient-to-br from-muted/60 via-background to-background p-6 sm:p-8">
        <div
          aria-hidden
          className="pointer-events-none absolute -top-16 -right-16 h-48 w-48 rounded-full bg-primary opacity-20 blur-3xl"
        />

        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-3">
            <div>
              <p className="text-xs font-medium tracking-[0.2em] text-muted-foreground uppercase">
                Service Packages
              </p>
              <h1 className="mt-1 flex items-center gap-3 text-3xl font-semibold tracking-tight sm:text-4xl">
                <Package className="h-7 w-7 text-primary sm:h-8 sm:w-8" />
                Service Packages
              </h1>
            </div>
            <p className="max-w-xl text-sm text-muted-foreground">
              Manage bundled service packages and their inclusions.
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <Button
              variant="outline"
              size="icon"
              onClick={() => void load()}
              disabled={loading}
              aria-label="Refresh service packages"
            >
              <RefreshCw
                className={cn("h-4 w-4", loading && "animate-spin")}
              />
            </Button>
            <Button onClick={handleCreateClick}>
              <Plus className="h-4 w-4" />
              New Package
            </Button>
          </div>
        </div>
      </div>

      {/* Toolbar */}
      <div className="mb-4 flex flex-col gap-3 rounded-xl border bg-card p-3 lg:flex-row lg:items-center lg:justify-between">
        {/* Search */}
        <div className="relative w-full lg:max-w-xs">
          <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search service packages..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            className="h-9 pr-9 pl-9"
          />
          {searchInput && (
            <button
              onClick={() => setSearchInput("")}
              className="absolute top-1/2 right-2 -translate-y-1/2 rounded-full p-1 text-muted-foreground hover:bg-muted"
              aria-label="Clear search"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="hidden items-center gap-1.5 text-xs text-muted-foreground sm:flex">
            <Filter className="h-3.5 w-3.5" />
          </div>

          {/* Status */}
          <Select
            value={filters.status ?? "all"}
            onValueChange={(v) =>
              updateFilter("status", v === "all" ? undefined : (v as any))
            }
          >
            <SelectTrigger className="h-9 w-[130px] text-xs">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="active">Active</SelectItem>
              <SelectItem value="inactive">Inactive</SelectItem>
            </SelectContent>
          </Select>

          {/* Sort */}
          <Select
            value={`${filters.sort_by || "created_at"}:${filters.sort_order || "desc"}`}
            onValueChange={(v) => {
              if (!v) return
              const [sort_by, sort_order] = v.split(":")
              setFilters((f) => ({
                ...f,
                sort_by: sort_by as any,
                sort_order: sort_order as any,
                page: 1,
              }))
            }}
          >
            <SelectTrigger className="h-9 w-[170px] text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="created_at:desc">Newest first</SelectItem>
              <SelectItem value="created_at:asc">Oldest first</SelectItem>
              <SelectItem value="name:asc">Name A–Z</SelectItem>
              <SelectItem value="name:desc">Name Z–A</SelectItem>
              <SelectItem value="price:desc">Price: High → Low</SelectItem>
              <SelectItem value="price:asc">Price: Low → High</SelectItem>
            </SelectContent>
          </Select>

          {/* Reset */}
          {hasActiveFilters && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-9 gap-1 text-xs text-muted-foreground"
              onClick={handleResetFilters}
            >
              <X className="h-3.5 w-3.5" />
              Reset
            </Button>
          )}
        </div>
      </div>

      {/* Content */}
      <ServicePackageGrid
        servicePackages={servicePackages}
        loading={loading}
        onCardClick={handleCardClick}
        emptyMessage={
          hasActiveFilters
            ? "No matching service packages"
            : "No service packages yet"
        }
        emptySubmessage={
          hasActiveFilters
            ? "Try adjusting your search or filters."
            : "Create your first service package to get started."
        }
      />

      {/* Form Dialog — create only */}
      <ServicePackageFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        servicePackage={null}
        caskets={caskets}
        inclusions={inclusions}
        loadingOptions={optionsLoading}
        submitting={submitting}
        onSubmit={handleSubmit}
      />
    </div>
  )
}

export default ServicePackageIndex
