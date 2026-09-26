import DeliveryTable from "@/components/purchasing/deliveries/DeliveryTable"
import { fetchDeliveryIndex } from "@/services/purchasing.service"
import type { DeliveryPagination } from "@/types/purchasing.type"
import { Badge } from "@/components/ui/badge"
import { Truck, CalendarDays, RotateCcw, PackageCheck } from "lucide-react"
import { cn } from "@/lib/utils"
import {
  useLoaderData,
  useNavigate,
  useSearchParams,
  type LoaderFunctionArgs,
} from "react-router-dom"

export const deliveryIndexLoader = async ({ url }: LoaderFunctionArgs) => {
  try {
    const dnSearch = url.searchParams.get("dn-search") ?? ""
    const page = url.searchParams.get("page") ?? "1"
    const response = await fetchDeliveryIndex({ dnSearch, page })

    return response.data as DeliveryPagination
  } catch (error) {
    console.error(error)
  }
}

const Index = () => {
  const data = useLoaderData<DeliveryPagination>()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()

  const updateSearchParams = (
    updates: Record<string, string | null>,
    options: { replace?: boolean } = {}
  ) => {
    const params = new URLSearchParams(searchParams)

    Object.entries(updates).forEach(([key, value]) => {
      if (value === null || value === "") {
        params.delete(key)
      } else {
        params.set(key, value)
      }
    })

    navigate(
      { search: params.toString() },
      { replace: options.replace ?? false }
    )
  }

  const handleSearch = (term: string) => {
    updateSearchParams(
      { "dn-search": term || null, page: "1" },
      { replace: true }
    )
  }

  const handlePageChange = (page: number) => {
    updateSearchParams({ page: String(page) })
  }

  // ── Stats from the backend ──
  const stats = data?.stats

  const total = stats?.total ?? data?.total ?? 0
  const thisMonth = stats?.this_month ?? 0
  const totalReturns = stats?.total_returned_qty ?? 0
  const returnsThisMonth = stats?.returns_this_month ?? 0

  const hasReturns = totalReturns > 0
  const hasRecentReturns = returnsThisMonth > 0

  return (
    <div className="container mx-auto max-w-6xl px-4 py-8">
      {/* ─── Hero header ─── */}
      <div className="relative mb-6 overflow-hidden rounded-2xl border bg-gradient-to-br from-muted/60 via-background to-background p-6 sm:p-8">
        <div
          aria-hidden
          className={cn(
            "pointer-events-none absolute -top-16 -right-16 h-48 w-48 rounded-full opacity-20 blur-3xl",
            hasReturns ? "bg-rose-500" : "bg-primary"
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
                    hasReturns ? "bg-rose-500" : "bg-primary"
                  )}
                />
                Purchasing
              </Badge>

              {hasRecentReturns && (
                <Badge
                  variant="outline"
                  className="gap-1.5 rounded-full border-rose-500/40 bg-rose-50 text-xs font-medium text-rose-700 dark:bg-rose-950/30 dark:text-rose-400"
                >
                  <RotateCcw className="h-3 w-3" />
                  {returnsThisMonth} returned this month
                </Badge>
              )}
            </div>

            <div>
              <p className="text-xs font-medium tracking-[0.2em] text-muted-foreground uppercase">
                Manage Incoming Goods
              </p>
              <h1 className="mt-1 flex items-center gap-3 text-3xl font-semibold tracking-tight sm:text-4xl">
                <Truck className="h-7 w-7 text-primary sm:h-8 sm:w-8" />
                Deliveries
              </h1>
            </div>

            <p className="max-w-xl text-sm text-muted-foreground">
              Track incoming deliveries against purchase orders. Review delivery
              receipts, adjust quantities, and monitor returns.
            </p>
          </div>
        </div>

        {/* Stat strip */}
        <div className="relative mt-8 grid grid-cols-2 gap-px overflow-hidden rounded-xl border bg-border sm:grid-cols-4">
          <Stat
            label="Total Deliveries"
            value={String(total)}
            icon={Truck}
            valueClassName="text-foreground"
          />
          <Stat
            label="This Month"
            value={String(thisMonth)}
            icon={CalendarDays}
            valueClassName="text-primary"
            dot="bg-primary"
          />
          <Stat
            label="Total Returns"
            value={String(totalReturns)}
            icon={RotateCcw}
            valueClassName={
              hasReturns
                ? "text-rose-600 dark:text-rose-500"
                : "text-foreground"
            }
            dot={hasReturns ? "bg-rose-500" : "bg-muted-foreground/40"}
          />
          <Stat
            label="Returns This Month"
            value={String(returnsThisMonth)}
            icon={PackageCheck}
            valueClassName={
              hasRecentReturns
                ? "text-rose-600 dark:text-rose-500"
                : "text-foreground"
            }
            dot={hasRecentReturns ? "bg-rose-500" : "bg-muted-foreground/40"}
          />
        </div>
      </div>

      <DeliveryTable
        deliveries={data}
        initialSearch={searchParams.get("dn-search") ?? ""}
        onSearch={handleSearch}
        onPageChange={handlePageChange}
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
