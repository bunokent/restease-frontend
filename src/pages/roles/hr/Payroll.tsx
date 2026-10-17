import { useState, type ComponentType } from "react"
import {
  useLoaderData,
  useNavigate,
  useRevalidator,
  useSearchParams,
  type LoaderFunctionArgs,
} from "react-router-dom"
import { Badge } from "@/components/ui/badge.tsx"
import { Button } from "@/components/ui/button.tsx"
import { Spinner } from "@/components/ui/spinner.tsx"
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs.tsx"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover.tsx"
import { Calendar } from "@/components/ui/calendar.tsx"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog.tsx"
import {
  ReceiptText,
  Users,
  CalendarClock,
  BadgeCheck,
  CalendarDays,
  Sparkles,
  RefreshCw,
} from "lucide-react"
import { parseISO } from "date-fns"
import {
  fetchPayrolls,
  fetchPayRates,
  finalizePayroll,
  generatePayrollDrafts,
  refreshPayrollItems,
} from "@/services/hris.service.ts"
import type {
  GeneratePayrollRequest,
  PayRate,
  PayRateIndex,
  PayRateRole,
  Payroll as PayrollRecord,
  PayrollIndex,
} from "@/types/hris.type.ts"
import { formatWeekRange, getWeekStart } from "@/lib/week.ts"
import type { AxiosError } from "axios"
import { toast } from "sonner"
import { cn } from "@/lib/utils"
import PayRatesTable from "@/components/hris/PayRatesTable.tsx"
import PayRateDialog from "@/components/hris/PayRateDialog.tsx"
import PayrollTable from "@/components/hris/PayrollTable.tsx"
import PayrollAdjustmentDialog from "@/components/hris/PayrollAdjustmentDialog.tsx"
import PaymentDialog from "@/components/hris/PaymentDialog.tsx"

interface PayrollPageData {
  payRates: PayRateIndex
  payroll: PayrollIndex | null
  roleId: number | null
  weekStart: string | null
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
export const payrollLoader = async ({ request }: LoaderFunctionArgs) => {
  try {
    const url = new URL(request.url)
    const tab = url.searchParams.get("tab") ?? "management"

    const payRatesResponse = await fetchPayRates()
    const payRates = payRatesResponse.data as PayRateIndex

    if (tab !== "management") {
      return {
        payRates,
        payroll: null,
        roleId: null,
        weekStart: null,
      }
    }

    const roleIdParam = url.searchParams.get("role_id")
    const roleId = roleIdParam
      ? Number(roleIdParam)
      : (payRates.roles[0]?.id ?? null)
    const weekStart =
      url.searchParams.get("week_start") ?? getWeekStart(new Date())

    const payrollResponse = await fetchPayrolls({
      role_id: roleId ?? undefined,
      week_start: weekStart,
    })

    return {
      payRates,
      payroll: payrollResponse.data as PayrollIndex,
      roleId,
      weekStart,
    }
  } catch (error) {
    console.error(error as AxiosError)
    return null
  }
}

const Payroll = () => {
  const data = useLoaderData<PayrollPageData | null>()
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const revalidator = useRevalidator()

  const payRates = data?.payRates?.pay_rates ?? []
  const roles = data?.payRates?.roles ?? []

  const tab = searchParams.get("tab") ?? "management"

  // ─── Pay rates section state ───
  const [selectedRateTab, setSelectedRateTab] = useState<string>("")
  const [openRateDialog, setOpenRateDialog] = useState<boolean>(false)
  const [editingRate, setEditingRate] = useState<PayRate | null>(null)
  const [rateDialogRole, setRateDialogRole] = useState<PayRateRole | null>(null)

  // ─── Payroll management state ───
  const payroll = data?.payroll ?? null
  const managementRoles = payroll?.roles ?? roles
  const payrolls = payroll?.payrolls ?? []
  const period = payroll?.period ?? null
  const selectedRoleId =
    data?.roleId && managementRoles.some((role) => role.id === data.roleId)
      ? data.roleId
      : (managementRoles[0]?.id ?? null)
  const weekStart = data?.weekStart ?? null

  // The weekly period is shared across roles, so the toolbar action is decided by
  // whether THIS role already has payrolls for the selected week:
  //   • none yet        → Generate Drafts (creates the role's drafts)
  //   • already drafted → Refresh (re-scans the week's finished tasks)
  // A closed period is settled, so it offers neither action.
  const hasPayrolls = payrolls.length > 0
  const periodClosed = period?.status === "closed"

  const [weekPickerOpen, setWeekPickerOpen] = useState<boolean>(false)
  const [generating, setGenerating] = useState<boolean>(false)
  const [finalizingId, setFinalizingId] = useState<string | null>(null)
  const [openAdjustment, setOpenAdjustment] = useState<boolean>(false)
  const [adjustmentKind, setAdjustmentKind] = useState<"deduction" | "bonus">(
    "deduction"
  )
  const [editingPayroll, setEditingPayroll] = useState<PayrollRecord | null>(
    null
  )
  const [confirmFinalize, setConfirmFinalize] = useState<PayrollRecord | null>(
    null
  )
  const [openPayment, setOpenPayment] = useState<boolean>(false)
  const [payingPayroll, setPayingPayroll] = useState<PayrollRecord | null>(null)

  // The dialog seeds its list from the payroll it is handed, so always hand it
  // the version from the revalidated list rather than the stale snapshot the
  // click captured.
  const editingPayrollFresh = editingPayroll
    ? (payrolls.find((record) => record.id === editingPayroll.id) ??
      editingPayroll)
    : null

  const activeRateTab = selectedRateTab || String(roles[0]?.id ?? "")

  const ratesForRole = (roleId: number) =>
    payRates.filter((payRate) => payRate.role_id === roleId)

  // ─── Pay rates section handlers ───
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

  // ─── Navigation (URL is the state) ───
  const navigateWith = (updates: Record<string, string | null>) => {
    const params = new URLSearchParams(searchParams)

    Object.entries(updates).forEach(([key, value]) => {
      if (value === null) params.delete(key)
      else params.set(key, value)
    })

    navigate(`?${params.toString()}`)
  }

  const handleTabChange = (value: string) => {
    if (value === "rates") {
      const params = new URLSearchParams(searchParams)
      params.set("tab", "rates")
      navigate(`?${params.toString()}`, { replace: true })
      return
    }

    // Payroll Management is the default tab; seed it with defaults on entry.
    const params = new URLSearchParams(searchParams)
    params.delete("tab")
    if (!params.get("role_id") && managementRoles[0]) {
      params.set("role_id", String(managementRoles[0].id))
    }
    if (!params.get("week_start")) {
      params.set("week_start", getWeekStart(new Date()))
    }
    navigate(`?${params.toString()}`, { replace: true })
  }

  const handlePayrollRoleChange = (value: string) => {
    navigateWith({ role_id: value })
  }

  const handleWeekChange = (date: Date | undefined) => {
    if (!date || selectedRoleId === null) return

    setWeekPickerOpen(false)
    navigateWith({
      role_id: String(selectedRoleId),
      week_start: getWeekStart(date),
    })
  }

  const runPayrollAction = async (
    action: (
      payload: GeneratePayrollRequest
    ) => Promise<{ message?: string } | undefined>
  ) => {
    if (selectedRoleId === null || !weekStart) return

    setGenerating(true)

    try {
      const response = await action({
        role_id: selectedRoleId,
        week_start: weekStart,
      })

      toast.success(response?.message)
      revalidator.revalidate()
    } catch (error) {
      toast.error(resolveErrorMessage(error, "Something went wrong"))
    } finally {
      setGenerating(false)
    }
  }

  const handleGenerate = () => runPayrollAction(generatePayrollDrafts)

  const handleRefresh = () => runPayrollAction(refreshPayrollItems)

  const handleFinalize = async (target: PayrollRecord) => {
    setFinalizingId(target.id)

    try {
      const response = await finalizePayroll(target.id)
      toast.success(response?.message)
      revalidator.revalidate()
    } catch (error) {
      toast.error(resolveErrorMessage(error, "Something went wrong"))
    } finally {
      setFinalizingId(null)
      setConfirmFinalize(null)
    }
  }

  const confirmName = confirmFinalize
    ? `${confirmFinalize.employee?.f_name ?? ""} ${confirmFinalize.employee?.l_name ?? ""}`.trim()
    : ""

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
            Task-based Payroll
          </Badge>

          <div>
            <p className="text-xs font-medium tracking-[0.2em] text-muted-foreground uppercase">
              Human Resources
            </p>
            <h1 className="mt-1 flex items-center gap-3 text-3xl font-semibold tracking-tight sm:text-4xl">
              <ReceiptText className="h-7 w-7 text-primary sm:h-8 sm:w-8" />
              Task-based Payroll
            </h1>
          </div>

          <p className="max-w-xl text-sm text-muted-foreground">
            Set the task-based day and night rates for drivers, carpenters,
            painters, and designers, then generate and finalize their weekly
            payrolls.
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

      <Tabs
        value={tab}
        onValueChange={(value) => handleTabChange(String(value))}
      >
        <TabsList>
          <TabsTrigger value="management">Payroll Management</TabsTrigger>
          <TabsTrigger value="rates">Pay Rates</TabsTrigger>
        </TabsList>

        {/* ─── Pay Rates tab ─── */}
        <TabsContent value="rates" className="mt-4">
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
            <Tabs
              value={activeRateTab}
              onValueChange={(value) => setSelectedRateTab(String(value))}
            >
              <TabsList className="w-full sm:w-fit">
                {roles.map((role) => (
                  <TabsTrigger key={role.id} value={String(role.id)}>
                    {role.display_name}
                  </TabsTrigger>
                ))}
              </TabsList>

              {roles.map((role) => (
                <TabsContent
                  key={role.id}
                  value={String(role.id)}
                  className="mt-2"
                >
                  <PayRatesTable
                    payRates={ratesForRole(role.id)}
                    roleLabel={role.display_name}
                    onCreate={() => handleCreateRate(role)}
                    onEdit={(payRate) => handleEditRate(role, payRate)}
                  />
                </TabsContent>
              ))}
            </Tabs>
          )}
        </TabsContent>

        {/* ─── Payroll Management tab ─── */}
        <TabsContent value="management" className="mt-4">
          {managementRoles.length === 0 ? (
            <div className="rounded-xl border bg-card px-6 py-16 text-center shadow-sm">
              <h3 className="mb-1 text-base font-semibold text-foreground">
                No Payable Roles Found
              </h3>
              <p className="text-sm text-muted-foreground">
                Weekly payroll is available for drivers, carpenters, painters,
                and designers.
              </p>
            </div>
          ) : (
            <Tabs
              value={String(selectedRoleId ?? "")}
              onValueChange={(value) => handlePayrollRoleChange(String(value))}
            >
              <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <TabsList className="w-full sm:w-fit">
                  {managementRoles.map((role) => (
                    <TabsTrigger key={role.id} value={String(role.id)}>
                      {role.display_name}
                    </TabsTrigger>
                  ))}
                </TabsList>

                <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                  {/* Week selector */}
                  <Popover
                    open={weekPickerOpen}
                    onOpenChange={setWeekPickerOpen}
                  >
                    <PopoverTrigger
                      render={
                        <Button
                          variant="outline"
                          className="cursor-pointer justify-start font-normal"
                        >
                          <CalendarDays className="mr-2 h-4 w-4" />
                          {weekStart
                            ? `Week of ${formatWeekRange(weekStart)}`
                            : "Select week"}
                        </Button>
                      }
                    />
                    <PopoverContent className="w-auto p-0" align="end">
                      <Calendar
                        mode="single"
                        selected={weekStart ? parseISO(weekStart) : undefined}
                        onSelect={handleWeekChange}
                      />
                    </PopoverContent>
                  </Popover>

                  {!periodClosed && (
                    <Button
                      className="cursor-pointer shadow-sm"
                      disabled={
                        generating || selectedRoleId === null || !weekStart
                      }
                      onClick={hasPayrolls ? handleRefresh : handleGenerate}
                    >
                      {generating ? (
                        <Spinner className="mr-2 spin-in" />
                      ) : hasPayrolls ? (
                        <RefreshCw className="mr-1.5 h-4 w-4" />
                      ) : (
                        <Sparkles className="mr-1.5 h-4 w-4" />
                      )}
                      {hasPayrolls ? "Refresh" : "Generate Drafts"}
                    </Button>
                  )}
                </div>
              </div>

              <TabsContent
                value={String(selectedRoleId ?? "")}
                className="mt-0"
              >
                <PayrollTable
                  payrolls={payrolls}
                  period={period}
                  finalizingId={finalizingId}
                  onView={(target) => navigate(`${target.id}`)}
                  onEditDeductions={(target) => {
                    setEditingPayroll(target)
                    setAdjustmentKind("deduction")
                    setOpenAdjustment(true)
                  }}
                  onEditBonuses={(target) => {
                    setEditingPayroll(target)
                    setAdjustmentKind("bonus")
                    setOpenAdjustment(true)
                  }}
                  onFinalize={(target) => setConfirmFinalize(target)}
                  onPay={(target) => {
                    setPayingPayroll(target)
                    setOpenPayment(true)
                  }}
                />
              </TabsContent>
            </Tabs>
          )}
        </TabsContent>
      </Tabs>

      <PayRateDialog
        key={
          editingRate ? editingRate.id : `new-${rateDialogRole?.id ?? "none"}`
        }
        open={openRateDialog}
        setOpen={setOpenRateDialog}
        role={rateDialogRole}
        payRate={editingRate}
      />

      <PayrollAdjustmentDialog
        key={
          editingPayrollFresh
            ? `${editingPayrollFresh.id}-${adjustmentKind}`
            : `new-adjustment-${adjustmentKind}`
        }
        open={openAdjustment}
        setOpen={setOpenAdjustment}
        payroll={editingPayrollFresh}
        kind={adjustmentKind}
        onSuccess={() => revalidator.revalidate()}
      />

      <PaymentDialog
        key={payingPayroll ? payingPayroll.id : "new-payment"}
        open={openPayment}
        setOpen={setOpenPayment}
        payroll={payingPayroll}
        onSuccess={() => revalidator.revalidate()}
      />

      <AlertDialog
        open={confirmFinalize !== null}
        onOpenChange={(open) => {
          if (!open) setConfirmFinalize(null)
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Finalize this payroll?</AlertDialogTitle>
            <AlertDialogDescription>
              {confirmName
                ? `${confirmName}'s payroll will be locked and can no longer be edited.`
                : "This payroll will be locked and can no longer be edited."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="cursor-pointer">
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              className="cursor-pointer"
              disabled={finalizingId !== null}
              onClick={() => confirmFinalize && handleFinalize(confirmFinalize)}
            >
              {finalizingId !== null ? "Finalizing…" : "Finalize"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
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

export default Payroll
