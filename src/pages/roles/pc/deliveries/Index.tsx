import DeliveryTable from "@/components/purchasing/deliveries/DeliveryTable"
import { YearMonthFilter } from "@/components/shared/YearMonthFilter"
import { fetchDeliveryIndex } from "@/services/purchasing.service"
import type { DeliveryPagination } from "@/types/purchasing.type"
import { Badge } from "@/components/ui/badge"
import { Truck, CalendarDays, PackageCheck } from "lucide-react"
import { cn } from "@/lib/utils"
import {
  useLoaderData,
  useNavigate,
  useSearchParams,
  type LoaderFunctionArgs,
} from "react-router-dom"

// eslint-disable-next-line react-refresh/only-export-components
export const deliveryIndexLoader = async ({ url }: LoaderFunctionArgs) => {
  try {
    const dnSearch = url.searchParams.get("dn-search") ?? ""
    const page = url.searchParams.get("page") ?? "1"
    const year = url.searchParams.get("year") ?? "all"
    const month = url.searchParams.get("month") ?? "all"
    const response = await fetchDeliveryIndex({ dnSearch, page, year, month })

    return response.data as DeliveryPagination
  } catch (error) {
    console.error(error)
    return {
      data: [],
      current_page: 1,
      first_page_url: "",
      last_page_url: "",
      links: [],
      path: "",
      per_page: 8,
      from: 0,
      to: 0,
      total: 0,
      last_page: 1,
      prev_page_url: null,
      next_page_url: null,
      stats: {
        total: 0,
        this_month: 0,
        total_inbound: 0,
        total_replacement: 0,
      },
    } satisfies DeliveryPagination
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

  const activeYear = searchParams.get("year") ?? "all"
  const activeMonth = searchParams.get("month") ?? "all"

  const handleYearChange = (year: string) => {
    updateSearchParams({ year: year === "all" ? null : year, page: "1" })
  }

  const handleMonthChange = (month: string) => {
    updateSearchParams({ month: month === "all" ? null : month, page: "1" })
  }

  // ── Stats from the backend ──
  const stats = data?.stats

  const total = stats?.total ?? data?.total ?? 0
  const thisMonth = stats?.this_month ?? 0
  const totalInbound = stats?.total_inbound ?? 0
  const totalReplacement = stats?.total_replacement ?? 0

  return (
    <div className="container mx-auto max-w-6xl px-4 py-8">
      {/* ─── Hero header ─── */}
      <div className="relative mb-6 overflow-hidden rounded-2xl border bg-gradient-to-br from-muted/60 via-background to-background p-6 sm:p-8">
        <div
          aria-hidden
          className={cn(
            "pointer-events-none absolute -top-16 -right-16 h-48 w-48 rounded-full opacity-20 blur-3xl",
            totalReplacement > 0 ? "bg-violet-500" : "bg-primary"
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
                    totalReplacement > 0 ? "bg-violet-500" : "bg-primary"
                  )}
                />
                Purchasing
              </Badge>

              {totalReplacement > 0 && (
                <Badge
                  variant="outline"
                  className="gap-1.5 rounded-full border-rose-500/40 bg-rose-50 text-xs font-medium text-rose-700 dark:bg-rose-950/30 dark:text-rose-400"
                >
                  <PackageCheck className="h-3 w-3" />
                  {totalReplacement} replacement deliveries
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
            label="Inbound"
            value={String(totalInbound)}
            icon={Truck}
            valueClassName="text-primary"
            dot="bg-primary"
          />
          <Stat
            label="Replacement"
            value={String(totalReplacement)}
            icon={PackageCheck}
            valueClassName="text-violet-600 dark:text-violet-500"
            dot="bg-violet-500"
          />
        </div>
      </div>

      <div className="mb-4 flex flex-wrap items-end justify-end gap-3">
        <YearMonthFilter
          year={activeYear}
          month={activeMonth}
          onYearChange={handleYearChange}
          onMonthChange={handleMonthChange}
        />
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
