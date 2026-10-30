import {
  useLoaderData,
  useNavigate,
  useSearchParams,
  type LoaderFunctionArgs,
} from "react-router-dom"
import { Badge } from "@/components/ui/badge.tsx"
import { Button } from "@/components/ui/button.tsx"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select.tsx"
import PayslipHistoryTable from "@/components/hris/PayslipHistoryTable.tsx"
import { fetchPayslipHistory } from "@/services/hris.service.ts"
import { useAuth } from "@/contexts/AuthContext"
import type { PayslipHistoryPagination } from "@/types/hris.type.ts"
import type { AxiosError } from "axios"
import { CalendarDays, FileText, ReceiptText } from "lucide-react"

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

const PayslipHistoryPage = () => {
  const data = useLoaderData<PayslipHistoryData>()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const { user } = useAuth()
  const roleBase = user?.active_role === "admin" ? "/admin" : "/hr"
  const isAdmin = user?.active_role === "admin"

  const pagination = data.pagination
  const payslips = pagination?.data ?? []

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

  const handleSearch = (term: string) => {
    navigateWith({ search: term || null })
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

  const hasFilters = Boolean(data.role || data.month || data.year)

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

      {/* ─── Filters (outside the table) ─── */}
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-end">
        <Select value={data.role || "all"} onValueChange={handleRoleChange}>
          <SelectTrigger className="h-9 w-full cursor-pointer text-sm sm:w-[150px]">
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
          <SelectTrigger className="h-9 w-full cursor-pointer text-sm sm:w-[140px]">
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
          <SelectTrigger className="h-9 w-full cursor-pointer text-sm sm:w-[120px]">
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
            onClick={() => navigate({})}
          >
            Clear filters
          </Button>
        )}
      </div>

      <PayslipHistoryTable
        payslips={payslips}
        pagination={pagination}
        initialSearch={data.search}
        hasFilters={hasFilters}
        roleBase={roleBase}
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
