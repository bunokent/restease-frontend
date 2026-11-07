import { useEffect, useRef, useState } from "react"
import { useNavigate } from "react-router-dom"
import {
  ArchiveX,
  BadgeCheck,
  Eye,
  FileText,
  History,
  Lock,
  PencilLine,
  Search,
  User,
  X,
} from "lucide-react"

import { Badge } from "@/components/ui/badge.tsx"
import { Button } from "@/components/ui/button.tsx"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card.tsx"
import { Input } from "@/components/ui/input.tsx"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table.tsx"
import PaginationFooter from "@/components/requisition/PaginationFooter.tsx"
import { formatPeriodRange } from "@/lib/week.ts"
import { cn } from "@/lib/utils"
import type { Payslip, PayslipHistoryPagination } from "@/types/hris.type.ts"

interface Props {
  payslips: Payslip[]
  pagination: PayslipHistoryPagination | null
  /** Seed for the search box; the URL owns the committed value. */
  initialSearch?: string
  /** Whether any (non-search) filter is active, for the empty copy. */
  hasFilters?: boolean
  /** Role prefix used for the payslip detail links ("/hr" | "/admin"). */
  roleBase: string
  /** Debounced search term — the page commits it to the URL. */
  onSearch: (term: string) => void
  onPageChange: (page: number) => void
}

type PayslipStatus = "draft" | "finalized" | "received" | "void"

const STATUS_STYLES: Record<PayslipStatus, string> = {
  draft: "bg-amber-500/10 text-amber-700 ring-amber-500/20 dark:text-amber-400",
  finalized: "bg-blue-500/10 text-blue-700 ring-blue-500/20 dark:text-blue-400",
  received:
    "bg-green-500/10 text-green-700 ring-green-500/20 dark:text-green-400",
  void: "bg-muted text-muted-foreground ring-border",
}

const STATUS_LABELS: Record<PayslipStatus, string> = {
  draft: "Draft",
  finalized: "Finalized",
  received: "Received",
  void: "Void",
}

const statusStyle = (status: string) =>
  STATUS_STYLES[status as PayslipStatus] ?? STATUS_STYLES.void

const statusLabel = (status: string) =>
  STATUS_LABELS[status as PayslipStatus] ?? status

const renderStatusIcon = (status: string) => {
  switch (status) {
    case "received":
      return <BadgeCheck className="h-3 w-3" />
    case "void":
      return <ArchiveX className="h-3 w-3" />
    case "draft":
      return <PencilLine className="h-3 w-3" />
    default:
      return <Lock className="h-3 w-3" />
  }
}

const formatPeso = (value: string | number) =>
  `₱${Number(value).toLocaleString("en-PH", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`

const employeeName = (payslip: Payslip) =>
  payslip.employee
    ? `${payslip.employee.f_name} ${payslip.employee.l_name}`.trim()
    : "—"

/**
 * The payslip history table — mirrors the inventory table: the search box is
 * the only control inside the card (top-right) and searches live (debounced)
 * without needing Enter. Filters live above the card, on the page.
 */
const PayslipHistoryTable = ({
  payslips,
  pagination,
  initialSearch = "",
  hasFilters = false,
  roleBase,
  onSearch,
  onPageChange,
}: Props) => {
  const navigate = useNavigate()
  const [search, setSearch] = useState(initialSearch)
  const lastSubmittedRef = useRef(initialSearch)

  // Debounced autosearch — no Enter required, like the inventory table.
  useEffect(() => {
    if (search === lastSubmittedRef.current) return

    const timeout = setTimeout(() => {
      const value = search.trim()
      lastSubmittedRef.current = value
      onSearch(value)
    }, 400)

    return () => clearTimeout(timeout)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search])

  const isEmpty = !pagination || payslips.length === 0

  return (
    <Card className="gap-0 overflow-hidden py-0">
      <CardHeader className="flex flex-col gap-4 border-b px-6 pt-4 sm:flex-row sm:items-center sm:justify-between">
        <CardTitle className="flex items-center gap-2 text-base font-semibold">
          <FileText className="h-4 w-4 text-primary" />
          Payslip History
          <Badge variant="outline" className="rounded-full text-xs font-medium">
            {pagination?.total ?? 0}
          </Badge>
        </CardTitle>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search payslip # or employee..."
            className="h-9 pr-9 pl-9"
          />
          {search && (
            <button
              type="button"
              onClick={() => {
                setSearch("")
                lastSubmittedRef.current = ""
                onSearch("")
              }}
              className="absolute top-1/2 right-3 -translate-y-1/2 text-muted-foreground transition hover:text-foreground"
              aria-label="Clear search"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </CardHeader>

      <CardContent className="p-0">
        {!pagination ? (
          <div className="flex flex-col items-center gap-2 py-16 text-center text-muted-foreground">
            <ArchiveX className="h-12 w-12 opacity-30" />
            <p className="text-lg font-medium">Failed to load history</p>
            <p className="text-sm">Please try again later.</p>
          </div>
        ) : isEmpty ? (
          <div className="flex flex-col items-center gap-2 py-16 text-center text-muted-foreground">
            <History className="h-12 w-12 opacity-30" />
            <p className="text-lg font-medium">No payslips found</p>
            <p className="text-sm">
              {hasFilters || search
                ? "No payslips match the current filters."
                : "Payslips will appear here once they are generated."}
            </p>
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/50 hover:bg-muted/50">
                <TableHead className="w-[180px] pl-6">
                  Payslip Number
                </TableHead>
                <TableHead>Employee</TableHead>
                <TableHead className="w-[140px]">Role</TableHead>
                <TableHead className="w-[180px]">Period</TableHead>
                <TableHead className="w-[140px] text-right">Net Pay</TableHead>
                <TableHead className="w-[130px]">Status</TableHead>
                <TableHead className="w-[90px] pr-6 text-right">
                  Actions
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {payslips.map((payslip) => (
                <TableRow
                  key={payslip.id}
                  className="transition-colors hover:bg-muted/30"
                >
                  <TableCell className="pl-6 font-mono text-xs font-medium whitespace-nowrap">
                    {payslip.payslip_number ?? "—"}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <User className="h-4 w-4 shrink-0 text-muted-foreground" />
                      <span className="text-sm font-medium">
                        {employeeName(payslip)}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {payslip.role?.display_name ??
                      payslip.payroll_period?.role?.display_name ??
                      "—"}
                  </TableCell>
                  <TableCell className="text-sm whitespace-nowrap text-muted-foreground">
                    {payslip.payroll_period
                      ? formatPeriodRange(
                          payslip.payroll_period.start_date,
                          payslip.payroll_period.end_date
                        )
                      : "—"}
                  </TableCell>
                  <TableCell className="text-right text-sm font-semibold tabular-nums">
                    {formatPeso(payslip.net_amount)}
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant="outline"
                      className={cn(
                        "gap-1.5 rounded-full text-xs font-medium",
                        statusStyle(payslip.status)
                      )}
                    >
                      {renderStatusIcon(payslip.status)}
                      {statusLabel(payslip.status)}
                    </Badge>
                  </TableCell>
                  <TableCell className="pr-6">
                    <div className="flex items-center justify-end">
                      <Button
                        size="icon"
                        variant="outline"
                        className="h-8 w-8 cursor-pointer"
                        title="View payslip"
                        onClick={() =>
                          navigate(`${roleBase}/payroll/payslip/${payslip.id}`)
                        }
                      >
                        <Eye className="h-4 w-4" />
                        <span className="sr-only">View</span>
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>

      {pagination && payslips.length > 0 && (
        <PaginationFooter
          currentPage={pagination.current_page}
          lastPage={pagination.last_page}
          from={pagination.from}
          to={pagination.to}
          total={pagination.total}
          onPageChange={onPageChange}
          itemLabel="payslips"
        />
      )}
    </Card>
  )
}

export default PayslipHistoryTable
