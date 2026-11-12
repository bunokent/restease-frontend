import {
  fetchAllPO,
  fetchPendingPurchaseRequest,
} from "@/services/purchasing.service.ts"
import {
  Link,
  useLoaderData,
  useNavigate,
  useSearchParams,
  type LoaderFunctionArgs,
} from "react-router-dom"
import type {
  PurchaseOrder,
  PurchaseOrderPagination,
  Request,
} from "@/types/purchasing.type.ts"
import { PurchaseOrderTable } from "@/components/purchasing/purchase_orders/PurchaseOrderTable.tsx"
import { YearMonthFilter } from "@/components/shared/YearMonthFilter"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { useEffect, useState } from "react"
import SelectBulkPRDialog from "@/components/purchasing/purchase_orders/SelectBulkPRDialog"
import type { AxiosError } from "axios"
import { toast } from "sonner"
import SelectPRDialog from "@/components/purchasing/purchase_orders/SelectPRDialog"
import {
  ClipboardList,
  Clock,
  CheckCircle2,
  PackageCheck,
  Plus,
  AlertTriangle,
} from "lucide-react"
import { cn } from "@/lib/utils"

// eslint-disable-next-line react-refresh/only-export-components
export const poIndexLoader = async ({ url }: LoaderFunctionArgs) => {
  try {
    const newURL = new URL(url)

    const status: PurchaseOrder["status"] =
      newURL.searchParams.get("status") ?? "pending"
    const page: string = newURL.searchParams.get("page") ?? "1"
    const search: string = newURL.searchParams.get("search") ?? ""
    const year: string = newURL.searchParams.get("year") ?? "all"
    const month: string = newURL.searchParams.get("month") ?? "all"

    const response = await fetchAllPO({ status, page, search, year, month })

    return response.data as PurchaseOrderPagination
  } catch (error) {
    console.error(error)
  }
}

const tabs = [
  "draft",
  "pending",
  "approved",
  "declined",
  "completed",
  "cancelled",
  "all",
]

const Index = () => {
  const data = useLoaderData<PurchaseOrderPagination>()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()

  const activeStatus = searchParams.get("status") ?? "pending"
  const poSearchParam = searchParams.get("search") ?? ""

  const [openPO, setOpenPO] = useState<boolean>(false)
  const [openBulkPO, setOpenBulkPO] = useState<boolean>(false)
  const [selectedIds, setSelectedIds] = useState<Request["id"][]>([])
  const [selectedId, setSelectedId] = useState<Request["id"] | null>(null)
  const [prData, setPrData] = useState<Request[]>([])

  useEffect(() => {
    if (!openBulkPO && !openPO) return

    async function getData() {
      try {
        const response = await fetchPendingPurchaseRequest()
        setPrData(response.data)
      } catch (error) {
        const axiosError = error as AxiosError<{ message?: string }>
        if (axiosError.response && axiosError.response.status >= 400) {
          toast.error(axiosError.response?.data?.message)
        }
      }
    }

    getData()
  }, [openBulkPO, openPO])

  const handleTabChange = (status: string) => {
    if (status === activeStatus) return

    const params = new URLSearchParams(searchParams)
    params.set("status", status)
    params.delete("page")
    // Reset search when switching tabs so the user sees the full list per status
    params.delete("search")
    navigate(`?${params.toString()}`)
  }

  const handlePageChange = (page: number) => {
    const params = new URLSearchParams(searchParams)
    params.set("page", String(page))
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
    params.delete("page")
    navigate(`?${params.toString()}`)
  }

  const handleMonthChange = (month: string) => {
    const params = new URLSearchParams(searchParams)
    if (month && month !== "all") params.set("month", month)
    else params.delete("month")
    params.delete("page")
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
                  {pending} awaiting approval
                </Badge>
              )}
            </div>

            <div>
              <p className="text-xs font-medium tracking-[0.2em] text-muted-foreground uppercase">
                Manage Procurement
              </p>
              <h1 className="mt-1 flex items-center gap-3 text-3xl font-semibold tracking-tight sm:text-4xl">
                <ClipboardList className="h-7 w-7 text-primary sm:h-8 sm:w-8" />
                Purchase Orders
              </h1>
            </div>

            <p className="max-w-xl text-sm text-muted-foreground">
              Create and track purchase orders across their full lifecycle —
              from draft and approval to completion and delivery.
            </p>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <Link to="create">
              <Button size="lg" className="cursor-pointer shadow-sm">
                <Plus className="mr-1 h-4 w-4" />
                Create PO
              </Button>
            </Link>
          </div>
        </div>

        {/* Stat strip */}
        <div className="relative mt-8 grid grid-cols-2 gap-px overflow-hidden rounded-xl border bg-border sm:grid-cols-4">
          <Stat
            label="Total Orders"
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
        value={activeStatus}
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
              {tab === activeStatus && (
                <span
                  aria-hidden
                  className="h-2 w-2 rounded-full bg-blue-500"
                />
              )}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      <div className="mb-4 flex flex-wrap items-end justify-end gap-3">
        <YearMonthFilter
          year={activeYear}
          month={activeMonth}
          onYearChange={handleYearChange}
          onMonthChange={handleMonthChange}
        />
      </div>

      <PurchaseOrderTable
        purchaseOrders={data}
        onPageChange={handlePageChange}
        onSearch={handleSearch}
        initialSearch={poSearchParam}
      />

      <SelectPRDialog
        data={prData}
        open={openPO}
        selectedId={selectedId}
        setOpen={setOpenPO}
        setSelectedId={setSelectedId}
      />

      <SelectBulkPRDialog
        data={prData}
        open={openBulkPO}
        selectedIds={selectedIds}
        setOpen={setOpenBulkPO}
        setSelectedIds={setSelectedIds}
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
