import { useState, type ComponentType } from "react"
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
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs.tsx"
import {
  BadgeCheck,
  CalendarClock,
  CalendarDays,
  Coins,
  Settings,
  Users,
} from "lucide-react"
import { parseISO } from "date-fns"
import { fetchPayRates, fetchPayrollSettings } from "@/services/hris.service.ts"
import type {
  PayRate,
  PayRateIndex,
  PayRateRole,
  PayrollSetting,
} from "@/types/hris.type.ts"
import { cn } from "@/lib/utils"
import type { AxiosError } from "axios"
import PayRatesTable from "@/components/hris/PayRatesTable.tsx"
import PayRateDialog from "@/components/hris/PayRateDialog.tsx"
import PayrollSettingsDialog from "@/components/hris/PayrollSettingsDialog.tsx"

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

// Next year included so rates scheduled ahead stay filterable.
const YEARS = (() => {
  const current = new Date().getFullYear()

  return Array.from({ length: 6 }, (_, index) => String(current + 1 - index))
})()

interface PayRatesPageData {
  payRates: PayRateIndex | null
  setting: PayrollSetting | null
  roleId: number | null
  month: string
  year: string
}

// eslint-disable-next-line react-refresh/only-export-components
export const payRatesLoader = async ({ request }: LoaderFunctionArgs) => {
  try {
    const url = new URL(request.url)
    const roleIdParam = url.searchParams.get("role_id")

    const [ratesResponse, settingsResponse] = await Promise.all([
      fetchPayRates(),
      fetchPayrollSettings(),
    ])
    const payRates = ratesResponse.data as PayRateIndex

    return {
      payRates,
      setting: (settingsResponse.data as PayrollSetting) ?? null,
      roleId: roleIdParam
        ? Number(roleIdParam)
        : (payRates.roles[0]?.id ?? null),
      month: url.searchParams.get("month") ?? "",
      year: url.searchParams.get("year") ?? "",
    }
  } catch (error) {
    console.error(error as AxiosError)
    return null
  }
}

const PayRatesPage = () => {
  const data = useLoaderData<PayRatesPageData | null>()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()

  const payRates = data?.payRates?.pay_rates ?? []
  const roles = data?.payRates?.roles ?? []
  const month = data?.month ?? ""
  const year = data?.year ?? ""

  const selectedRoleId =
    data?.roleId && roles.some((role) => role.id === data.roleId)
      ? data.roleId
      : (roles[0]?.id ?? null)
  const activeRateTab = String(selectedRoleId ?? "")
  const activeRole = roles.find((role) => role.id === selectedRoleId) ?? null

  const [openRateDialog, setOpenRateDialog] = useState<boolean>(false)
  const [editingRate, setEditingRate] = useState<PayRate | null>(null)
  const [rateDialogRole, setRateDialogRole] = useState<PayRateRole | null>(null)
  const [openSettingsDialog, setOpenSettingsDialog] = useState<boolean>(false)

  // ─── Navigation (URL is the state) ───
  const navigateWith = (updates: Record<string, string | null>) => {
    const params = new URLSearchParams(searchParams)

    Object.entries(updates).forEach(([key, value]) => {
      if (value === null) params.delete(key)
      else params.set(key, value)
    })

    navigate(`?${params.toString()}`)
  }

  // A rate stays listed when its effective window overlaps the picked
  // month/year — leaving both empty shows every rate on record. Comparisons
  // are lexicographic on the ISO (yyyy-MM-dd) strings.
  const inSelectedPeriod = (payRate: PayRate) => {
    if (year) {
      if (payRate.effective_from.slice(0, 4) > year) return false
      if (
        payRate.effective_to !== null &&
        payRate.effective_to.slice(0, 4) < year
      ) {
        return false
      }
    }

    if (month) {
      const mm = String(Number(month)).padStart(2, "0")

      // Month-only filtering spans years, so compare month-day to month-day.
      if (payRate.effective_from.slice(5) > `${mm}-31`) return false
      if (
        payRate.effective_to !== null &&
        payRate.effective_to.slice(5) < `${mm}-01`
      ) {
        return false
      }
    }

    return true
  }

  const filteredRates = payRates.filter(inSelectedPeriod)
  const hasFilters = Boolean(month || year)

  const ratesForRole = (roleId: number) =>
    filteredRates.filter((payRate) => payRate.role_id === roleId)

  const roleHasRates = (roleId: number) =>
    payRates.some((payRate) => payRate.role_id === roleId)

  // ─── Pay rate dialog handlers ───
  const handleCreateRate = (role: PayRateRole) => {
    setEditingRate(null)
    setRateDialogRole(role)
    setOpenRateDialog(true)
  }

  const handleEditRate = (role: PayRateRole, payRate: PayRate) => {
    setEditingRate(payRate)
    setRateDialogRole(role)
    setOpenRateDialog(true)
  }

  const totalRates = payRates.length

  const today = new Date()
  today.setHours(0, 0, 0, 0)

  const activeRates = payRates.filter((payRate) => {
    const from = parseISO(payRate.effective_from)
    const to = payRate.effective_to ? parseISO(payRate.effective_to) : null

    return from <= today && (!to || to >= today)
  }).length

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
            Day & Night Task Rates
          </Badge>

          <div>
            <p className="text-xs font-medium tracking-[0.2em] text-muted-foreground uppercase">
              Human Resources
            </p>
            <h1 className="mt-1 flex items-center gap-3 text-3xl font-semibold tracking-tight sm:text-4xl">
              <Coins className="h-7 w-7 text-primary sm:h-8 sm:w-8" />
              Pay Rates
            </h1>
          </div>

          <p className="max-w-xl text-sm text-muted-foreground">
            Set the per-hour day and night rates for drivers and the per-task
            rates for carpenters, painters, and designers, then browse them by
            month or year.
          </p>
        </div>

        {/* Stat strip */}
        <div className="relative mt-8 grid grid-cols-1 gap-px overflow-hidden rounded-xl border bg-border sm:grid-cols-3">
          <Stat
            label="Eligible Roles"
            value={String(roles.length)}
            icon={Users}
            valueClassName="text-foreground"
          />
          <Stat
            label="Total Rates"
            value={String(totalRates)}
            icon={CalendarClock}
            valueClassName="text-foreground"
          />
          <Stat
            label="Active Rates"
            value={String(activeRates)}
            icon={BadgeCheck}
            valueClassName="text-green-600 dark:text-green-500"
            dot="bg-green-500"
          />
        </div>
      </div>

      {roles.length === 0 ? (
        <div className="rounded-xl border bg-card px-6 py-16 text-center shadow-sm">
          <h3 className="mb-1 text-base font-semibold text-foreground">
            No Payable Roles Found
          </h3>
          <p className="text-sm text-muted-foreground">
            Task-based pay rates are available for drivers, carpenters,
            painters, and designers.
          </p>
        </div>
      ) : (
        <>
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <Tabs
              value={activeRateTab}
              onValueChange={(value) =>
                navigateWith({ role_id: String(value) })
              }
            >
              <TabsList className="w-full sm:w-fit">
                {roles.map((role) => (
                  <TabsTrigger key={role.id} value={String(role.id)}>
                    {role.display_name}
                  </TabsTrigger>
                ))}
              </TabsList>
            </Tabs>

            <div className="flex flex-wrap items-center gap-2">
              {/* Month/year filter — rates whose effective window overlaps it */}
              <div className="flex items-center gap-2">
                <span className="text-xs font-medium text-muted-foreground">Month</span>
                <Select
                  value={month || "all"}
                  onValueChange={(value) =>
                    navigateWith({ month: value === "all" ? null : value })
                  }
                >
                  <SelectTrigger className="h-9 w-[140px] cursor-pointer text-xs">
                    <CalendarDays className="mr-1.5 h-3.5 w-3.5" />
                    <span>{month && month !== "all" ? MONTHS[Number(month) - 1] : "All"}</span>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Months</SelectItem>
                    {MONTHS.map((label, index) => (
                      <SelectItem key={label} value={String(index + 1)}>
                        {label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-xs font-medium text-muted-foreground">Year</span>
                <Select
                  value={year || "all"}
                  onValueChange={(value) =>
                    navigateWith({ year: value === "all" ? null : value })
                  }
                >
                  <SelectTrigger className="h-9 w-[110px] cursor-pointer text-xs">
                    <span>{year && year !== "all" ? year : "All"}</span>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Years</SelectItem>
                    {YEARS.map((option) => (
                      <SelectItem key={option} value={option}>
                        {option}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {hasFilters && (
                <Button
                  size="sm"
                  variant="ghost"
                  className="cursor-pointer text-muted-foreground"
                  onClick={() => navigateWith({ month: null, year: null })}
                >
                  Clear filters
                </Button>
              )}

              {/* Global payroll settings — the night-rate window */}
              <Button
                variant="outline"
                size="icon"
                className="h-9 w-9 cursor-pointer"
                title="Payroll settings"
                onClick={() => setOpenSettingsDialog(true)}
              >
                <Settings className="h-4 w-4" />
                <span className="sr-only">Payroll settings</span>
              </Button>
            </div>
          </div>

          {/* Only the active role's panel renders — the role tabs drive the
              URL, so no Tabs panel context is needed. */}
          {activeRole && (
            <div>
              {roleHasRates(activeRole.id) &&
              ratesForRole(activeRole.id).length === 0 ? (
                <div className="rounded-xl border bg-card px-6 py-16 text-center shadow-sm">
                  <h3 className="mb-1 text-base font-semibold text-foreground">
                    No Matching Pay Rates
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    No {activeRole.display_name} pay rates are in effect for the
                    selected month or year.
                  </p>
                  <Button
                    variant="outline"
                    size="sm"
                    className="mt-4 cursor-pointer"
                    onClick={() => navigateWith({ month: null, year: null })}
                  >
                    Clear filters
                  </Button>
                </div>
              ) : (
                <PayRatesTable
                  payRates={ratesForRole(activeRole.id)}
                  roleLabel={activeRole.display_name}
                  hourly={activeRole.name === "driver"}
                  onCreate={() => handleCreateRate(activeRole)}
                  onEdit={(payRate) => handleEditRate(activeRole, payRate)}
                />
              )}
            </div>
          )}
        </>
      )}

      <PayRateDialog
        key={
          editingRate ? editingRate.id : `new-${rateDialogRole?.id ?? "none"}`
        }
        open={openRateDialog}
        setOpen={setOpenRateDialog}
        role={rateDialogRole}
        payRate={editingRate}
      />

      <PayrollSettingsDialog
        open={openSettingsDialog}
        setOpen={setOpenSettingsDialog}
        nightStarts={data?.setting?.night_starts}
        nightEnds={data?.setting?.night_ends}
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
  icon: ComponentType<{ className?: string }>
  valueClassName?: string
  dot?: string
}) {
  return (
    <div className="bg-background p-4">
      <div className="flex items-center gap-2 text-xs font-medium tracking-wider text-muted-foreground uppercase">
        <Icon className="h-3.5 w-3.5" />
        {label}
      </div>
      <p
        className={cn(
          "mt-2 flex items-center gap-2 text-2xl font-semibold",
          valueClassName
        )}
      >
        {dot && <span className={cn("h-2 w-2 rounded-full", dot)} />}
        {value}
      </p>
    </div>
  )
}

export default PayRatesPage
