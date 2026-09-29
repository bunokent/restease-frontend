import { fetchCaskets } from "@/services/inventory.service"
import { CasketInventoryTable } from "@/components/inventory/caskets/CasketInventoryTable.tsx"
import { Button } from "@/components/ui/button.tsx"
import { Badge } from "@/components/ui/badge.tsx"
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
import { cn } from "@/lib/utils"

// eslint-disable-next-line react-refresh/only-export-components
export const casketsInventoryLoader = async ({
  request,
}: LoaderFunctionArgs) => {
  try {
    const url = new URL(request.url)
    const search = url.searchParams.get("search") ?? ""
    const page = url.searchParams.get("page") ?? "1"

    const response = await fetchCaskets(search, page)

    return response.data as CasketPagination
  } catch (error) {
    console.error(error)
  }
}

const Index = () => {
  const data = useLoaderData<CasketPagination>()
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()

  const [caskets, setCaskets] = useState<CasketPagination>(data)

  useEffect(() => {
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

  const total = caskets?.total ?? 0
  const out = caskets?.stats?.out ?? 0
  const low = caskets?.stats?.low ?? 0
  const healthy = caskets?.stats?.healthy ?? 0
  const hasWarnings = low > 0 || out > 0
  const lowStockCount = low + out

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

      <CasketInventoryTable
        caskets={caskets}
        setCaskets={setCaskets}
        onSearch={handleSearch}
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
