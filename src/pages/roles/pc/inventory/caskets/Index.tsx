import { fetchCaskets } from "@/services/inventory.service"
import { CasketInventoryTable } from "@/components/inventory/caskets/CasketInventoryTable.tsx"
import { Badge } from "@/components/ui/badge.tsx"
import { Button } from "@/components/ui/button.tsx"
import type { CasketPagination } from "@/types/inventory.type.ts"
import {
  Link,
  type LoaderFunctionArgs,
  useLoaderData,
  useNavigate,
  useSearchParams,
} from "react-router-dom"
import { useEffect, useState } from "react"
import {
  Boxes,
  AlertTriangle,
  XCircle,
  CheckCircle2,
  PackageSearch,
  ShoppingCart,
} from "lucide-react"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { cn } from "@/lib/utils"
import { useAuth } from "@/contexts/AuthContext"

// eslint-disable-next-line react-refresh/only-export-components
export const casketsInventoryLoader = async ({
  request,
}: LoaderFunctionArgs) => {
  try {
    const url = new URL(request.url)
    const search = url.searchParams.get("search") ?? ""
    const page = url.searchParams.get("page") ?? "1"
    const sort = url.searchParams.get("sort") ?? ""
    const dir = url.searchParams.get("dir") ?? ""
    const kind = url.searchParams.get("kind") ?? ""

    const response = await fetchCaskets({ search, page, sort, dir, kind })

    return response.data as CasketPagination
  } catch (error) {
    console.error(error)
  }
}

const Index = () => {
  const data = useLoaderData<CasketPagination>()
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const { user } = useAuth()

  const [caskets, setCaskets] = useState<CasketPagination>(data)

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (data) setCaskets(data)
  }, [data])

  const searchParam = searchParams.get("search") ?? ""

  const handleSearch = (term: string) => {
    const params = new URLSearchParams(searchParams)

    if (term) {
      params.set("search", term)
    } else {
      params.delete("search")
    }

    params.delete("page")
    navigate(`?${params.toString()}`, { replace: true })
  }

  const kind = searchParams.get("kind") ?? "all"

  const handleKindChange = (value: string | null) => {
    const params = new URLSearchParams(searchParams)

    if (!value || value === "all") {
      params.delete("kind")
    } else {
      params.set("kind", value)
    }

    params.delete("page")
    navigate(`?${params.toString()}`, { replace: true })
  }

  // Cycle a column: ascending -> descending -> default (type ascending).
  const handleSort = (field: string) => {
    const params = new URLSearchParams(searchParams)
    const currentSort = params.get("sort")
    const currentDir = params.get("dir") ?? "asc"

    if (currentSort !== field) {
      params.set("sort", field)
      params.set("dir", "asc")
    } else if (currentDir === "asc") {
      params.set("dir", "desc")
    } else {
      params.delete("sort")
      params.delete("dir")
    }

    params.delete("page")
    navigate(`?${params.toString()}`, { replace: true })
  }

  const total = caskets?.total ?? 0
  const out = caskets?.stats?.out ?? 0
  const low = caskets?.stats?.low ?? 0
  const healthy = caskets?.stats?.healthy ?? 0
  const restockable = caskets?.stats?.restockable ?? 0
  const hasWarnings = low > 0 || out > 0
  // Out-of-stock caskets (stock 0) are already counted in `low` because
  // 0 <= mfg_point, so "need attention" must not add them again.
  const lowStockCount = low
  const hasRestockable = restockable > 0

  return (
    <div className="container mx-auto max-w-6xl px-4 py-8">
      {/* Hero header */}
      <div className="relative mb-6 overflow-hidden rounded-2xl border bg-gradient-to-br from-muted/60 via-background to-background p-6 sm:p-8">
        <div
          aria-hidden
          className={cn(
            "pointer-events-none absolute -top-16 -right-16 h-48 w-48 rounded-full opacity-20 blur-3xl",
            hasWarnings ? "bg-destructive" : "bg-primary"
          )}
        />

        <div className="relative flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <Badge
                variant="outline"
                className="gap-1.5 rounded-full text-xs font-medium"
              >
                <span
                  className={cn(
                    "h-1.5 w-1.5 rounded-full",
                    hasWarnings ? "bg-destructive" : "bg-primary"
                  )}
                />
                Inventory
              </Badge>
              {hasWarnings && (
                <Badge
                  variant="destructive"
                  className="gap-1.5 rounded-full text-xs font-medium"
                >
                  <AlertTriangle className="h-3 w-3" />
                  {lowStockCount} need attention
                </Badge>
              )}
            </div>

            <div>
              <p className="text-xs font-medium tracking-[0.2em] text-muted-foreground uppercase">
                Manage Stock
              </p>
              <h1 className="mt-1 flex items-center gap-3 text-3xl font-semibold tracking-tight sm:text-4xl">
                <Boxes className="h-7 w-7 text-primary sm:h-8 sm:w-8" />
                Caskets
              </h1>
            </div>

            <p className="max-w-xl text-sm text-muted-foreground">
              Browse, adjust, and update the casket inventory. Track stock
              levels and reorder points across every type, color, and size.
            </p>
          </div>

          {user?.active_role === "property_custodian" && (
            <div className="flex shrink-0 flex-wrap items-center gap-2">
              <Link to="restock">
                <Button
                  size="lg"
                  variant="outline"
                  className={cn(
                    "cursor-pointer shadow-sm transition-colors",
                    hasRestockable
                      ? "border-orange-300 hover:bg-orange-50 dark:border-orange-900 dark:hover:bg-orange-950/30"
                      : "border-muted-foreground/20"
                  )}
                  disabled={!hasRestockable}
                  title={
                    hasRestockable
                      ? "Create a purchase order for low / out-of-stock purchased caskets"
                      : "No low or out-of-stock purchased caskets to restock"
                  }
                >
                  <ShoppingCart
                    className={cn(
                      "mr-1 h-4 w-4",
                      hasRestockable && "text-orange-600 dark:text-orange-400"
                    )}
                  />
                  Restock Purchased Caskets
                  {hasRestockable && (
                    <Badge
                      variant="destructive"
                      className="ml-2 h-5 rounded-full px-1.5 text-[10px] leading-none"
                    >
                      {restockable}
                    </Badge>
                  )}
                </Button>
              </Link>
            </div>
          )}
        </div>

        {/* Stat strip */}
        <div className="relative mt-8 grid grid-cols-2 gap-px overflow-hidden rounded-xl border bg-border sm:grid-cols-4">
          <Stat
            label="Total Caskets"
            value={String(total)}
            icon={PackageSearch}
            valueClassName="text-foreground"
          />
          <Stat
            label="Healthy Stock"
            value={String(healthy)}
            icon={CheckCircle2}
            valueClassName="text-green-600 dark:text-green-500"
            dot="bg-green-500"
          />
          <Stat
            label="Low Stock"
            value={String(low)}
            icon={AlertTriangle}
            valueClassName="text-orange-600 dark:text-orange-500"
            dot="bg-orange-500"
          />
          <Stat
            label="Out of Stock"
            value={String(out)}
            icon={XCircle}
            valueClassName="text-red-600 dark:text-red-500"
            dot="bg-red-500"
          />
        </div>

        <p className="relative mt-3 text-[11px] text-muted-foreground">
          Stock breakdown reflects all {total} caskets across the catalog.
        </p>
      </div>

      {/* Filters (outside the table, right-aligned) */}
      <div className="mb-4 flex flex-wrap items-center justify-end gap-2">
        <span className="text-xs font-medium text-muted-foreground">
          Casket source
        </span>
        <Select value={kind} onValueChange={handleKindChange}>
          <SelectTrigger className="h-9 w-[180px]">
            <SelectValue>
              {(value) =>
                value === "purchasable"
                  ? "Purchased"
                  : value === "manufactured"
                    ? "Manufactured"
                    : "All Caskets"
              }
            </SelectValue>
          </SelectTrigger>

          <SelectContent>
            <SelectItem value="all">All Caskets</SelectItem>
            <SelectItem value="purchasable">Purchased</SelectItem>
            <SelectItem value="manufactured">Manufactured</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <CasketInventoryTable
        caskets={caskets}
        setCaskets={setCaskets}
        onSearch={handleSearch}
        onSort={handleSort}
        initialSearch={searchParam}
      />
    </div>
  )
}

function Stat({
  label,
  value,
  icon: Icon,
  valueClassName,
  dot,
}: {
  label: string
  value: string
  icon: React.ComponentType<{ className?: string }>
  valueClassName?: string
  dot?: string
}) {
  return (
    <div className="bg-background p-4">
      <div className="mb-1 flex items-center gap-1.5 text-[10px] font-medium tracking-wider text-muted-foreground uppercase">
        <Icon className="h-3 w-3" />
        {label}
      </div>
      <div className="flex items-baseline gap-2">
        {dot && (
          <span
            className={cn("h-1.5 w-1.5 shrink-0 rounded-full", dot)}
            aria-hidden
          />
        )}
        <p
          className={cn(
            "truncate font-mono text-lg font-semibold tabular-nums",
            valueClassName
          )}
        >
          {value}
        </p>
      </div>
    </div>
  )
}

export default Index
