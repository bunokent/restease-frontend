import { useState } from "react"
import {
  useLoaderData,
  useNavigate,
  useRevalidator,
  type LoaderFunctionArgs,
} from "react-router-dom"
import { Badge } from "@/components/ui/badge.tsx"
import { Button } from "@/components/ui/button.tsx"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card.tsx"
import { Input } from "@/components/ui/input.tsx"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select.tsx"
import { Spinner } from "@/components/ui/spinner.tsx"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table.tsx"
import { useGoBack } from "@/hooks/useGoBack.ts"
import { formatPeriodRange } from "@/lib/week.ts"
import { cn } from "@/lib/utils"
import {
  fetchPayrollPeriod,
  finalizeAllPayslips,
  finalizePayslip,
  unfinalizePayslip,
  markPayslipReceived,
  syncPayroll,
  downloadPayslipPdf,
  updatePayrollPeriod,
  closePayrollPeriod,
} from "@/services/hris.service.ts"
import type {
  PayrollPeriodDetails as PayrollPeriodDetailsData,
  Payslip,
} from "@/types/hris.type.ts"
import type { AxiosError } from "axios"
import { toast } from "sonner"
import {
  AlertTriangle,
  ArrowLeftIcon,
  BadgeCheck,
  Banknote,
  CalendarDays,
  Clock,
  Download,
  Edit,
  Eye,
  FileText,
  Lock,
  PencilLine,
  ReceiptText,
  RefreshCw,
  Search,
  Send,
  Unlock,
  User,
  Wallet,
  X,
} from "lucide-react"
import PayrollAdjustmentDialog from "@/components/hris/PayrollAdjustmentDialog.tsx"
import PayrollDisbursementDialog from "@/components/hris/PayrollDisbursementDialog.tsx"
import PayrollDisbursementTable from "@/components/hris/PayrollDisbursementTable.tsx"
import HrCashDisbursementViewDialog from "@/components/requisition/cash/hr/HrCashDisbursementViewDialog.tsx"
import HrCashDisbursementResubmitDialog from "@/components/requisition/cash/hr/HrCashDisbursementResubmitDialog.tsx"
import { cashStatusStyle } from "@/components/requisition/cash/constants"
import { useAuth } from "@/contexts/AuthContext"
import type { CashDisbursementRequest } from "@/types/requisition.type.ts"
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
import { Label } from "@/components/ui/label.tsx"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog.tsx"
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

const formatPeso = (value: string | number) =>
  `₱${Number(value).toLocaleString("en-PH", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`

const statusStyle = (status: string) => {
  if (status === "received") return "bg-green-500/10 text-green-700 ring-green-500/20 dark:text-green-400"
  if (status === "finalized") return "bg-blue-500/10 text-blue-700 ring-blue-500/20 dark:text-blue-400"
  if (status === "draft") return "bg-amber-500/10 text-amber-700 ring-amber-500/20 dark:text-amber-400"
  return "bg-muted text-muted-foreground ring-border"
}

const statusLabel = (status: string) => {
  if (status === "received") return "Received"
  if (status === "finalized") return "Finalized"
  if (status === "draft") return "Draft"
  return status
}

const renderStatusIcon = (status: string) => {
  if (status === "received") return <BadgeCheck className="h-3 w-3" />
  if (status === "draft") return <PencilLine className="h-3 w-3" />
  return <Lock className="h-3 w-3" />
}

// The payroll roles, in the order they are listed in the period details table.
const PAYROLL_ROLE_ORDER = ["carpenter", "painter", "driver", "designer"]

const roleSortIndex = (roleName?: string | null) => {
  const index = PAYROLL_ROLE_ORDER.indexOf((roleName ?? "").toLowerCase())

  return index === -1 ? PAYROLL_ROLE_ORDER.length : index
}

/**
 * The role names as a readable list — "Driver and Painter".
 */
const joinRoleNames = (names: string[]) => {
  if (names.length === 0) return ""
  if (names.length === 1) return names[0]

  return `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`
}

// Roles offered in the payslip table's role filter, defaulting to "All".
const ROLE_FILTERS = [
  { value: "carpenter", label: "Carpenter" },
  { value: "painter", label: "Painter" },
  { value: "driver", label: "Driver" },
  { value: "designer", label: "Designer" },
]

// eslint-disable-next-line react-refresh/only-export-components
export const payrollPeriodDetailsLoader = async ({
  params,
  request,
}: LoaderFunctionArgs) => {
  try {
    const id = params.id ?? ""
    const url = new URL(request.url)
    const page = url.searchParams.get("page") ?? "1"

    const response = await fetchPayrollPeriod(id, { page })
    return response.data as PayrollPeriodDetailsData
  } catch (error) {
    console.error(error as AxiosError)
    return null
  }
}

const PayrollPeriodDetails = () => {
  const data = useLoaderData<PayrollPeriodDetailsData | null>()
  const navigate = useNavigate()
  const back = useGoBack()
  const revalidator = useRevalidator()
  const { user } = useAuth()
  const roleBase = user?.active_role === "admin" ? "/admin" : "/hr"

  const [syncing, setSyncing] = useState(false)
  const [searchInput, setSearchInput] = useState("")
  const [roleFilter, setRoleFilter] = useState("all")
  const [finalizingId, setFinalizingId] = useState<string | null>(null)
  const [unfinalizingId, setUnfinalizingId] = useState<string | null>(null)
  const [confirmUnfinalize, setConfirmUnfinalize] = useState<Payslip | null>(null)
  const [downloadingId, setDownloadingId] = useState<string | null>(null)
  const [openAdjustment, setOpenAdjustment] = useState(false)
  const [editingPayslip, setEditingPayslip] = useState<Payslip | null>(null)
  const [confirmFinalize, setConfirmFinalize] = useState<Payslip | null>(null)
  const [finalizingAll, setFinalizingAll] = useState(false)
  const [confirmMarkReceived, setConfirmMarkReceived] = useState<Payslip | null>(null)
  const [markingId, setMarkingId] = useState<string | null>(null)
  const [receivedDate, setReceivedDate] = useState<string>(() => formatDateInput(new Date()))
  const [openUpdatePeriod, setOpenUpdatePeriod] = useState(false)
  const [updateStartDate, setUpdateStartDate] = useState<string>("")
  const [updateEndDate, setUpdateEndDate] = useState<string>("")
  const [updatingPeriod, setUpdatingPeriod] = useState(false)
  const [openDisbursement, setOpenDisbursement] = useState(false)
  const [viewDisbursement, setViewDisbursement] =
    useState<CashDisbursementRequest | null>(null)
  const [editDisbursement, setEditDisbursement] =
    useState<CashDisbursementRequest | null>(null)
  const [openEditDisbursement, setOpenEditDisbursement] = useState(false)
  const [confirmClose, setConfirmClose] = useState(false)
  const [closing, setClosing] = useState(false)

  if (!data?.period) {
    return (
      <div className="p-5">
        <Button
          size="icon"
          className="mb-2 flex w-fit cursor-pointer gap-2 p-2 hover:border hover:border-border hover:bg-background hover:text-accent-foreground"
          onClick={back}
        >
          <ArrowLeftIcon className="h-5 w-5" />
          Return
        </Button>
        <div className="mt-55 flex min-h-screen flex-col items-center">
          <FileText className="size-8" />
          <p className="mt-5 text-2xl font-bold">Payroll period not found</p>
        </div>
      </div>
    )
  }

  const period = data.period
  const isClosed = period.status === "closed"

  // Every role's payslips live in one table, grouped by role.
  const payslips = [...(data.payslips ?? [])].sort(
    (a, b) =>
      roleSortIndex(a.role?.name ?? a.role?.display_name) -
      roleSortIndex(b.role?.name ?? b.role?.display_name)
  )

  // A period can only be closed once every payslip has been received. Voided
  // payslips are ignored since they no longer represent an obligation.
  const unsettledPayslips = payslips.filter(
    (payslip) => payslip.status !== "received" && payslip.status !== "void"
  )
  const canClosePeriod = unsettledPayslips.length === 0

  // Roles with no active pay rate for this period produce no payslip.
  const rolesWithoutPayRate = [...(data.roles_without_pay_rate ?? [])].sort(
    (a, b) => roleSortIndex(a.name) - roleSortIndex(b.name)
  )
  const rolesWithoutPayRateNames = joinRoleNames(
    rolesWithoutPayRate.map((role) => role.display_name)
  )

  const totalGross = payslips.reduce((sum, p) => sum + Number(p.gross_amount), 0)
  const totalNet = payslips.reduce((sum, p) => sum + Number(p.net_amount), 0)

  // A cash disbursement can be requested once every obligation (non-void)
  // payslip is finalized and no active request has been raised yet.
  const disbursement = data.disbursement_request ?? null
  const nonVoidPayslips = payslips.filter((payslip) => payslip.status !== "void")
  // A received payslip is already locked, so "all finalized" also covers fully
  // settled periods.
  const allFinalized =
    nonVoidPayslips.length > 0 &&
    nonVoidPayslips.every(
      (payslip) =>
        payslip.status === "finalized" || payslip.status === "received"
    )
  const canRequestDisbursement = !isClosed && allFinalized && !disbursement
  const disbursementStatus = disbursement
    ? cashStatusStyle(disbursement.status, "disbursement")
    : null
  // Payslips may only be marked received once the period's cash is actually
  // disbursed (the admin releases the funds).
  const disbursementDisbursed = !!disbursement?.disbursed_at
  // Only drafts can be finalized; received/finalized payslips must not be
  // re-processed (and keep the button hidden once everything is locked).
  const payslipsToFinalize = nonVoidPayslips.filter(
    (payslip) => payslip.status === "draft"
  )

  // Client-side search + role filter for the payslips table — kept local so
  // narrowing the list never refetches the period.
  const normalizedSearch = searchInput.trim().toLowerCase()
  const filteredPayslips = payslips.filter((payslip) => {
    if (roleFilter !== "all" && (payslip.role?.name ?? "") !== roleFilter) {
      return false
    }

    if (!normalizedSearch) return true

    const first = (payslip.employee?.f_name ?? "").toLowerCase()
    const last = (payslip.employee?.l_name ?? "").toLowerCase()

    return (
      first.includes(normalizedSearch) ||
      last.includes(normalizedSearch) ||
      `${first} ${last}`.includes(normalizedSearch)
    )
  })

  const handleSync = async () => {
    if (isClosed) return
    setSyncing(true)
    try {
      const response = await syncPayroll(period.id)
      toast.success(response?.message || "Payslips synced")
      revalidator.revalidate()
    } catch (error) {
      toast.error(resolveErrorMessage(error, "Failed to sync"))
    } finally {
      setSyncing(false)
    }
  }

  const handleUnfinalize = async (target: Payslip) => {
    setUnfinalizingId(target.id)
    try {
      const response = await unfinalizePayslip(target.id)
      toast.success(response?.message)
      revalidator.revalidate()
    } catch (error) {
      toast.error(resolveErrorMessage(error, "Failed to unlock payslip"))
    } finally {
      setUnfinalizingId(null)
      setConfirmUnfinalize(null)
    }
  }

  const handleUpdatePeriod = async () => {
    if (!updateStartDate || !updateEndDate) {
      toast.error("Please select a date range")
      return
    }
    setUpdatingPeriod(true)
    try {
      await updatePayrollPeriod(period.id, {
        start_date: updateStartDate,
        end_date: updateEndDate,
      })
      toast.success("Payroll period updated")
      setOpenUpdatePeriod(false)
      revalidator.revalidate()
    } catch (error) {
      toast.error(resolveErrorMessage(error, "Failed to update period"))
    } finally {
      setUpdatingPeriod(false)
    }
  }

  const handleClosePeriod = async () => {
    const hasUnsettled = (data?.payslips ?? []).some(
      (payslip) => payslip.status !== "received" && payslip.status !== "void"
    )

    if (hasUnsettled) {
      toast.error("All payslips must be received before closing this period")
      setConfirmClose(false)
      return
    }

    setClosing(true)
    try {
      await closePayrollPeriod(period.id)
      toast.success("Payroll period closed")
      setConfirmClose(false)
      revalidator.revalidate()
    } catch (error) {
      toast.error(resolveErrorMessage(error, "Failed to close period"))
    } finally {
      setClosing(false)
    }
  }

  const handleFinalizeAll = async () => {
    if (payslipsToFinalize.length === 0) return

    setFinalizingAll(true)
    try {
      const response = await finalizeAllPayslips(period.id)
      toast.success(response?.message ?? "All payslips finalized.")
      revalidator.revalidate()
    } catch (error) {
      toast.error(resolveErrorMessage(error, "Failed to finalize all payslips"))
      revalidator.revalidate()
    } finally {
      setFinalizingAll(false)
    }
  }

  const handleFinalize = async (target: Payslip) => {
    setFinalizingId(target.id)
    try {
      const response = await finalizePayslip(target.id)
      toast.success(response?.message)
      revalidator.revalidate()
    } catch (error) {
      toast.error(resolveErrorMessage(error, "Failed to finalize"))
    } finally {
      setFinalizingId(null)
      setConfirmFinalize(null)
    }
  }

  const handleMarkReceived = async (target: Payslip) => {
    setMarkingId(target.id)
    try {
      const response = await markPayslipReceived(
        target.id,
        receivedDate || undefined
      )
      toast.success(response?.message)
      revalidator.revalidate()
    } catch (error) {
      toast.error(resolveErrorMessage(error, "Failed to mark as received"))
    } finally {
      setMarkingId(null)
      setConfirmMarkReceived(null)
    }
  }

  const handleDownload = async (target: Payslip) => {
    setDownloadingId(target.id)
    try {
      await downloadPayslipPdf(target.id, target.payslip_number)
    } catch (error) {
      toast.error(resolveErrorMessage(error, "Failed to download"))
    } finally {
      setDownloadingId(null)
    }
  }

  const editingPayslipFresh = editingPayslip
    ? payslips.find((record) => record.id === editingPayslip.id) ?? editingPayslip
    : null

  return (
    <div className="container mx-auto max-w-6xl px-4 py-8">
      <Button
        size="icon"
        className="mb-2 flex w-fit cursor-pointer gap-2 p-2 hover:border hover:border-border hover:bg-background hover:text-accent-foreground"
        onClick={back}
      >
        <ArrowLeftIcon className="h-5 w-5" />
        Return
      </Button>

      <div className="relative mb-6 overflow-hidden rounded-2xl border bg-gradient-to-br from-muted/60 via-background to-background p-6 sm:p-8">
        <div
          aria-hidden
          className="pointer-events-none absolute -top-16 -right-16 h-48 w-48 rounded-full bg-primary opacity-20 blur-3xl"
        />

        <div className="relative flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="outline" className="gap-1.5 rounded-full text-xs font-medium">
                <ReceiptText className="h-3 w-3" />
                Payroll Period Details
              </Badge>
              <Badge
                variant="outline"
                className={cn(
                  "gap-1.5 rounded-full text-xs font-medium",
                  isClosed ? "bg-green-500/10 text-green-700 ring-green-500/20 dark:text-green-400" : "bg-amber-500/10 text-amber-700 ring-amber-500/20 dark:text-amber-400"
                )}
              >
                {isClosed ? <Lock className="h-3 w-3" /> : <Clock className="h-3 w-3" />}
                {isClosed ? "Closed" : "Open"}
              </Badge>
            </div>

            <div>
              <p className="text-xs font-medium tracking-[0.2em] text-muted-foreground uppercase">
                {period.role?.display_name ?? "Payroll"}
              </p>
              <h1 className="mt-1 flex items-center gap-3 text-3xl font-semibold tracking-tight sm:text-4xl">
                <CalendarDays className="h-7 w-7 text-primary sm:h-8 sm:w-8" />
                {formatPeriodRange(period.start_date, period.end_date)}
              </h1>
            </div>
          </div>

          {!isClosed && (
            <div className="flex flex-col items-end gap-2">
              {disbursementStatus && (
                <Badge
                  variant="outline"
                  className={cn(
                    "gap-1.5 rounded-full text-xs font-medium",
                    disbursementStatus.className
                  )}
                >
                  <Banknote className="h-3 w-3" />
                  Disbursement {disbursementStatus.label}
                </Badge>
              )}
              <div className="flex gap-2">
                {canRequestDisbursement && (
                  <Button
                    className="cursor-pointer"
                    onClick={() => setOpenDisbursement(true)}
                  >
                    <Send className="mr-2 h-4 w-4" />
                    Request Cash Disbursement
                  </Button>
                )}
                {payslipsToFinalize.length > 0 && (
                  <Button
                    variant="outline"
                    className="cursor-pointer"
                    disabled={finalizingAll}
                    onClick={handleFinalizeAll}
                  >
                    <Lock className="mr-2 h-4 w-4" />
                    {finalizingAll
                      ? "Finalizing…"
                      : `Finalize All (${payslipsToFinalize.length})`}
                  </Button>
                )}
                <Button
                  variant="outline"
                  className="cursor-pointer"
                  onClick={() => {
                    setUpdateStartDate(period.start_date)
                    setUpdateEndDate(period.end_date)
                    setOpenUpdatePeriod(true)
                  }}
                >
                  <Edit className="mr-2 h-4 w-4" />
                  Update Period
                </Button>
                <Button
                  variant="destructive"
                  className="cursor-pointer"
                  disabled={!canClosePeriod}
                  title={
                    canClosePeriod
                      ? undefined
                      : "All payslips must be received before closing this period"
                  }
                  onClick={() => setConfirmClose(true)}
                >
                  <Lock className="mr-2 h-4 w-4" />
                  Close Period
                </Button>
              </div>
              {!canClosePeriod && (
                <p className="text-right text-xs text-muted-foreground">
                  {unsettledPayslips.length}{" "}
                  {unsettledPayslips.length === 1
                    ? "payslip is"
                    : "payslips are"}{" "}
                  not yet received. All payslips must be received before closing
                  this period.
                </p>
              )}
              {!disbursement && !allFinalized && (
                <p className="text-right text-xs text-muted-foreground">
                  Finalize all payslips to request a cash disbursement for this
                  period.
                </p>
              )}
            </div>
          )}
        </div>

        <div className="relative mt-8 grid grid-cols-1 gap-px overflow-hidden rounded-xl border bg-border sm:grid-cols-3">
          <Stat label="Total Payslips" value={String(payslips.length)} icon={FileText} />
          <Stat label="Gross Total" value={formatPeso(totalGross)} icon={Wallet} />
          <Stat label="Net Total" value={formatPeso(totalNet)} icon={Banknote} valueClassName="text-primary" />
        </div>
      </div>

      {/* Filters live outside the table; the search sits inside it. */}
      <div className="mb-4 flex flex-wrap items-center justify-end gap-2">
        <Select
          value={roleFilter}
          onValueChange={(value) => setRoleFilter(value ?? "all")}
        >
          <SelectTrigger className="h-9 w-full cursor-pointer text-sm sm:w-[150px]">
            <SelectValue>
              {roleFilter === "all"
                ? "All Roles"
                : (ROLE_FILTERS.find((role) => role.value === roleFilter)
                    ?.label ?? "All Roles")}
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

        {!isClosed && !allFinalized && (
          <Button
            size="sm"
            className="cursor-pointer"
            disabled={syncing}
            onClick={handleSync}
          >
            {syncing ? (
              <Spinner className="mr-2" />
            ) : (
              <RefreshCw className="mr-2 h-4 w-4" />
            )}
            Sync
          </Button>
        )}
      </div>

      <Card className="gap-0 overflow-hidden py-0">
        <CardHeader className="flex flex-col gap-4 border-b px-6 pt-4 sm:flex-row sm:items-center sm:justify-between">
          <CardTitle className="flex items-center gap-2 text-base font-semibold">
            <ReceiptText className="h-4 w-4 text-primary" />
            Payslips
            <Badge variant="outline" className="rounded-full text-xs font-medium">
              {payslips.length}
            </Badge>
          </CardTitle>

          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Search employee name..."
              className="h-9 pr-9 pl-9"
            />
            {searchInput && (
              <button
                type="button"
                onClick={() => setSearchInput("")}
                className="absolute top-1/2 right-3 -translate-y-1/2 text-muted-foreground transition hover:text-foreground"
                aria-label="Clear search"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </CardHeader>

        <CardContent className="p-0">
          {rolesWithoutPayRate.length > 0 && (
            <div className="flex items-start gap-3 border-b bg-amber-500/5 px-6 py-3">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
              <p className="text-sm text-muted-foreground">
                <span className="font-medium text-foreground">Note:</span>{" "}
                {rolesWithoutPayRateNames} {rolesWithoutPayRate.length > 1 ? "don't" : "doesn't"} have an
                active pay rate for this period, so {rolesWithoutPayRate.length > 1 ? "they" : "it"} won&apos;t
                generate a payslip.
              </p>
            </div>
          )}
          {payslips.length === 0 ? (
            <div className="flex flex-col items-center gap-2 py-16 text-center text-muted-foreground">
              <ReceiptText className="h-12 w-12 opacity-30" />
              <p className="text-lg font-medium">No payslips in this period</p>
              <p className="text-sm">
                No payslip found. No active pay rate for a role or no tasks completed. Add an active pay rate
                and click Sync.
              </p>
            </div>
          ) : filteredPayslips.length === 0 ? (
            <div className="flex flex-col items-center gap-2 py-16 text-center text-muted-foreground">
              <Search className="h-12 w-12 opacity-30" />
              <p className="text-lg font-medium">No matching payslips</p>
              <p className="text-sm">
                No payslips match your search or role filter.
              </p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/50 hover:bg-muted/50">
                  <TableHead className="pl-6">Employee</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>Payslip #</TableHead>
                  <TableHead className="text-right">Gross</TableHead>
                  <TableHead className="text-right">Deductions</TableHead>
                  <TableHead className="text-right">Net</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="pr-6 text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredPayslips.map((payslip) => {
                  const isDraft = payslip.status === "draft"
                  const isFinalized = payslip.status === "finalized"
                  const isFinalizing = finalizingId === payslip.id
                  const isUnfinalizing = unfinalizingId === payslip.id
                  const isDownloading = downloadingId === payslip.id
                  const empName = payslip.employee
                    ? `${payslip.employee.f_name} ${payslip.employee.l_name}`.trim()
                    : "—"

                  return (
                    <TableRow key={payslip.id} className="hover:bg-muted/30">
                      <TableCell className="pl-6">
                        <div className="flex items-center gap-2">
                          <User className="h-4 w-4 text-muted-foreground" />
                          <span className="font-medium">{empName}</span>
                        </div>
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">{payslip.role?.display_name ?? "—"}</TableCell>
                      <TableCell className="font-mono text-xs">{payslip.payslip_number ?? "—"}</TableCell>
                      <TableCell className="text-right tabular-nums">{formatPeso(payslip.gross_amount)}</TableCell>
                      <TableCell className="text-right tabular-nums text-red-600 dark:text-red-400">
                        {Number(payslip.total_deductions) > 0 ? `−${formatPeso(payslip.total_deductions)}` : formatPeso(0)}
                      </TableCell>
                      <TableCell className="text-right font-semibold tabular-nums">{formatPeso(payslip.net_amount)}</TableCell>
                      <TableCell>
                        <Badge
                          variant="outline"
                          className={cn("gap-1.5 rounded-full text-xs font-medium", statusStyle(payslip.status))}
                        >
                          {renderStatusIcon(payslip.status)}
                          {statusLabel(payslip.status)}
                        </Badge>
                      </TableCell>
                      <TableCell className="pr-6">
                        <div className="flex items-center justify-end gap-1 whitespace-nowrap">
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

                          {isDraft && (
                            <>
                              <Button
                                size="icon"
                                variant="outline"
                                className="h-8 w-8 cursor-pointer"
                                title="Deductions"
                                onClick={() => {
                                  setEditingPayslip(payslip)
                                  setOpenAdjustment(true)
                                }}
                              >
                                <PencilLine className="h-4 w-4" />
                                <span className="sr-only">Deductions</span>
                              </Button>
                              <Button
                                size="icon"
                                className="h-8 w-8 cursor-pointer"
                                title="Finalize (lock)"
                                disabled={isFinalizing}
                                onClick={() => setConfirmFinalize(payslip)}
                              >
                                {isFinalizing ? (
                                  <Spinner className="h-4 w-4" />
                                ) : (
                                  <Lock className="h-4 w-4" />
                                )}
                                <span className="sr-only">Finalize</span>
                              </Button>
                            </>
                          )}

                          {isFinalized && disbursementDisbursed && (
                            <>
                              <Button
                                size="icon"
                                className="h-8 w-8 cursor-pointer"
                                title="Mark as received"
                                onClick={() => {
                                  setReceivedDate(formatDateInput(new Date()))
                                  setConfirmMarkReceived(payslip)
                                }}
                              >
                                <Banknote className="h-4 w-4" />
                                <span className="sr-only">Mark as received</span>
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                className="cursor-pointer gap-1"
                                title="Download payslip form"
                                disabled={isDownloading}
                                onClick={() => handleDownload(payslip)}
                              >
                                {isDownloading ? (
                                  <Spinner className="h-4 w-4" />
                                ) : (
                                  <Download className="h-4 w-4" />
                                )}
                                Form
                              </Button>
                              <Button
                                size="icon"
                                variant="outline"
                                className="h-8 w-8 cursor-pointer border-amber-500/40 text-amber-600 hover:bg-amber-50 hover:text-amber-700 dark:text-amber-400 dark:hover:bg-amber-950/30"
                                title="Unlock (revert to draft)"
                                disabled={isUnfinalizing}
                                onClick={() => setConfirmUnfinalize(payslip)}
                              >
                                {isUnfinalizing ? (
                                  <Spinner className="h-4 w-4" />
                                ) : (
                                  <Unlock className="h-4 w-4" />
                                )}
                                <span className="sr-only">Unlock</span>
                              </Button>
                            </>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {data.disbursement_requests && (
        <PayrollDisbursementTable
          data={data.disbursement_requests}
          currentUserId={user?.id}
          onView={(request) => setViewDisbursement(request)}
          onEdit={(request) => {
            setEditDisbursement(request)
            setOpenEditDisbursement(true)
          }}
        />
      )}

      <PayrollAdjustmentDialog
        key={editingPayslipFresh ? editingPayslipFresh.id : "new"}
        open={openAdjustment}
        setOpen={setOpenAdjustment}
        payslip={editingPayslipFresh}
        onSuccess={() => revalidator.revalidate()}
      />

      <PayrollDisbursementDialog
        open={openDisbursement}
        setOpen={setOpenDisbursement}
        period={period}
        netTotal={totalNet}
        onSuccess={() => revalidator.revalidate()}
      />

      <HrCashDisbursementViewDialog
        open={viewDisbursement !== null}
        onOpenChange={(open) => {
          if (!open) setViewDisbursement(null)
        }}
        request={viewDisbursement}
        currentUserId={user?.id}
        currentEmployeeId={user?.employee?.id}
        onChanged={() => revalidator.revalidate()}
        onEdit={(request) => {
          setViewDisbursement(null)
          setEditDisbursement(request)
          setOpenEditDisbursement(true)
        }}
        onViewPayroll={(periodId) =>
          navigate(`${roleBase}/payroll/${periodId}`)
        }
      />

      <HrCashDisbursementResubmitDialog
        open={openEditDisbursement}
        setOpen={setOpenEditDisbursement}
        request={editDisbursement}
        onSuccess={() => revalidator.revalidate()}
      />

      <AlertDialog open={confirmFinalize !== null} onOpenChange={(open) => !open && setConfirmFinalize(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Finalize this payslip?</AlertDialogTitle>
            <AlertDialogDescription>
              This payslip will be locked, assigned a payslip number, and can no longer be edited.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction disabled={finalizingId !== null} onClick={() => confirmFinalize && handleFinalize(confirmFinalize)}>
              {finalizingId !== null ? "Finalizing…" : "Finalize"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog
        open={confirmUnfinalize !== null}
        onOpenChange={(open) => !open && setConfirmUnfinalize(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Unlock this payslip?</AlertDialogTitle>
            <AlertDialogDescription>
              This payslip will be reverted to draft and its payslip number
              cleared, so it can be edited again.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={unfinalizingId !== null}
              onClick={() =>
                confirmUnfinalize && handleUnfinalize(confirmUnfinalize)
              }
            >
              {unfinalizingId !== null ? "Unlocking…" : "Unlock"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={confirmMarkReceived !== null} onOpenChange={(open) => !open && setConfirmMarkReceived(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Mark this payslip as received?</AlertDialogTitle>
            <AlertDialogDescription>
              This payslip will be settled and recorded as received on the date below.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="space-y-2">
            <Label htmlFor="date-received">Date received</Label>
            <Input
              id="date-received"
              type="date"
              value={receivedDate}
              disabled={markingId !== null}
              onChange={(e) => setReceivedDate(e.target.value)}
            />
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction disabled={markingId !== null} onClick={() => confirmMarkReceived && handleMarkReceived(confirmMarkReceived)}>
              {markingId !== null ? "Marking…" : "Mark as Received"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={confirmClose} onOpenChange={setConfirmClose}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Close this payroll period?</AlertDialogTitle>
            <AlertDialogDescription>
              Once closed, this period will be marked as closed and can no
              longer be edited. All payslips in this period are already
              received.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction disabled={closing} onClick={handleClosePeriod}>
              {closing ? "Closing…" : "Close Period"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Dialog open={openUpdatePeriod} onOpenChange={setOpenUpdatePeriod}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Update Payroll Period</DialogTitle>
            <DialogDescription>Update the date range for this period.</DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="upd-start">From</Label>
              <Input
                id="upd-start"
                type="date"
                value={updateStartDate}
                onChange={(e) => setUpdateStartDate(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="upd-end">To</Label>
              <Input
                id="upd-end"
                type="date"
                value={updateEndDate}
                onChange={(e) => setUpdateEndDate(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpenUpdatePeriod(false)}>
              Cancel
            </Button>
            <Button onClick={handleUpdatePeriod} disabled={updatingPeriod}>
              {updatingPeriod ? <Spinner className="mr-2" /> : null}
              Save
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
  icon: React.ComponentType<{ className?: string }>
  valueClassName?: string
}) {
  return (
    <div className="bg-background p-4">
      <div className="mb-1 flex items-center gap-1.5 text-[10px] font-medium tracking-wider text-muted-foreground uppercase">
        <Icon className="h-3 w-3" />
        {label}
      </div>
      <p className={cn("truncate font-mono text-sm font-semibold tabular-nums", valueClassName)}>
        {value}
      </p>
    </div>
  )
}



export default PayrollPeriodDetails
