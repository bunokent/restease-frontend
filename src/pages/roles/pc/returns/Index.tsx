import ReturnSlipTable from "@/components/purchasing/returns/ReturnSlipTable"
import { YearMonthFilter } from "@/components/shared/YearMonthFilter"
import { fetchReturnSlips } from "@/services/purchasing.service"
import type { ReturnSlipPagination } from "@/types/purchasing.type"
import { Badge } from "@/components/ui/badge"
import { RotateCcw, CalendarDays, PackageCheck, Truck } from "lucide-react"
import { cn } from "@/lib/utils"
import {
  useLoaderData,
  useNavigate,
  useSearchParams,
  type LoaderFunctionArgs,
} from "react-router-dom"

/**
 * Trims trailing zeros from a number.
 *   1.00 -> "1"
 *   1.50 -> "1.5"
 *   1.25 -> "1.25"
 *   0.00 -> "0"
 */
const formatQty = (value: number | string | null | undefined): string => {
  const num = Number(value ?? 0)
  if (!Number.isFinite(num)) return "0"
  return num.toString()
}

// eslint-disable-next-line react-refresh/only-export-components
export const returnSlipIndexLoader = async ({ url }: LoaderFunctionArgs) => {
  try {
    const search = url.searchParams.get("search") ?? ""
    const page = url.searchParams.get("page") ?? "1"
    const year = url.searchParams.get("year") ?? "all"
    const month = url.searchParams.get("month") ?? "all"
    const response = await fetchReturnSlips({ search, page, year, month })

    return response.data as ReturnSlipPagination
  } catch (error) {
    console.error(error)
  }
}

const Index = () => {
  const data = useLoaderData<ReturnSlipPagination>()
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
    updateSearchParams({ search: term || null, page: "1" }, { replace: true })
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
  const totalRefunded = stats?.total_refunded_items ?? 0
  const totalReplaced = stats?.total_replaced_items ?? 0

  return (
    <div className="container mx-auto max-w-6xl px-4 py-8">
      {/* ─── Hero header ─── */}
      <div className="relative mb-6 overflow-hidden rounded-2xl border bg-gradient-to-br from-muted/60 via-background to-background p-6 sm:p-8">
        <div
          aria-hidden
          className={cn(
            "pointer-events-none absolute -top-16 -right-16 h-48 w-48 rounded-full opacity-20 blur-3xl",
            totalRefunded > 0 ? "bg-rose-500" : "bg-primary"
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
                    totalRefunded > 0 ? "bg-rose-500" : "bg-primary"
                  )}
                />
                Purchasing
              </Badge>

              {totalReplaced > 0 && (
                <Badge
                  variant="outline"
                  className="gap-1.5 rounded-full border-violet-500/40 bg-violet-50 text-xs font-medium text-violet-700 dark:bg-violet-950/30 dark:text-violet-400"
                >
                  <PackageCheck className="h-3 w-3" />
                  {formatQty(totalReplaced)} replaced items
                </Badge>
              )}
            </div>

            <div>
              <p className="text-xs font-medium tracking-[0.2em] text-muted-foreground uppercase">
                Manage Returned Goods
              </p>
              <h1 className="mt-1 flex items-center gap-3 text-3xl font-semibold tracking-tight sm:text-4xl">
                <RotateCcw className="h-7 w-7 text-primary sm:h-8 sm:w-8" />
                Return Slips
              </h1>
            </div>

            <p className="max-w-xl text-sm text-muted-foreground">
              Track returned items from deliveries, review reasons and
              resolutions, and monitor supplier outcomes.
            </p>
          </div>
        </div>

        {/* Stat strip */}
        <div className="relative mt-8 grid grid-cols-2 gap-px overflow-hidden rounded-xl border bg-border sm:grid-cols-4">
          <Stat
            label="Total Return Slips"
            value={formatQty(total)}
            icon={RotateCcw}
            valueClassName="text-foreground"
          />
          <Stat
            label="This Month"
            value={formatQty(thisMonth)}
            icon={CalendarDays}
            valueClassName="text-primary"
            dot="bg-primary"
          />
          <Stat
            label="Refunded Items"
            value={formatQty(totalRefunded)}
            icon={Truck}
            valueClassName="text-rose-600 dark:text-rose-500"
            dot="bg-rose-500"
          />
          <Stat
            label="Replaced Items"
            value={formatQty(totalReplaced)}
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

      <ReturnSlipTable
        returnSlips={data}
        initialSearch={searchParams.get("search") ?? ""}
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
