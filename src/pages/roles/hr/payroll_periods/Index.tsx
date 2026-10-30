import { useState, type ComponentType } from "react"
import {
  useLoaderData,
  useNavigate,
  useSearchParams,
  type LoaderFunctionArgs,
} from "react-router-dom"
import { Badge } from "@/components/ui/badge.tsx"
import { Button } from "@/components/ui/button.tsx"
import { Card, CardContent } from "@/components/ui/card.tsx"
import { Input } from "@/components/ui/input.tsx"
import { Label } from "@/components/ui/label.tsx"
import { Spinner } from "@/components/ui/spinner.tsx"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog.tsx"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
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
import { fetchPayrollPeriods, generatePayslipDrafts } from "@/services/hris.service.ts"
import { useAuth } from "@/contexts/AuthContext"
import type { PayrollPeriodsPagination, PayrollSyncResult, PayRateIndex } from "@/types/hris.type.ts"
import { formatPeriodRange } from "@/lib/week.ts"
import type { AxiosError } from "axios"
import { toast } from "sonner"
import {
  CalendarDays,
  CheckCircle2,
  Clock,
  FileText,
  Plus,
  ReceiptText,
  Sparkles,
} from "lucide-react"

const PER_PAGE = 8

interface PayrollPeriodsData {
  periods: PayrollPeriodsPagination | null
  year: string
  month: string
  status: string
  payRates: PayRateIndex | null
}

const formatDateInput = (date: Date): string => {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, "0")
  const day = String(date.getDate()).padStart(2, "0")

  return `${year}-${month}-${day}`
}

const resolveErrorMessage = (error: unknown, fallback: string) => {
  const axiosError = error as AxiosError<{
    message?: string
    errors?: Record<string, string[]>
  }>
  const data = axiosError.response?.data
  const firstFieldError = data?.errors
    ? Object.values(data.errors).flat().find(Boolean)
    : undefined
  return data?.message ?? firstFieldError ?? fallback
}

// eslint-disable-next-line react-refresh/only-export-components
export const payrollPeriodsLoader = async ({ request }: LoaderFunctionArgs) => {
  try {
    const url = new URL(request.url)
    const year = url.searchParams.get("year") ?? ""
    const month = url.searchParams.get("month") ?? ""
    const status = url.searchParams.get("status") ?? ""
    const page = url.searchParams.get("page") ?? "1"

    const periodsRes = await fetchPayrollPeriods({
      year: year || undefined,
      month: month || undefined,
      status: status || undefined,
      page,
      per_page: PER_PAGE,
    })

    return {
      periods: periodsRes.data as PayrollPeriodsPagination,
      year,
      month,
      status,
      payRates: null,
    }
  } catch (error) {
    console.error(error as AxiosError)
    return {
      periods: null,
      year: "",
      month: "",
      status: "",
      payRates: null,
    } as PayrollPeriodsData
  }
}

const PayrollPeriods = () => {
  const data = useLoaderData<PayrollPeriodsData>()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const { user } = useAuth()
  const roleBase = user?.active_role === "admin" ? "/admin" : "/hr"

  const periodsPagination = data.periods
  const periods = periodsPagination?.data ?? []
  const stats = periodsPagination?.stats

  const [yearFilter, setYearFilter] = useState<string>(data.year)
  const [monthFilter, setMonthFilter] = useState<string>(data.month)
  const [openCreate, setOpenCreate] = useState(false)

  const sortedPeriods = [...periods].sort((a, b) => {
    if (b.end_date === a.end_date) return (b.start_date || "").localeCompare(a.start_date || "")
    return (b.end_date || "").localeCompare(a.end_date || "")
  })
  const lastPeriod = sortedPeriods.length > 0 ? sortedPeriods[0] : null
  const today = formatDateInput(new Date())

  let defaultStart = ""
  if (lastPeriod?.end_date) {
    const lastEnd = new Date(lastPeriod.end_date)
    lastEnd.setDate(lastEnd.getDate() + 1)
    const nextStart = lastEnd.toISOString().split("T")[0]
    if (nextStart <= today) {
      defaultStart = nextStart
    } else {
      defaultStart = ""
    }
  } else {
    defaultStart = today
  }

  const [startDate, setStartDate] = useState<string>(defaultStart)
  const [endDate, setEndDate] = useState<string>(defaultStart ? today : "")
  const [generating, setGenerating] = useState(false)

  const navigateWith = (updates: Record<string, string | null>) => {
    const params = new URLSearchParams(searchParams)

    Object.entries(updates).forEach(([key, value]) => {
      if (!value) params.delete(key)
      else params.set(key, value)
    })

    if (!("page" in updates)) params.delete("page")

    navigate(`?${params.toString()}`)
  }

  const handleYearChange = (value: string | null) => {
    const next = value ?? "all"
    setYearFilter(next)
    navigateWith({ year: next === "all" ? null : next })
  }

  const handleMonthChange = (value: string | null) => {
    const next = value ?? "all"
    setMonthFilter(next)
    navigateWith({ month: next === "all" ? null : next })
  }

  const handleStatusChange = (value: string | null) => {
    navigateWith({ status: !value || value === "all" ? null : value })
  }

  const handlePageChange = (page: number) => {
    navigateWith({ page: String(page) })
  }

  const hasFilters = Boolean(data.year || data.month || data.status)
  const clearFilters = () => {
    setYearFilter("")
    setMonthFilter("")
    navigateWith({ year: null, month: null, status: null })
  }

  const currentYear = new Date().getFullYear()
  const yearOptions = Array.from({ length: 6 }, (_, i) => String(currentYear - i))
  const monthOptions = [
    { value: "1", label: "January" },
    { value: "2", label: "February" },
    { value: "3", label: "March" },
    { value: "4", label: "April" },
    { value: "5", label: "May" },
    { value: "6", label: "June" },
    { value: "7", label: "July" },
    { value: "8", label: "August" },
    { value: "9", label: "September" },
    { value: "10", label: "October" },
    { value: "11", label: "November" },
    { value: "12", label: "December" },
  ]

  const handleStartChange = (value: string) => {
    setStartDate(value)
    if (value) {
      setEndDate(value > today ? "" : today)
    }
  }

  const handleGenerate = async () => {
    if (!startDate || !endDate) {
      toast.error("Please select a date range")
      return
    }

    if (startDate > today || endDate > today) {
      toast.error("Date range cannot be in the future")
      return
    }

    setGenerating(true)
    try {
      const response = await generatePayslipDrafts({
        start_date: startDate,
        end_date: endDate,
      })
      toast.success(response?.message || "Payslip drafts generated successfully")
      setOpenCreate(false)
      const periodId = (response?.data as PayrollSyncResult | undefined)?.period?.id
      if (periodId) {
        navigate(`${roleBase}/payroll/${periodId}`)
      } else {
        navigate(0)
      }
    } catch (error) {
      toast.error(resolveErrorMessage(error, "Failed to generate payslips"))
    } finally {
      setGenerating(false)
    }
  }

  return (
    <div className="container mx-auto max-w-6xl px-4 py-8">
      <div className="relative mb-6 overflow-hidden rounded-2xl border bg-gradient-to-br from-muted/60 via-background to-background p-6 sm:p-8">
        <div
          aria-hidden
          className="pointer-events-none absolute -top-16 -right-16 h-48 w-48 rounded-full bg-primary opacity-20 blur-3xl"
        />

        <div className="relative flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-3">
            <Badge
              variant="outline"
              className="gap-1.5 rounded-full text-xs font-medium"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-primary" />
              Task-based Payroll
            </Badge>

            <div>
              <p className="text-xs font-medium tracking-[0.2em] text-muted-foreground uppercase">
                Human Resources
              </p>
              <h1 className="mt-1 flex items-center gap-3 text-3xl font-semibold tracking-tight sm:text-4xl">
                <ReceiptText className="h-7 w-7 text-primary sm:h-8 sm:w-8" />
                Payroll Periods
              </h1>
            </div>

            <p className="max-w-xl text-sm text-muted-foreground">
              Generate and manage payroll periods. Create a period to generate payslips for a role over a date range.
            </p>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <Button
              size="lg"
              className="cursor-pointer shadow-sm"
              onClick={() => setOpenCreate(true)}
            >
              <Plus className="mr-1 h-4 w-4" />
              Create Payroll Period
            </Button>
          </div>
        </div>

        <div className="relative mt-8 grid grid-cols-1 gap-px overflow-hidden rounded-xl border bg-border sm:grid-cols-3">
          <Stat
            label="Total Periods"
            value={String(stats?.total ?? 0)}
            icon={FileText}
          />
          <Stat
            label="Open"
            value={String(stats?.open ?? 0)}
            icon={Clock}
            valueClassName="text-amber-600 dark:text-amber-400"
          />
          <Stat
            label="Closed"
            value={String(stats?.closed ?? 0)}
            icon={CheckCircle2}
            valueClassName="text-green-600 dark:text-green-400"
          />
        </div>
      </div>

      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-muted-foreground">Year</span>
            <Select value={yearFilter || "all"} onValueChange={handleYearChange}>
              <SelectTrigger className="h-9 w-[110px] cursor-pointer text-xs">
                <span>{yearFilter && yearFilter !== "all" ? yearFilter : "All"}</span>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Years</SelectItem>
                {yearOptions.map((y) => (
                  <SelectItem key={y} value={y}>
                    {y}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-muted-foreground">Month</span>
            <Select value={monthFilter || "all"} onValueChange={handleMonthChange}>
              <SelectTrigger className="h-9 w-[140px] cursor-pointer text-xs">
                <span>
                  {monthFilter && monthFilter !== "all"
                    ? monthOptions.find((m) => m.value === monthFilter)?.label
                    : "All"}
                </span>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Months</SelectItem>
                {monthOptions.map((m) => (
                  <SelectItem key={m.value} value={m.value}>
                    {m.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-muted-foreground">Status</span>
            <Select value={data.status || "all"} onValueChange={handleStatusChange}>
              <SelectTrigger className="h-9 w-[130px] cursor-pointer text-xs">
                <span>{data.status && data.status !== "all" ? data.status === "open" ? "Open" : "Closed" : "All"}</span>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="open">Open</SelectItem>
                <SelectItem value="closed">Closed</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {hasFilters && (
            <Button
              size="sm"
              variant="ghost"
              className="cursor-pointer text-muted-foreground"
              onClick={clearFilters}
            >
              Clear filters
            </Button>
          )}
        </div>
      </div>

      <Card className="gap-0 overflow-hidden py-0">
        <CardContent className="p-0">
          {!periodsPagination ? (
            <div className="flex flex-col items-center gap-2 py-16 text-center text-muted-foreground">
              <FileText className="h-12 w-12 opacity-30" />
              <p className="text-lg font-medium">Failed to load periods</p>
              <p className="text-sm">Please try again later.</p>
            </div>
          ) : periods.length === 0 ? (
            <div className="flex flex-col items-center gap-2 py-16 text-center text-muted-foreground">
              <ReceiptText className="h-12 w-12 opacity-30" />
              <p className="text-lg font-medium">No payroll periods found</p>
              <p className="text-sm">
                {hasFilters
                  ? "No periods match the current filters."
                  : "Create a payroll period to get started."}
              </p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/50 hover:bg-muted/50">
                  <TableHead className="pl-6">Period</TableHead>
                  <TableHead className="w-[120px]">Status</TableHead>
                  <TableHead className="w-[120px] text-center">Payslips</TableHead>
                  <TableHead className="w-[90px] pr-6 text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {periods.map((period) => (
                  <TableRow
                    key={period.id}
                    className="transition-colors hover:bg-muted/30"
                  >
                    <TableCell className="text-sm text-muted-foreground">
                      <div className="flex items-center gap-2">
                        <CalendarDays className="h-4 w-4" />
                        {formatPeriodRange(period.start_date, period.end_date)}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant="outline"
                        className={
                          period.status === "closed"
                            ? "bg-green-500/10 text-green-700 ring-green-500/20 dark:text-green-400"
                            : "bg-amber-500/10 text-amber-700 ring-amber-500/20 dark:text-amber-400"
                        }
                      >
                        {period.status === "closed" ? "Closed" : "Open"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-center text-sm">
                      {period.payslips_count ?? "—"}
                    </TableCell>
                    <TableCell className="pr-6 text-right">
                      <Button
                        size="sm"
                        variant="outline"
                        className="cursor-pointer"
                        onClick={() => navigate(`${roleBase}/payroll/${period.id}`)}
                      >
                        View
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>

        {periodsPagination && periods.length > 0 && (
          <PaginationFooter
            currentPage={periodsPagination.current_page}
            lastPage={periodsPagination.last_page}
            from={periodsPagination.from}
            to={periodsPagination.to}
            total={periodsPagination.total}
            onPageChange={handlePageChange}
            itemLabel="periods"
          />
        )}
      </Card>

      <Dialog open={openCreate} onOpenChange={setOpenCreate}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create Payroll Period</DialogTitle>
            <DialogDescription>
              Select a date range to generate payslip drafts for all roles.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="start">From</Label>
                <Input
                  id="start"
                  type="date"
                  max={today}
                  value={startDate}
                  onChange={(e) => handleStartChange(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="end">To</Label>
                <Input
                  id="end"
                  type="date"
                  max={today}
                  min={startDate || undefined}
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                />
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setOpenCreate(false)}>
              Cancel
            </Button>
            <Button onClick={handleGenerate} disabled={generating}>
              {generating ? (
                <>
                  <Spinner className="mr-2" />
                  Generating...
                </>
              ) : (
                <>
                  <Sparkles className="mr-2 h-4 w-4" />
                  Generate
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

function Stat({
  label,
  value,
  icon: Icon,
  valueClassName,
}: {
  label: string
  value: string
  icon: ComponentType<{ className?: string }>
  valueClassName?: string
}) {
  return (
    <div className="bg-background p-4">
      <div className="flex items-center gap-2 text-xs font-medium tracking-wider text-muted-foreground uppercase">
        <Icon className="h-3.5 w-3.5" />
        {label}
      </div>
      <p className={`mt-2 truncate text-2xl font-semibold ${valueClassName || ""}`}>
        {value}
      </p>
    </div>
  )
}

export default PayrollPeriods
