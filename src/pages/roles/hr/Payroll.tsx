import { useState } from "react"
import {
  useLoaderData,
  useNavigate,
  useRevalidator,
  useSearchParams,
  type LoaderFunctionArgs,
} from "react-router-dom"
import { Badge } from "@/components/ui/badge.tsx"
import { Button } from "@/components/ui/button.tsx"
import { Input } from "@/components/ui/input.tsx"
import { Label } from "@/components/ui/label.tsx"
import { Spinner } from "@/components/ui/spinner.tsx"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs.tsx"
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
import { ReceiptText, Sparkles, RefreshCw } from "lucide-react"
import {
  fetchPayslips,
  fetchPayRates,
  finalizePayslip,
  generatePayslipDrafts,
  refreshPayslipItems,
  markPayslipPaid,
  downloadPayslipPdf,
} from "@/services/hris.service.ts"
import type {
  GeneratePayrollRequest,
  PayRateIndex,
  Payslip as PayslipRecord,
  PayslipIndex,
} from "@/types/hris.type.ts"
import { getWeekEnd, getNextDay } from "@/lib/week.ts"
import type { AxiosError } from "axios"
import { toast } from "sonner"
import PayrollTable from "@/components/hris/PayrollTable.tsx"
import PayrollAdjustmentDialog from "@/components/hris/PayrollAdjustmentDialog.tsx"

interface PayrollPageData {
  payRates: PayRateIndex
  payslipIndex: PayslipIndex | null
  roleId: number | null
  startDate: string | null
  endDate: string | null
}

/** Local (not UTC) YYYY-MM-DD, matching what <input type="date"> expects. */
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
export const payrollLoader = async ({ request }: LoaderFunctionArgs) => {
  try {
    const url = new URL(request.url)

    const payRatesResponse = await fetchPayRates()
    const payRates = payRatesResponse.data as PayRateIndex

    const roleIdParam = url.searchParams.get("role_id")
    const roleId = roleIdParam
      ? Number(roleIdParam)
      : (payRates.roles[0]?.id ?? null)

    // The range only counts as picked when both ends are in the URL — a
    // partial selection falls through to the defaults below.
    const pickedStart = url.searchParams.get("start_date")
    const pickedEnd = url.searchParams.get("end_date")
    const pickedRange =
      pickedStart && pickedEnd ? { start: pickedStart, end: pickedEnd } : null

    // Each role runs its own period; without a picked range the request goes
    // out date-less so the role's period history can seed the defaults.
    const payslipResponse = await fetchPayslips({
      role_id: roleId ?? undefined,
      start_date: pickedRange?.start,
      end_date: pickedRange?.end,
    })
    const payslipIndex = payslipResponse.data as PayslipIndex

    // A fresh selection continues where the role's periods left off: the day
    // after its latest span (or today when it has none), a week long.
    const latestPeriodEnd = payslipIndex.periods.reduce<string | null>(
      (latest, payrollPeriod) =>
        latest === null || payrollPeriod.end_date > latest
          ? payrollPeriod.end_date
          : latest,
      null
    )
    const startDate =
      pickedRange?.start ??
      (latestPeriodEnd
        ? getNextDay(latestPeriodEnd)
        : formatDateInput(new Date()))
    const endDate = pickedRange?.end ?? getWeekEnd(startDate)

    return {
      payRates,
      payslipIndex,
      roleId,
      startDate,
      endDate,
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

  const payslipIndex = data?.payslipIndex ?? null
  const managementRoles = payslipIndex?.roles ?? roles
  const payslips = payslipIndex?.payslips ?? []
  const period = payslipIndex?.period ?? null
  const selectedRoleId =
    data?.roleId && managementRoles.some((role) => role.id === data.roleId)
      ? data.roleId
      : (managementRoles[0]?.id ?? null)
  const startDate = data?.startDate ?? null
  const endDate = data?.endDate ?? null

  // Periods belong to a single role, so the toolbar action is decided by
  // whether THIS role already has payslips for the selected range:
  //   • none yet        → Generate Drafts (creates the role's period + drafts)
  //   • already drafted → Refresh (re-scans the period's finished tasks)
  // A closed period is settled, so it offers neither action.
  const hasPayslips = payslips.length > 0
  const periodClosed = period?.status === "closed"

  // Drafts can only be priced from a pay rate, so generating is only offered
  // when one of the role's pay rates covers the selected from/to range — the
  // button makes way for a hint otherwise.
  const hasRates =
    selectedRoleId !== null &&
    startDate !== null &&
    endDate !== null &&
    payRates.some(
      (payRate) =>
        payRate.role_id === selectedRoleId &&
        payRate.effective_from <= startDate &&
        (payRate.effective_to == null || payRate.effective_to >= endDate)
    )

  const [generating, setGenerating] = useState<boolean>(false)
  const [finalizingId, setFinalizingId] = useState<string | null>(null)
  const [downloadingId, setDownloadingId] = useState<string | null>(null)
  const [openAdjustment, setOpenAdjustment] = useState<boolean>(false)
  const [editingPayslip, setEditingPayslip] = useState<PayslipRecord | null>(
    null
  )
  const [confirmFinalize, setConfirmFinalize] = useState<PayslipRecord | null>(
    null
  )
  const [confirmMarkPaid, setConfirmMarkPaid] = useState<PayslipRecord | null>(
    null
  )
  const [markingId, setMarkingId] = useState<string | null>(null)
  const [paidDate, setPaidDate] = useState<string>(() =>
    formatDateInput(new Date())
  )

  // The dialog seeds its list from the payslip it is handed, so always hand it
  // the version from the revalidated list rather than the stale snapshot the
  // click captured.
  const editingPayslipFresh = editingPayslip
    ? (payslips.find((record) => record.id === editingPayslip.id) ??
      editingPayslip)
    : null

  // ─── Navigation (URL is the state) ───
  const navigateWith = (updates: Record<string, string | null>) => {
    const params = new URLSearchParams(searchParams)

    Object.entries(updates).forEach(([key, value]) => {
      if (value === null) params.delete(key)
      else params.set(key, value)
    })

    navigate(`?${params.toString()}`)
  }

  const handlePayrollRoleChange = (value: string) => {
    navigateWith({ role_id: value })
  }

  // Picking a From date seeds a fresh week-long period (To = From + 6 days).
  const handleStartChange = (value: string) => {
    if (!value || selectedRoleId === null) return

    navigateWith({
      role_id: String(selectedRoleId),
      start_date: value,
      end_date: getWeekEnd(value),
    })
  }

  // The To date stays free to adjust, but never past an ordered range.
  const handleEndChange = (value: string) => {
    if (!value || selectedRoleId === null) return

    navigateWith({
      role_id: String(selectedRoleId),
      start_date: startDate && startDate <= value ? startDate : value,
      end_date: value,
    })
  }

  const runPayrollAction = async (
    action: (
      payload: GeneratePayrollRequest
    ) => Promise<{ message?: string } | undefined>,
    payload: GeneratePayrollRequest
  ) => {
    setGenerating(true)

    try {
      const response = await action(payload)

      toast.success(response?.message)

      // Pin the acted-on range in the URL so the reload stays on this batch
      // even once a new period shifts the default (day after the latest).
      const rangeAlreadyPinned =
        searchParams.get("start_date") === payload.start_date &&
        searchParams.get("end_date") === payload.end_date

      if (rangeAlreadyPinned) {
        revalidator.revalidate()
      } else {
        navigateWith({
          role_id: String(payload.role_id),
          start_date: payload.start_date,
          end_date: payload.end_date,
        })
      }
    } catch (error) {
      toast.error(resolveErrorMessage(error, "Something went wrong"))
    } finally {
      setGenerating(false)
    }
  }

  // Generating creates the role's period over the picked range…
  const handleGenerate = () => {
    if (selectedRoleId === null || !startDate || !endDate) return

    runPayrollAction(generatePayslipDrafts, {
      role_id: selectedRoleId,
      start_date: startDate,
      end_date: endDate,
    })
  }

  // …while refreshing re-scans the period on display, whose own dates are
  // the ones the backend already knows.
  const handleRefresh = () => {
    if (selectedRoleId === null || !startDate || !endDate) return

    runPayrollAction(refreshPayslipItems, {
      role_id: selectedRoleId,
      start_date: period?.start_date ?? startDate,
      end_date: period?.end_date ?? endDate,
    })
  }

  const handleFinalize = async (target: PayslipRecord) => {
    setFinalizingId(target.id)

    try {
      const response = await finalizePayslip(target.id)
      toast.success(response?.message)
      revalidator.revalidate()
    } catch (error) {
      toast.error(resolveErrorMessage(error, "Something went wrong"))
    } finally {
      setFinalizingId(null)
      setConfirmFinalize(null)
    }
  }

  const handleMarkPaid = async (target: PayslipRecord) => {
    setMarkingId(target.id)

    try {
      const response = await markPayslipPaid(target.id, paidDate || undefined)
      toast.success(response?.message)
      revalidator.revalidate()
    } catch (error) {
      toast.error(resolveErrorMessage(error, "Something went wrong"))
    } finally {
      setMarkingId(null)
      setConfirmMarkPaid(null)
    }
  }

  const handleDownload = async (target: PayslipRecord) => {
    setDownloadingId(target.id)

    try {
      await downloadPayslipPdf(target.id, target.payslip_number)
    } catch (error) {
      toast.error(resolveErrorMessage(error, "Failed to download payslip"))
    } finally {
      setDownloadingId(null)
    }
  }

  const markPaidName = confirmMarkPaid
    ? `${confirmMarkPaid.employee?.f_name ?? ""} ${confirmMarkPaid.employee?.l_name ?? ""}`.trim()
    : ""

  const confirmName = confirmFinalize
    ? `${confirmFinalize.employee?.f_name ?? ""} ${confirmFinalize.employee?.l_name ?? ""}`.trim()
    : ""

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
            Drafts · Finalize · Settle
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
            Generate, finalize, and settle payslips per role over any date range
            — each batch priced from the role's pay rates.
          </p>
        </div>
      </div>

      {managementRoles.length === 0 ? (
        <div className="rounded-xl border bg-card px-6 py-16 text-center shadow-sm">
          <h3 className="mb-1 text-base font-semibold text-foreground">
            No Payable Roles Found
          </h3>
          <p className="text-sm text-muted-foreground">
            Payroll is available for drivers, carpenters, painters, and
            designers.
          </p>
        </div>
      ) : (
        <>
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <Tabs
              value={String(selectedRoleId ?? "")}
              onValueChange={(value) => handlePayrollRoleChange(String(value))}
            >
              <TabsList className="w-full sm:w-fit">
                {managementRoles.map((role) => (
                  <TabsTrigger key={role.id} value={String(role.id)}>
                    {role.display_name}
                  </TabsTrigger>
                ))}
              </TabsList>
            </Tabs>

            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              {/* Period range picker — each role selects its own dates */}
              <div className="flex items-center gap-2">
                <div className="flex items-center gap-1.5">
                  <Label
                    htmlFor="payroll-start-date"
                    className="text-xs text-muted-foreground"
                  >
                    From
                  </Label>
                  <Input
                    id="payroll-start-date"
                    type="date"
                    className="w-[9.5rem] cursor-pointer"
                    value={startDate ?? ""}
                    disabled={selectedRoleId === null}
                    onChange={(event) => handleStartChange(event.target.value)}
                  />
                </div>
                <div className="flex items-center gap-1.5">
                  <Label
                    htmlFor="payroll-end-date"
                    className="text-xs text-muted-foreground"
                  >
                    To
                  </Label>
                  <Input
                    id="payroll-end-date"
                    type="date"
                    className="w-[9.5rem] cursor-pointer"
                    value={endDate ?? ""}
                    disabled={selectedRoleId === null}
                    onChange={(event) => handleEndChange(event.target.value)}
                  />
                </div>
              </div>

              {!periodClosed && !hasRates && (
                <p className="text-xs text-muted-foreground">
                  Add or adjust a pay rate covering the selected dates for this
                  role.
                </p>
              )}

              {!periodClosed && hasRates && (
                <Button
                  className="cursor-pointer shadow-sm"
                  disabled={
                    generating ||
                    selectedRoleId === null ||
                    !startDate ||
                    !endDate
                  }
                  onClick={hasPayslips ? handleRefresh : handleGenerate}
                >
                  {generating ? (
                    <Spinner className="mr-2 spin-in" />
                  ) : hasPayslips ? (
                    <RefreshCw className="mr-1.5 h-4 w-4" />
                  ) : (
                    <Sparkles className="mr-1.5 h-4 w-4" />
                  )}
                  {hasPayslips ? "Refresh" : "Generate Drafts"}
                </Button>
              )}
            </div>
          </div>

          <PayrollTable
            payslips={payslips}
            period={period}
            finalizingId={finalizingId}
            downloadingId={downloadingId}
            onView={(target) => navigate(`${target.id}`)}
            onEditDeductions={(target) => {
              setEditingPayslip(target)
              setOpenAdjustment(true)
            }}
            onFinalize={(target) => setConfirmFinalize(target)}
            onMarkPaid={(target) => {
              setPaidDate(formatDateInput(new Date()))
              setConfirmMarkPaid(target)
            }}
            onDownload={handleDownload}
          />
        </>
      )}

      <PayrollAdjustmentDialog
        key={editingPayslipFresh ? editingPayslipFresh.id : "new-deduction"}
        open={openAdjustment}
        setOpen={setOpenAdjustment}
        payslip={editingPayslipFresh}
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
            <AlertDialogTitle>Finalize this payslip?</AlertDialogTitle>
            <AlertDialogDescription>
              {confirmName
                ? `${confirmName}'s payslip will be locked, assigned a payslip number and acknowledgement number, and can no longer be edited.`
                : "This payslip will be locked, assigned a payslip number and acknowledgement number, and can no longer be edited."}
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

      <AlertDialog
        open={confirmMarkPaid !== null}
        onOpenChange={(open) => {
          if (!open) setConfirmMarkPaid(null)
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Mark this payslip as paid?</AlertDialogTitle>
            <AlertDialogDescription>
              {markPaidName
                ? `${markPaidName}'s payslip will be settled and recorded as paid on the date below.`
                : "This payslip will be settled and recorded as paid on the date below."}
            </AlertDialogDescription>
          </AlertDialogHeader>

          <div className="space-y-2">
            <Label htmlFor="payroll-date-paid">Date paid</Label>
            <Input
              id="payroll-date-paid"
              type="date"
              value={paidDate}
              disabled={markingId !== null}
              onChange={(event) => setPaidDate(event.target.value)}
            />
          </div>

          <AlertDialogFooter>
            <AlertDialogCancel className="cursor-pointer">
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              className="cursor-pointer"
              disabled={markingId !== null}
              onClick={() => confirmMarkPaid && handleMarkPaid(confirmMarkPaid)}
            >
              {markingId !== null ? "Marking…" : "Mark as Paid"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

export default Payroll
