// src/pages/purchasing/purchase_requests/Index.tsx
import { fetchPurchaseRequests } from "@/services/purchasing.service.ts"
import type { PurchaseRequestPagination } from "@/types/purchasing.type.ts"
import {
  useLoaderData,
  useNavigate,
  useSearchParams,
  type LoaderFunctionArgs,
} from "react-router-dom"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { YearMonthFilter } from "@/components/shared/YearMonthFilter"
import { PRTable } from "@/components/purchasing/purchase_requests/PRTable"
import { Badge } from "@/components/ui/badge"
import {
  ClipboardList,
  Clock,
  CheckCircle2,
  PackageCheck,
  AlertTriangle,
} from "lucide-react"
import { cn } from "@/lib/utils"

const tabs = ["pending", "approved", "declined", "completed", "all"]

// eslint-disable-next-line react-refresh/only-export-components
export const purchaseRequestsLoader = async ({
  request,
}: LoaderFunctionArgs) => {
  const url = new URL(request.url)
  const status = url.searchParams.get("status") ?? "pending"
  const page = url.searchParams.get("page") ?? "1"
  const search = url.searchParams.get("search") ?? ""
  const year = url.searchParams.get("year") ?? "all"
  const month = url.searchParams.get("month") ?? "all"

  try {
    const response = await fetchPurchaseRequests({
      status,
      page,
      search,
      year,
      month,
    })
    return response.data as PurchaseRequestPagination
  } catch (error) {
    console.error(error)
    return null
  }
}

const Index = () => {
  const data = useLoaderData() as PurchaseRequestPagination | null
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()

  const activeTab = searchParams.get("status") ?? "pending"
  const prSearchParam = searchParams.get("search") ?? ""

  const handleTabChange = (value: string) => {
    const params = new URLSearchParams(searchParams)
    params.set("status", value)
    params.set("page", "1")
    // Reset search when switching tabs so the user sees the full list
    params.delete("search")
    navigate(`?${params.toString()}`)
  }

  const handleSearch = (term: string) => {
    const params = new URLSearchParams(searchParams)

    if (term) {
      params.set("search", term)
    } else {
      params.delete("search")
    }

    // Reset to page 1 on every new search
    params.delete("page")

    navigate(`?${params.toString()}`, { replace: true })
  }

  const activeYear = searchParams.get("year") ?? "all"
  const activeMonth = searchParams.get("month") ?? "all"

  const handleYearChange = (year: string) => {
    const params = new URLSearchParams(searchParams)
    if (year && year !== "all") params.set("year", year)
    else params.delete("year")
    params.set("page", "1")
    navigate(`?${params.toString()}`)
  }

  const handleMonthChange = (month: string) => {
    const params = new URLSearchParams(searchParams)
    if (month && month !== "all") params.set("month", month)
    else params.delete("month")
    params.set("page", "1")
    navigate(`?${params.toString()}`)
  }

  // ── Stats from the backend ──
  const stats = data?.stats

  const total = stats?.total ?? data?.total ?? 0
  const pending = stats?.pending ?? 0
  const approved = stats?.approved ?? 0
  const completed = stats?.completed ?? 0
  const hasPending = pending > 0

  return (
    <div className="container mx-auto max-w-6xl px-4 py-8">
      {/* ─── Hero header ─── */}
      <div className="relative mb-6 overflow-hidden rounded-2xl border bg-gradient-to-br from-muted/60 via-background to-background p-6 sm:p-8">
        <div
          aria-hidden
          className={cn(
            "pointer-events-none absolute -top-16 -right-16 h-48 w-48 rounded-full opacity-20 blur-3xl",
            hasPending ? "bg-primary" : "bg-muted-foreground"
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
                    hasPending ? "bg-primary" : "bg-muted-foreground"
                  )}
                />
                Purchasing
              </Badge>

              {hasPending && (
                <Badge
                  variant="outline"
                  className="gap-1.5 rounded-full border-orange-500/40 bg-orange-50 text-xs font-medium text-orange-700 dark:bg-orange-950/30 dark:text-orange-400"
                >
                  <AlertTriangle className="h-3 w-3" />
                  {pending} awaiting action
                </Badge>
              )}
            </div>

            <div>
              <p className="text-xs font-medium tracking-[0.2em] text-muted-foreground uppercase">
                Manage Requisitions
              </p>
              <h1 className="mt-1 flex items-center gap-3 text-3xl font-semibold tracking-tight sm:text-4xl">
                <ClipboardList className="h-7 w-7 text-primary sm:h-8 sm:w-8" />
                Purchase Requests
              </h1>
            </div>

            <p className="max-w-xl text-sm text-muted-foreground">
              Review incoming item requests, approve or decline them, and
              convert approved requests into purchase orders.
            </p>
          </div>
        </div>

        {/* Stat strip */}
        <div className="relative mt-8 grid grid-cols-2 gap-px overflow-hidden rounded-xl border bg-border sm:grid-cols-4">
          <Stat
            label="Total Requests"
            value={String(total)}
            icon={ClipboardList}
            valueClassName="text-foreground"
          />
          <Stat
            label="Pending"
            value={String(pending)}
            icon={Clock}
            valueClassName="text-orange-600 dark:text-orange-500"
            dot="bg-orange-500"
          />
          <Stat
            label="Approved"
            value={String(approved)}
            icon={CheckCircle2}
            valueClassName="text-green-600 dark:text-green-500"
            dot="bg-green-500"
          />
          <Stat
            label="Completed"
            value={String(completed)}
            icon={PackageCheck}
            valueClassName="text-primary"
            dot="bg-primary"
          />
        </div>
      </div>

      <Tabs
        value={activeTab}
        onValueChange={handleTabChange}
        className="w-full"
      >
        <TabsList className="mb-2 h-auto gap-1">
          {tabs.map((tab) => (
            <TabsTrigger
              key={tab}
              value={tab}
              className="flex items-center gap-2 px-5 py-2.5"
            >
              {tab.charAt(0).toUpperCase() + tab.slice(1)}
              {tab === activeTab && (
                <span
                  aria-hidden
                  className="h-2 w-2 rounded-full bg-blue-500"
                />
              )}
            </TabsTrigger>
          ))}
        </TabsList>

        <TabsContent value={activeTab}>
          <div className="mb-4 flex flex-wrap items-end justify-end gap-3">
            <YearMonthFilter
              year={activeYear}
              month={activeMonth}
              onYearChange={handleYearChange}
              onMonthChange={handleMonthChange}
            />
          </div>

          {data ? (
            <PRTable
              pagination={data}
              onSearch={handleSearch}
              initialSearch={prSearchParam}
            />
          ) : (
            <div className="p-4 text-muted-foreground">No data</div>
          )}
        </TabsContent>
      </Tabs>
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
