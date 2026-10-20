import { useState } from "react"
import {
  useLoaderData,
  useNavigate,
  useRevalidator,
  type LoaderFunctionArgs,
} from "react-router-dom"
import { Badge } from "@/components/ui/badge.tsx"
import { Button } from "@/components/ui/button.tsx"
import { Card, CardContent } from "@/components/ui/card.tsx"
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
  finalizePayslip,
  markPayslipPaid,
  refreshPayrollByRole,
  downloadPayslipPdf,
} from "@/services/hris.service.ts"
import type { PayrollPeriodDetails, Payslip } from "@/types/hris.type.ts"
import type { AxiosError } from "axios"
import { toast } from "sonner"
import {
  ArrowLeftIcon,
  BadgeCheck,
  Banknote,
  CalendarDays,
  CheckCircle2,
  Clock,
  Download,
  Edit,
  FileText,
  Lock,
  PencilLine,
  ReceiptText,
  RefreshCw,
  User,
  Wallet,
} from "lucide-react"
import PayrollAdjustmentDialog from "@/components/hris/PayrollAdjustmentDialog.tsx"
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
import { Input } from "@/components/ui/input.tsx"
import { Label } from "@/components/ui/label.tsx"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs.tsx"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog.tsx"
import { updatePayrollPeriod } from "@/services/hris.service.ts"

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
  if (status === "paid") return "bg-green-500/10 text-green-700 ring-green-500/20 dark:text-green-400"
  if (status === "finalized") return "bg-blue-500/10 text-blue-700 ring-blue-500/20 dark:text-blue-400"
  if (status === "draft") return "bg-amber-500/10 text-amber-700 ring-amber-500/20 dark:text-amber-400"
  return "bg-muted text-muted-foreground ring-border"
}

const statusLabel = (status: string) => {
  if (status === "paid") return "Paid"
  if (status === "finalized") return "Finalized"
  if (status === "draft") return "Draft"
  return status
}

const renderStatusIcon = (status: string) => {
  if (status === "paid") return <BadgeCheck className="h-3 w-3" />
  if (status === "draft") return <PencilLine className="h-3 w-3" />
  return <Lock className="h-3 w-3" />
}

// eslint-disable-next-line react-refresh/only-export-components
export const payrollPeriodDetailsLoader = async ({ params }: LoaderFunctionArgs) => {
  try {
    const id = params.id ?? ""
    const response = await fetchPayrollPeriod(id)
    return response.data as PayrollPeriodDetails
  } catch (error) {
    console.error(error as AxiosError)
    return null
  }
}

const PayrollPeriodDetails = () => {
  const data = useLoaderData<PayrollPeriodDetails | null>()
  const navigate = useNavigate()
  const back = useGoBack()
  const revalidator = useRevalidator()

  const [refreshing, setRefreshing] = useState(false)
  const [finalizingId, setFinalizingId] = useState<string | null>(null)
  const [downloadingId, setDownloadingId] = useState<string | null>(null)
  const [openAdjustment, setOpenAdjustment] = useState(false)
  const [editingPayslip, setEditingPayslip] = useState<Payslip | null>(null)
  const [confirmFinalize, setConfirmFinalize] = useState<Payslip | null>(null)
  const [confirmMarkPaid, setConfirmMarkPaid] = useState<Payslip | null>(null)
  const [markingId, setMarkingId] = useState<string | null>(null)
  const [paidDate, setPaidDate] = useState<string>(() => formatDateInput(new Date()))
  const [openUpdatePeriod, setOpenUpdatePeriod] = useState(false)
  const [updateStartDate, setUpdateStartDate] = useState<string>("")
  const [updateEndDate, setUpdateEndDate] = useState<string>("")
  const [updatingPeriod, setUpdatingPeriod] = useState(false)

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
  const payslips = data.payslips ?? []
  const isClosed = period.status === "closed"

  // Initialize update dates after period is available
  if (openUpdatePeriod && updateStartDate === "" && period) {
    // will set in effect
  }

  const rolesInPeriod = Array.from(
    new Map(
      payslips
        .filter((p) => p.role)
        .map((p) => [p.role!.id, p.role!])
    ).values()
  ).sort((a, b) => (a.display_name || "").localeCompare(b.display_name || ""))

  const [activeRoleTab, setActiveRoleTab] = useState<string>("driver")

  const getRoleForTab = (tab: string) => {
    const t = tab.toLowerCase()
    if (t === "driver") {
      const r = rolesInPeriod.find((x) => x.name?.toLowerCase().includes("driver") || x.display_name?.toLowerCase().includes("driver"))
      return r ?? null
    }
    if (t === "carpenter") {
      const r = rolesInPeriod.find((x) => x.name?.toLowerCase().includes("carpenter") || x.display_name?.toLowerCase().includes("carpenter"))
      return r ?? null
    }
    if (t === "painter") {
      const r = rolesInPeriod.find((x) => x.name?.toLowerCase().includes("painter") || x.display_name?.toLowerCase().includes("painter"))
      return r ?? null
    }
    if (t === "designer") {
      const r = rolesInPeriod.find((x) => x.name?.toLowerCase().includes("designer") || x.display_name?.toLowerCase().includes("designer"))
      return r ?? null
    }
    const byName = rolesInPeriod.find((x) => x.name?.toLowerCase() === t)
    if (byName) return byName
    const byDisplay = rolesInPeriod.find((x) => x.display_name?.toLowerCase() === t)
    if (byDisplay) return byDisplay
    return null
  }

  const getRoleIdForTab = (tab: string) => getRoleForTab(tab)?.id ?? null
  const getRoleNameForTab = (tab: string) => {
    const r = getRoleForTab(tab)
    if (r?.name) return r.name
    const t = tab.toLowerCase()
    if (["driver", "carpenter", "painter", "designer"].includes(t)) return t
    return null
  }

  const filteredPayslips = (() => {
    const rid = getRoleIdForTab(activeRoleTab)
    if (rid == null) return []
    return payslips.filter((p) => Number(p.role_id) === Number(rid) || Number(p.role?.id) === Number(rid))
  })()

  const totalGross = filteredPayslips.reduce((sum, p) => sum + Number(p.gross_amount), 0)
  const totalNet = filteredPayslips.reduce((sum, p) => sum + Number(p.net_amount), 0)

  const handleRefresh = async () => {
    if (period.status === "closed") return
    setRefreshing(true)
    try {
      const roleName = getRoleNameForTab(activeRoleTab)
      if (roleName == null) {
        toast.error("No roles to refresh")
        return
      }

      await refreshPayrollByRole(period.id, { role_name: roleName })
      toast.success("Payslip items refreshed")
      revalidator.revalidate()
    } catch (error) {
      toast.error(resolveErrorMessage(error, "Failed to refresh"))
    } finally {
      setRefreshing(false)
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

  const handleMarkPaid = async (target: Payslip) => {
    setMarkingId(target.id)
    try {
      const response = await markPayslipPaid(target.id, paidDate || undefined)
      toast.success(response?.message)
      revalidator.revalidate()
    } catch (error) {
      toast.error(resolveErrorMessage(error, "Failed to mark as paid"))
    } finally {
      setMarkingId(null)
      setConfirmMarkPaid(null)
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
    ? filteredPayslips.find((record) => record.id === editingPayslip.id) ?? payslips.find((record) => record.id === editingPayslip.id) ?? editingPayslip
    : null

  return (
    <div className="container mx-auto max-w-6xl px-4 py-8">
      <Button
        size="sm"
        variant="ghost"
        className="mb-4 cursor-pointer"
        onClick={() => navigate("/hr/payroll")}
      >
        <ArrowLeftIcon className="mr-1 h-4 w-4" />
        Back to Payroll Periods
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
            <div className="flex gap-2">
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
            </div>
          )}
        </div>

        <div className="relative mt-8 grid grid-cols-1 gap-px overflow-hidden rounded-xl border bg-border sm:grid-cols-3">
          <Stat label="Total Payslips" value={String(payslips.length)} icon={FileText} />
          <Stat label="Gross Total" value={formatPeso(totalGross)} icon={Wallet} />
          <Stat label="Net Total" value={formatPeso(totalNet)} icon={Banknote} valueClassName="text-primary" />
        </div>
      </div>

      <div className="mb-4 flex items-center justify-between gap-4">
        <Tabs value={activeRoleTab} onValueChange={setActiveRoleTab}>
          <TabsList>
            <TabsTrigger value="driver">Driver</TabsTrigger>
            <TabsTrigger value="carpenter">Carpenter</TabsTrigger>
            <TabsTrigger value="painter">Painter</TabsTrigger>
            <TabsTrigger value="designer">Designer</TabsTrigger>
            {rolesInPeriod
              .filter(
                (r) => {
                  const n = r.name?.toLowerCase() || ""
                  const d = r.display_name?.toLowerCase() || ""
                  return !["driver", "carpenter", "painter", "designer"].includes(n) && !["driver", "carpenter", "painter", "designer"].includes(d)
                }
              )
              .map((role) => (
                <TabsTrigger key={role.id} value={String(role.id)}>
                  {role.display_name}
                </TabsTrigger>
              ))}
          </TabsList>
        </Tabs>
        {!isClosed && (
          <Button
            size="sm"
            className="cursor-pointer"
            disabled={refreshing}
            onClick={handleRefresh}
          >
            {refreshing ? (
              <Spinner className="mr-2" />
            ) : (
              <RefreshCw className="mr-2 h-4 w-4" />
            )}
            Refresh
          </Button>
        )}
      </div>

      <Card className="gap-0 overflow-hidden py-0">
        <CardContent className="p-0">
          {filteredPayslips.length === 0 ? (
            <div className="flex flex-col items-center gap-2 py-16 text-center text-muted-foreground">
              <ReceiptText className="h-12 w-12 opacity-30" />
              <p className="text-lg font-medium">No payslips in this period</p>
              <p className="text-sm">
                {getRoleNameForTab(activeRoleTab) == null
                  ? "No roles to refresh"
                  : "No payslip found. No active pay rate for this role or no tasks completed. Add an active pay rate and click Refresh."}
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
                      <TableCell className="pr-6 text-right">
                        <div className="flex flex-wrap items-center justify-end gap-1.5">
                          <Button
                            size="sm"
                            variant="outline"
                            className="cursor-pointer"
                            onClick={() => navigate(`/hr/payroll/payslip/${payslip.id}`)}
                          >
                            View
                          </Button>
                          {isDraft && (
                            <>
                              <Button
                                size="sm"
                                variant="outline"
                                className="cursor-pointer"
                                onClick={() => {
                                  setEditingPayslip(payslip)
                                  setOpenAdjustment(true)
                                }}
                              >
                                Deductions
                              </Button>
                              <Button
                                size="sm"
                                className="cursor-pointer"
                                disabled={isFinalizing}
                                onClick={() => setConfirmFinalize(payslip)}
                              >
                                {isFinalizing ? <Spinner className="mr-1" /> : <CheckCircle2 className="mr-1 h-3.5 w-3.5" />}
                                Finalize
                              </Button>
                            </>
                          )}
                          {isFinalized && (
                            <>
                              <Button
                                size="sm"
                                className="cursor-pointer"
                                onClick={() => {
                                  setPaidDate(formatDateInput(new Date()))
                                  setConfirmMarkPaid(payslip)
                                }}
                              >
                                <Banknote className="mr-1 h-3.5 w-3.5" />
                                Mark as Paid
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                className="cursor-pointer"
                                disabled={isDownloading}
                                onClick={() => handleDownload(payslip)}
                              >
                                {isDownloading ? <Spinner className="mr-1" /> : <Download className="mr-1 h-3.5 w-3.5" />}
                                Download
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

      <PayrollAdjustmentDialog
        key={editingPayslipFresh ? editingPayslipFresh.id : "new"}
        open={openAdjustment}
        setOpen={setOpenAdjustment}
        payslip={editingPayslipFresh}
        onSuccess={() => revalidator.revalidate()}
      />

      <AlertDialog open={confirmFinalize !== null} onOpenChange={(open) => !open && setConfirmFinalize(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Finalize this payslip?</AlertDialogTitle>
            <AlertDialogDescription>
              This payslip will be locked, assigned a payslip number and acknowledgement number, and can no longer be edited.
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

      <AlertDialog open={confirmMarkPaid !== null} onOpenChange={(open) => !open && setConfirmMarkPaid(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Mark this payslip as paid?</AlertDialogTitle>
            <AlertDialogDescription>
              This payslip will be settled and recorded as paid on the date below.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="space-y-2">
            <Label htmlFor="date-paid">Date paid</Label>
            <Input
              id="date-paid"
              type="date"
              value={paidDate}
              disabled={markingId !== null}
              onChange={(e) => setPaidDate(e.target.value)}
            />
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction disabled={markingId !== null} onClick={() => confirmMarkPaid && handleMarkPaid(confirmMarkPaid)}>
              {markingId !== null ? "Marking…" : "Mark as Paid"}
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
