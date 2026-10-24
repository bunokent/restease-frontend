import { useState } from "react"
import {
  useLoaderData,
  useNavigate,
  useSearchParams,
  type LoaderFunctionArgs,
} from "react-router-dom"
import { fetchPurchasePayments } from "@/services/purchasing.service.ts"
import type {
  PurchaseOrder,
  PurchasePaymentPagination,
} from "@/types/purchasing.type.ts"
import { Badge } from "@/components/ui/badge"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  CreditCard,
  PhilippinePeso,
  CheckCircle2,
  Clock,
  ShoppingCart,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { PurchasePaymentTable } from "@/components/purchasing/purchase_payments/PurchasePaymentTable"
import { RecordPaymentDialog } from "@/components/purchasing/purchase_payments/RecordPaymentDialog"

// eslint-disable-next-line react-refresh/only-export-components
export const purchasePaymentsLoader = async ({ url }: LoaderFunctionArgs) => {
  try {
    const newURL = new URL(url)
    const status = newURL.searchParams.get("status") ?? "all"
    const search = newURL.searchParams.get("search") ?? ""
    const year = newURL.searchParams.get("year") ?? "all"
    const month = newURL.searchParams.get("month") ?? "all"
    const page = newURL.searchParams.get("page") ?? "1"

    const response = await fetchPurchasePayments({
      status,
      search,
      year,
      month,
      page,
    })

    return response.data as PurchasePaymentPagination
  } catch (error) {
    console.error(error)
    return null
  }
}

const PurchasePaymentsIndex = () => {
  const data = useLoaderData<PurchasePaymentPagination>()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()

  const activeStatus = searchParams.get("status") ?? "all"
  const searchParam = searchParams.get("search") ?? ""
  const activeYear = searchParams.get("year") ?? "all"
  const activeMonth = searchParams.get("month") ?? "all"

  const [selectedPO, setSelectedPO] = useState<PurchaseOrder | null>(null)
  const [openPaymentDialog, setOpenPaymentDialog] = useState<boolean>(false)

  const updateSearchParams = (updates: Record<string, string | null>) => {
    const params = new URLSearchParams(searchParams)
    Object.entries(updates).forEach(([key, value]) => {
      if (value === null || value === "" || value === "all") {
        params.delete(key)
      } else {
        params.set(key, value)
      }
    })
    navigate(`?${params.toString()}`)
  }

  const handleStatusChange = (status: string) => {
    updateSearchParams({ status: status === "all" ? null : status, page: null })
  }

  const handleYearChange = (year: string) => {
    updateSearchParams({ year: year === "all" ? null : year, page: null })
  }

  const handleMonthChange = (month: string) => {
    updateSearchParams({ month: month === "all" ? null : month, page: null })
  }

  const handleSearch = (term: string) => {
    updateSearchParams({ search: term || null, page: null })
  }

  const handlePageChange = (pageUrl: string | null) => {
    if (!pageUrl) return
    const url = new URL(pageUrl, window.location.origin)
    const pageNum = url.searchParams.get("page")
    updateSearchParams({ page: pageNum })
  }

  const openModal = (po: PurchaseOrder) => {
    setSelectedPO(po)
    setOpenPaymentDialog(true)
  }

  const stats = data?.stats
  const total = stats?.total ?? 0
  const completed = stats?.completed ?? 0
  const paid = stats?.paid ?? 0
  const totalRemaining = stats?.total_remaining ?? 0

  return (
    <div className="container mx-auto max-w-6xl px-4 py-8">
      {/* Hero Header */}
      <div className="relative mb-6 overflow-hidden rounded-2xl border bg-gradient-to-br from-muted/60 via-background to-background p-6 sm:p-8">
        <div className="relative flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <Badge variant="outline" className="gap-1.5 rounded-full text-xs font-medium">
                <CreditCard className="h-3.5 w-3.5 text-blue-500" />
                <span>Purchasing Finance</span>
              </Badge>
            </div>
            <div>
              <p className="text-xs font-medium tracking-[0.2em] text-muted-foreground uppercase">
                Record & Track Payments
              </p>
              <h1 className="mt-1 flex items-center gap-3 text-3xl font-semibold tracking-tight sm:text-4xl">
                <CreditCard className="h-7 w-7 text-primary sm:h-8 sm:w-8" />
                Purchase Payments
              </h1>
            </div>
            <p className="max-w-xl text-sm text-muted-foreground">
              Record cash and cheque payments for purchase orders across all payment terms. Monitor remaining balances and settlement statuses.
            </p>
          </div>
        </div>

        {/* Stat strip below */}
        <div className="relative mt-8 grid grid-cols-2 gap-px overflow-hidden rounded-xl border bg-border sm:grid-cols-4">
          <Stat label="Total Orders" value={String(total)} icon={ShoppingCart} valueClassName="text-foreground" />
          <Stat label="Completed" value={String(completed)} icon={Clock} valueClassName="text-primary" dot="bg-primary" />
          <Stat label="Fully Settled" value={String(paid)} icon={CheckCircle2} valueClassName="text-emerald-600 dark:text-emerald-500" dot="bg-emerald-500" />
          <Stat
            label="Total Remaining"
            value={`₱${Number(totalRemaining).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
            icon={PhilippinePeso}
            valueClassName="text-blue-600 dark:text-blue-500"
            dot="bg-blue-500"
          />
        </div>
      </div>

      {/* Filters (Status, Year, Month) */}
      <div className="mb-6 flex flex-wrap items-center gap-3 sm:justify-end">
        <Select value={activeYear} onValueChange={handleYearChange}>
          <SelectTrigger className="w-[120px]">
            <SelectValue placeholder="Year" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Years</SelectItem>
            <SelectItem value="2026">2026</SelectItem>
            <SelectItem value="2025">2025</SelectItem>
            <SelectItem value="2024">2024</SelectItem>
          </SelectContent>
        </Select>

        <Select value={activeMonth} onValueChange={handleMonthChange}>
          <SelectTrigger className="w-[130px] capitalize">
            <SelectValue placeholder="Month" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Months</SelectItem>
            <SelectItem value="january">January</SelectItem>
            <SelectItem value="february">February</SelectItem>
            <SelectItem value="march">March</SelectItem>
            <SelectItem value="april">April</SelectItem>
            <SelectItem value="may">May</SelectItem>
            <SelectItem value="june">June</SelectItem>
            <SelectItem value="july">July</SelectItem>
            <SelectItem value="august">August</SelectItem>
            <SelectItem value="september">September</SelectItem>
            <SelectItem value="october">October</SelectItem>
            <SelectItem value="november">November</SelectItem>
            <SelectItem value="december">December</SelectItem>
          </SelectContent>
        </Select>

        <Select value={activeStatus} onValueChange={handleStatusChange}>
          <SelectTrigger className="w-[140px]">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            <SelectItem value="completed">Completed</SelectItem>
            <SelectItem value="paid">Paid</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Purchase Payment Table Component */}
      <PurchasePaymentTable
        data={data}
        onOpenModal={openModal}
        onPageChange={handlePageChange}
        onSearch={handleSearch}
        initialSearch={searchParam}
      />

      {/* Record Payment Dialog Component */}
      <RecordPaymentDialog
        open={openPaymentDialog}
        onOpenChange={setOpenPaymentDialog}
        purchaseOrder={selectedPO}
        onSuccess={() => navigate({ search: searchParams.toString() })}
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

export default PurchasePaymentsIndex
