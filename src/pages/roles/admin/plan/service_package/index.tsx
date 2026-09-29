// pages/roles/admin/plan/service_package/Index.tsx
import { useEffect, useState, useCallback } from "react"
import { motion } from "framer-motion"
import {
  Plus,
  Search,
  X,
  Filter,
  Package,
  AlertCircle,
  Users,
  Wallet,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { Skeleton } from "@/components/ui/skeleton"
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
  updateServicePackage,
  fetchCaskets,
} from "@/services/service-package.service"
import type {
  ServicePackage,
  ServicePackageFilters,
  Casket,
  Inclusion,
  CreateServicePackageRequest,
  UpdateServicePackageRequest,
} from "@/types/plan.type"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { deleteServicePackage } from "@/services/service-package.service"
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
  const [editingPackage, setEditingPackage] = useState<ServicePackage | null>(
    null
  )
  const [submitting, setSubmitting] = useState(false)
  const [deletingPackage, setDeletingPackage] = useState<ServicePackage | null>(
    null
  )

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

  /* ─────────── Form handlers ─────────── */

  const handleCreateClick = () => {
    setEditingPackage(null)
    setFormOpen(true)
  }
  const handleDeleteClick = (sp: ServicePackage) => {
    setDeletingPackage(sp)
  }

  const handleEditClick = (sp: ServicePackage) => {
    setEditingPackage(sp)
    setFormOpen(true)
  }

  const handleSubmit = async (
    data: CreateServicePackageRequest | UpdateServicePackageRequest
  ) => {
    setSubmitting(true)
    try {
      if (editingPackage) {
        await updateServicePackage(editingPackage.id, data)
      } else {
        await createServicePackage(data as CreateServicePackageRequest)
      }
      setFormOpen(false)
      setEditingPackage(null)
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

      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
      >
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Service Packages
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage bundled service packages and their inclusions.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {!loading && servicePackages.length > 0 && (
            <Badge
              variant="outline"
              className="hidden h-6 gap-1 px-2 text-[11px] sm:flex"
            >
              <Package className="h-3 w-3" />
              {pagination?.total ?? servicePackages.length}
            </Badge>
          )}

          <Button onClick={handleCreateClick} className="gap-2">
            <Plus className="h-4 w-4" />
            New Package
          </Button>
        </div>
      </motion.div>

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
        onEdit={handleEditClick}
        onDelete={handleDeleteClick}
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
      <AlertDialog
        open={!!deletingPackage}
        onOpenChange={(open) => !open && setDeletingPackage(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete service package?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete "{deletingPackage?.name}". This
              action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={async () => {
                if (!deletingPackage) return
                await deleteServicePackage(deletingPackage.id)
                setDeletingPackage(null)
                await load()
              }}
              className="text-destructive-foreground bg-destructive hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Form Dialog */}
      <ServicePackageFormDialog
        open={formOpen}
        onOpenChange={(open) => {
          setFormOpen(open)
          if (!open) setEditingPackage(null)
        }}
        servicePackage={editingPackage}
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
