import { useCallback, useEffect, useState } from "react"
import { Banknote, CalendarRange, PhilippinePeso, RotateCcw } from "lucide-react"
import { toast } from "sonner"

import { Badge } from "@/components/ui/badge"

import { fetchCashReturns } from "@/services/requisition.service"
import type { CashReturn, CashReturnPagination } from "@/types/requisition.type"
import { cn } from "@/lib/utils"

import CashReturnTable from "./CashReturnTable"
import CashReturnViewDialog from "./CashReturnViewDialog"

const PAGE_SIZE = 10

interface Props {
  title?: string
  description?: string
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
          <span className={cn("h-1.5 w-1.5 shrink-0 rounded-full", dot)} aria-hidden />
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

/**
 * Shared cash-returns workspace used by both the admin and the property
 * custodian. The API scopes the data by role; the parent-disbursement link in
 * the details dialog adapts to the signed-in role.
 */
export default function CashReturnsPanel({
  title = "Cash Returns",
  description = "Returned unused cash against cash disbursements.",
}: Props) {
  const [data, setData] = useState<CashReturnPagination | null>(null)
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState("")
  const [page, setPage] = useState(1)
  const [viewReturn, setViewReturn] = useState<CashReturn | null>(null)

  // No synchronous state update here — the first paint already shows the
  // loading row, and later fetches keep the existing rows on screen.
  const load = useCallback(async () => {
    try {
      const result = await fetchCashReturns({
        search: search || undefined,
        page,
        per_page: PAGE_SIZE,
      })
      setData(result)
    } catch (error) {
      console.error(error)
      toast.error("Failed to load cash returns.")
    } finally {
      setLoading(false)
    }
  }, [search, page])

  useEffect(() => {
    // Data fetch — the state updates happen inside the request callbacks.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load()
  }, [load])

  const stats = data?.stats

  return (
    <div className="container mx-auto max-w-6xl px-4 py-8">
      {/* Hero header */}
      <div className="relative mb-6 overflow-hidden rounded-2xl border bg-gradient-to-br from-muted/60 via-background to-background p-6 sm:p-8">
        <div className="relative flex flex-col gap-4">
          <Badge
            variant="outline"
            className="w-fit gap-1.5 rounded-full text-xs font-medium"
          >
            <RotateCcw className="h-3.5 w-3.5 text-amber-500" />
            <span>Cash Management</span>
          </Badge>
          <div>
            <p className="text-xs font-medium tracking-[0.2em] text-muted-foreground uppercase">
              Returned unused cash
            </p>
            <h1 className="mt-1 flex items-center gap-3 text-3xl font-semibold tracking-tight sm:text-4xl">
              <RotateCcw className="h-7 w-7 text-primary sm:h-8 sm:w-8" />
              {title}
            </h1>
          </div>
          <p className="max-w-xl text-sm text-muted-foreground">{description}</p>
        </div>

        <div className="relative mt-8 grid grid-cols-1 gap-px overflow-hidden rounded-xl border bg-border sm:grid-cols-3">
          <Stat
            label="Total Returns"
            value={String(stats?.total ?? 0)}
            icon={Banknote}
            valueClassName="text-foreground"
          />
          <Stat
            label="Total Returned"
            value={`₱${Number(stats?.total_amount ?? 0).toLocaleString("en-US", {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })}`}
            icon={PhilippinePeso}
            valueClassName="text-amber-600 dark:text-amber-500"
            dot="bg-amber-500"
          />
          <Stat
            label="This Month"
            value={String(stats?.this_month ?? 0)}
            icon={CalendarRange}
            valueClassName="text-blue-600 dark:text-blue-500"
            dot="bg-blue-500"
          />
        </div>
      </div>

      <CashReturnTable
        data={data}
        loading={loading}
        search={search}
        onSearchChange={(term) => {
          setPage(1)
          setSearch(term)
        }}
        onView={setViewReturn}
        onPageChange={setPage}
      />

      <CashReturnViewDialog
        open={viewReturn !== null}
        onOpenChange={(open) => {
          if (!open) setViewReturn(null)
        }}
        cashReturn={viewReturn}
      />
    </div>
  )
}
