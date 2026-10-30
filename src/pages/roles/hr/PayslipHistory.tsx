import { useState } from "react"
import {
  useLoaderData,
  useNavigate,
  useSearchParams,
  type LoaderFunctionArgs,
} from "react-router-dom"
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select.tsx"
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
import { fetchPayslipHistory } from "@/services/hris.service.ts"
import { useAuth } from "@/contexts/AuthContext"
import type { Payslip, PayslipHistoryPagination } from "@/types/hris.type.ts"
import type { AxiosError } from "axios"
import {
  ArchiveX,
  BadgeCheck,
  CalendarDays,
  Eye,
  FileText,
  History,
  Lock,
  PencilLine,
  ReceiptText,
  Search,
  User,
  X,
} from "lucide-react"

const PER_PAGE = 8

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
]

const YEARS = (() => {
  const current = new Date().getFullYear()

  return Array.from({ length: 5 }, (_, index) => String(current - index))
})()

// The roles offered in the history filter, defaulting to "All".
const ROLE_FILTERS = [
  { value: "carpenter", label: "Carpenter" },
  { value: "painter", label: "Painter" },
  { value: "driver", label: "Driver" },
  { value: "designer", label: "Designer" },
]

type PayslipStatus = "draft" | "finalized" | "paid" | "void"

const STATUS_STYLES: Record<PayslipStatus, string> = {
  draft: "bg-amber-500/10 text-amber-700 ring-amber-500/20 dark:text-amber-400",
  finalized: "bg-blue-500/10 text-blue-700 ring-blue-500/20 dark:text-blue-400",
  paid: "bg-green-500/10 text-green-700 ring-green-500/20 dark:text-green-400",
  void: "bg-muted text-muted-foreground ring-border",
}

const STATUS_LABELS: Record<PayslipStatus, string> = {
  draft: "Draft",
  finalized: "Finalized",
  paid: "Paid",
  void: "Void",
}

const statusStyle = (status: string) =>
  STATUS_STYLES[status as PayslipStatus] ?? STATUS_STYLES.void

const statusLabel = (status: string) =>
  STATUS_LABELS[status as PayslipStatus] ?? status

const renderStatusIcon = (status: string) => {
  switch (status) {
    case "paid":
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

interface PayslipHistoryData {
  pagination: PayslipHistoryPagination | null
  search: string
  role: string
  month: string
  year: string
}

// eslint-disable-next-line react-refresh/only-export-components
export const payslipHistoryLoader = async ({ request }: LoaderFunctionArgs) => {
  try {
    const url = new URL(request.url)
    const search = url.searchParams.get("search") ?? ""
    const role = url.searchParams.get("role") ?? ""
    const month = url.searchParams.get("month") ?? ""
    const year = url.searchParams.get("year") ?? ""
    const page = url.searchParams.get("page") ?? "1"

    const response = await fetchPayslipHistory({
      search: search || undefined,
      role: role || undefined,
      month: month || undefined,
      year: year || undefined,
      page,
      per_page: PER_PAGE,
    })

    return {
      pagination: response.data as PayslipHistoryPagination,
      search,
      role,
      month,
      year,
    }
  } catch (error) {
    console.error(error as AxiosError)

    return {
      pagination: null,
      search: "",
      role: "",
      month: "",
      year: "",
    } as PayslipHistoryData
  }
}

const employeeName = (payslip: Payslip) =>
  payslip.employee
    ? `${payslip.employee.f_name} ${payslip.employee.l_name}`.trim()
    : "—"

const PayslipHistoryPage = () => {
  const data = useLoaderData<PayslipHistoryData>()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const { user } = useAuth()
  const roleBase = user?.active_role === "admin" ? "/admin" : "/hr"
  const isAdmin = user?.active_role === "admin"

  const pagination = data.pagination
  const payslips = pagination?.data ?? []

  const [searchInput, setSearchInput] = useState<string>(data.search)

  // The URL is the state — every filter change resets to the first page.
  const navigateWith = (updates: Record<string, string | null>) => {
    const params = new URLSearchParams(searchParams)

    Object.entries(updates).forEach(([key, value]) => {
      if (!value) params.delete(key)
      else params.set(key, value)
    })

    if (!("page" in updates)) params.delete("page")

    navigate(`?${params.toString()}`)
  }

  const handleSearchSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    navigateWith({ search: searchInput.trim() })
  }

  const handleRoleChange = (value: string | null) => {
    navigateWith({ role: !value || value === "all" ? null : value })
  }

  const handleMonthChange = (value: string | null) => {
    navigateWith({ month: !value || value === "all" ? null : value })
  }

  const handleYearChange = (value: string | null) => {
    navigateWith({ year: !value || value === "all" ? null : value })
  }

  const handlePageChange = (page: number) => {
    navigateWith({ page: String(page) })
  }

  const hasFilters = Boolean(data.search || data.role || data.month || data.year)

  return (
    <div className="container mx-auto max-w-6xl px-4 py-8">
      {/* ─── Hero header ─── */}
      <div className="relative mb-6 overflow-hidden rounded-2xl border bg-gradient-to-br from-muted/60 via-background to-background p-6 sm:p-8">
        <div
          aria-hidden
          className="pointer-events-none absolute -top-16 -right-16 h-48 w-48 rounded-full bg-primary opacity-20 blur-3xl"
        />

        <div className="relative space-y-3">
          <Badge
            variant="outline"
            className="gap-1.5 rounded-full text-xs font-medium"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-primary" />
            Settled & Draft Payslips
          </Badge>

          <div>
            <p className="text-xs font-medium tracking-[0.2em] text-muted-foreground uppercase">
              {isAdmin ? "Administration" : "Human Resources"}
            </p>
            <h1 className="mt-1 flex items-center gap-3 text-3xl font-semibold tracking-tight sm:text-4xl">
              <FileText className="h-7 w-7 text-primary sm:h-8 sm:w-8" />
              Payslip History
            </h1>
          </div>

          <p className="max-w-xl text-sm text-muted-foreground">
            Browse every generated payslip, search by payslip number or employee
            name, and filter by role, month or year.
          </p>
        </div>

        {/* Stat strip */}
        <div className="relative mt-8 grid grid-cols-1 gap-px overflow-hidden rounded-xl border bg-border sm:grid-cols-3">
          <Stat
            label="Total Payslips"
            value={String(pagination?.total ?? 0)}
            icon={ReceiptText}
          />
          <Stat
            label="Current Month"
            value={MONTHS[Number(data.month) - 1] ?? "All"}
            icon={CalendarDays}
          />
          <Stat
            label="Current Year"
            value={data.year || "All"}
            icon={CalendarDays}
          />
        </div>
      </div>

      {/* ─── History table ─── */}
      <Card className="gap-0 overflow-hidden py-0">
        <CardHeader className="flex flex-col gap-4 border-b px-6 lg:flex-row lg:items-center lg:justify-between">
          <CardTitle className="flex items-center gap-2 text-base font-semibold">
            <FileText className="h-4 w-4 text-primary" />
            Payslip History
            <Badge variant="outline" className="rounded-full text-xs font-medium">
              {pagination?.total ?? 0}
            </Badge>
          </CardTitle>

          <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
            <form
              className="relative w-full sm:w-64"
              onSubmit={handleSearchSubmit}
            >
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={searchInput}
                placeholder="Search payslip # or employee..."
                className="h-9 pr-9 pl-9"
                onChange={(event) => setSearchInput(event.target.value)}
              />
              {searchInput && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchInput("")
                    navigateWith({ search: null })
                  }}
                  className="absolute top-1/2 right-3 -translate-y-1/2 text-muted-foreground transition hover:text-foreground"
                  aria-label="Clear search"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </form>

            <Select value={data.role || "all"} onValueChange={handleRoleChange}>
              <SelectTrigger className="h-9 w-full cursor-pointer text-sm sm:w-[140px]">
                <SelectValue>
                  {data.role && data.role !== "all"
                    ? (ROLE_FILTERS.find((role) => role.value === data.role)
                        ?.label ?? "All Roles")
                    : "All Roles"}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Roles</SelectItem>
                {ROLE_FILTERS.map((role) => (
                  <SelectItem key={role.value} value={role.value}>
                    {role.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={data.month || "all"} onValueChange={handleMonthChange}>
              <SelectTrigger className="h-9 w-full cursor-pointer text-sm sm:w-[130px]">
                <CalendarDays className="mr-1.5 h-3.5 w-3.5" />
                <SelectValue>
                  {data.month && data.month !== "all"
                    ? MONTHS[Number(data.month) - 1]
                    : "All Months"}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Months</SelectItem>
                {MONTHS.map((month, index) => (
                  <SelectItem key={month} value={String(index + 1)}>
                    {month}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={data.year || "all"} onValueChange={handleYearChange}>
              <SelectTrigger className="h-9 w-full cursor-pointer text-sm sm:w-[110px]">
                <SelectValue>
                  {data.year && data.year !== "all" ? data.year : "All Years"}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Years</SelectItem>
                {YEARS.map((year) => (
                  <SelectItem key={year} value={year}>
                    {year}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {hasFilters && (
              <Button
                size="sm"
                variant="ghost"
                className="cursor-pointer text-muted-foreground"
                onClick={() => {
                  setSearchInput("")
                  navigate({})
                }}
              >
                Clear filters
              </Button>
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
          ) : payslips.length === 0 ? (
            <div className="flex flex-col items-center gap-2 py-16 text-center text-muted-foreground">
              <History className="h-12 w-12 opacity-30" />
              <p className="text-lg font-medium">No payslips found</p>
              <p className="text-sm">
                {hasFilters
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
                  <TableHead className="w-[140px] text-right">
                    Net Pay
                  </TableHead>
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
            onPageChange={handlePageChange}
            itemLabel="payslips"
          />
        )}
      </Card>
    </div>
  )
}

function Stat({
  label,
  value,
  icon: Icon,
}: {
  label: string
  value: string
  icon: React.ComponentType<{ className?: string }>
}) {
  return (
    <div className="bg-background p-4">
      <div className="flex items-center gap-2 text-xs font-medium tracking-wider text-muted-foreground uppercase">
        <Icon className="h-3.5 w-3.5" />
        {label}
      </div>
      <p className="mt-2 truncate text-2xl font-semibold">{value}</p>
    </div>
  )
}

export default PayslipHistoryPage
