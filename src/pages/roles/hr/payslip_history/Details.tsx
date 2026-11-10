import { useState, type ComponentType } from "react"
import { Badge } from "@/components/ui/badge.tsx"
import { Button } from "@/components/ui/button.tsx"
import { Card, CardContent } from "@/components/ui/card.tsx"
import { Input } from "@/components/ui/input.tsx"
import { Label } from "@/components/ui/label.tsx"
import { Spinner } from "@/components/ui/spinner.tsx"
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
import { useGoBack } from "@/hooks/useGoBack.ts"
import { formatPeriodRange } from "@/lib/week.ts"
import { cn } from "@/lib/utils"
import {
  downloadPayslipPdf,
  fetchPayslip,
  finalizePayslip,
  markPayslipReceived,
} from "@/services/hris.service.ts"
import type { Payslip } from "@/types/hris.type.ts"
import type { AxiosError } from "axios"
import { format, parseISO } from "date-fns"
import { toast } from "sonner"
import {
  ArchiveX,
  ArrowLeftIcon,
  BadgeCheck,
  Banknote,
  CalendarDays,
  CheckCircle2,
  CircleDollarSign,
  Download,
  FileText,
  Hash,
  Lock,
  PencilLine,
  Percent,
  Plus,
  User,
  Wallet,
} from "lucide-react"
import {
  useLoaderData,
  useRevalidator,
  type LoaderFunctionArgs,
} from "react-router-dom"
import PayrollAdjustmentDialog from "@/components/hris/PayrollAdjustmentDialog.tsx"
import PayslipTaskBreakdown from "@/components/hris/PayslipTaskBreakdown.tsx"
import PayslipDeductionsCard from "@/components/hris/PayslipDeductionsCard.tsx"

// eslint-disable-next-line react-refresh/only-export-components
export const payslipDetailsLoader = async ({ params }: LoaderFunctionArgs) => {
  try {
    const id = params.id ?? ""
    const response = await fetchPayslip(id)

    return response.data as Payslip
  } catch (error) {
    console.error(error as AxiosError)
  }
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
      return <BadgeCheck />
    case "void":
      return <ArchiveX />
    case "draft":
      return <PencilLine />
    default:
      return <Lock />
  }
}

const formatPeso = (value: string | number) =>
  `₱${Number(value).toLocaleString("en-PH", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`

const formatMoment = (value?: string | null) => {
  if (!value) return "—"

  try {
    return format(new Date(value), "MMM d, yyyy h:mm a")
  } catch {
    return value
  }
}

/** Local (not UTC) YYYY-MM-DD, matching what <input type="date"> expects. */
const formatDateInput = (date: Date): string => {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, "0")
  const day = String(date.getDate()).padStart(2, "0")

  return `${year}-${month}-${day}`
}

const resolveErrorMessage = (error: unknown, fallback: string) => {
  const axiosError = error as AxiosError<{ message?: string }>
  return axiosError.response?.data?.message ?? fallback
}

const PayslipDetails = () => {
  const payslip = useLoaderData<Payslip>()
  const back = useGoBack()
  const revalidator = useRevalidator()

  // Deductions are only editable while the payslip is still a draft; the
  // download unlocks once it has been finalized.
  const [openAdjustment, setOpenAdjustment] = useState<boolean>(false)
  const [confirmFinalize, setConfirmFinalize] = useState<boolean>(false)
  const [finalizing, setFinalizing] = useState<boolean>(false)
  const [confirmMarkReceived, setConfirmMarkReceived] =
    useState<boolean>(false)
  const [receivedDate, setReceivedDate] = useState<string>(() =>
    formatDateInput(new Date())
  )
  const [marking, setMarking] = useState<boolean>(false)
  const [downloading, setDownloading] = useState<boolean>(false)

  if (!payslip?.id) {
    return (
      <div className="p-5">
        <div className="px-2 py-5">
          <Button className="cursor-pointer" onClick={back}>
            <ArrowLeftIcon className="h-5 w-5" />
          </Button>
        </div>
        <div className="mt-55 flex min-h-screen flex-col items-center">
          <ArchiveX className="size-8" />
          <p className="mt-5 text-2xl font-bold">Payslip not found</p>
        </div>
      </div>
    )
  }

  const deductions = payslip.deductions ?? []
  const period = payslip.payroll_period ?? null

  const canAdjust = payslip.status === "draft"
  // Finalizing locks the payslip and assigns its numbers; until then it is
  // still a draft that can be adjusted.
  const canFinalize = payslip.status === "draft"
  // Payslips may only be settled once the period's released cash covers the net
  // pay — a zero-net payslip owes nothing and settles straight away.
  const netAmount = Number(payslip.net_amount)
  const disbursementAvailable = Number(
    period?.disbursement_available_balance ?? 0
  )
  const canMarkReceived =
    payslip.status === "finalized" &&
    (netAmount <= 0 || netAmount <= disbursementAvailable)
  // The payslip form can be downloaded while finalized and after it has been
  // received (handed out), so a settled payslip can still be reprinted.
  const canDownload =
    payslip.status === "finalized" || payslip.status === "received"

  const employeeName = payslip.employee
    ? `${payslip.employee.f_name} ${payslip.employee.l_name}`.trim()
    : "Unknown employee"

  const handleFinalize = async () => {
    setFinalizing(true)

    try {
      const response = await finalizePayslip(payslip.id)
      toast.success(response?.message)
      revalidator.revalidate()
    } catch (error) {
      toast.error(resolveErrorMessage(error, "Failed to finalize payslip"))
    } finally {
      setFinalizing(false)
      setConfirmFinalize(false)
    }
  }

  const handleMarkReceived = async () => {
    setMarking(true)

    try {
      const response = await markPayslipReceived(
        payslip.id,
        receivedDate || undefined
      )
      toast.success(response?.message)
      revalidator.revalidate()
    } catch (error) {
      toast.error(resolveErrorMessage(error, "Failed to mark as received"))
    } finally {
      setMarking(false)
      setConfirmMarkReceived(false)
    }
  }

  const handleDownload = async () => {
    setDownloading(true)

    try {
      await downloadPayslipPdf(payslip.id, payslip.payslip_number)
    } catch (error) {
      toast.error(resolveErrorMessage(error, "Failed to download payslip"))
    } finally {
      setDownloading(false)
    }
  }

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

      <div className="p-6">
        {/* Hero header — payslip identity + all stats */}
        <div className="relative mb-6 overflow-hidden rounded-2xl border bg-gradient-to-br from-muted/60 via-background to-background p-6 sm:p-8">
          <div
            aria-hidden
            className="pointer-events-none absolute -top-16 -right-16 h-48 w-48 rounded-full bg-primary opacity-20 blur-3xl"
          />

          <div className="relative flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
            <div className="space-y-3">
              <div>
                <p className="text-xs font-medium tracking-[0.2em] text-muted-foreground uppercase">
                  Payslip Details
                </p>
                <h1 className="mt-1 text-3xl font-semibold tracking-tight sm:text-4xl">
                  {employeeName}
                </h1>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Badge
                  variant="outline"
                  className="gap-1.5 rounded-full text-xs font-medium"
                >
                  <User className="h-3 w-3" />
                  {payslip.role?.display_name ?? payslip.payroll_period?.role?.display_name ?? "—"}
                </Badge>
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
                {period && (
                  <Badge
                    variant="secondary"
                    className="gap-1.5 rounded-full text-xs font-medium"
                  >
                    <CalendarDays className="h-3 w-3" />
                    {formatPeriodRange(period.start_date, period.end_date)}
                  </Badge>
                )}
              </div>
            </div>

            {/* Actions — a draft can be adjusted and finalized, a finalized payslip can be settled and downloaded. */}
            {(canAdjust ||
              canFinalize ||
              canMarkReceived ||
              canDownload) && (
              <div className="flex flex-wrap gap-2">
                {canAdjust && (
                  <Button
                    size="sm"
                    variant="outline"
                    className="cursor-pointer"
                    onClick={() => setOpenAdjustment(true)}
                  >
                    <Plus className="mr-1 h-3.5 w-3.5" />
                    Add Deduction
                  </Button>
                )}

                {canFinalize && (
                  <Button
                    size="sm"
                    className="cursor-pointer"
                    disabled={finalizing}
                    onClick={() => setConfirmFinalize(true)}
                  >
                    {finalizing ? (
                      <Spinner className="mr-1.5 spin-in" />
                    ) : (
                      <CheckCircle2 className="mr-1 h-3.5 w-3.5" />
                    )}
                    Finalize
                  </Button>
                )}

                {canMarkReceived && (
                  <Button
                    size="sm"
                    className="cursor-pointer"
                    onClick={() => {
                      setReceivedDate(formatDateInput(new Date()))
                      setConfirmMarkReceived(true)
                    }}
                  >
                    <Banknote className="mr-1 h-3.5 w-3.5" />
                    Mark as Received
                  </Button>
                )}

                {canDownload && (
                  <Button
                    size="sm"
                    variant="outline"
                    className="cursor-pointer"
                    disabled={downloading}
                    onClick={handleDownload}
                  >
                    {downloading ? (
                      <Spinner className="mr-1.5 spin-in" />
                    ) : (
                      <Download className="mr-1 h-3.5 w-3.5" />
                    )}
                    Download Payslip
                  </Button>
                )}
              </div>
            )}
          </div>

          {/* Pay strip — primary info */}
          <div className="relative mt-8 grid grid-cols-2 gap-px overflow-hidden rounded-xl border bg-border lg:grid-cols-3">
            <Stat
              label="Gross"
              value={formatPeso(payslip.gross_amount)}
              icon={CircleDollarSign}
            />
            <Stat
              label="Deductions"
              value={`−${formatPeso(payslip.total_deductions)}`}
              icon={Percent}
              valueClassName={
                Number(payslip.total_deductions) > 0
                  ? "text-red-600 dark:text-red-400"
                  : undefined
              }
            />
            <Stat
              label="Net Pay"
              value={formatPeso(payslip.net_amount)}
              icon={Wallet}
              valueClassName="text-lg sm:text-xl text-primary"
            />
          </div>

          {/* Numbering strip — assigned when the payslip is drafted */}
          <div className="relative mt-3 grid grid-cols-1 gap-px overflow-hidden rounded-xl border bg-border">
            <Stat
              label="Payslip Number"
              value={payslip.payslip_number ?? "—"}
              icon={Hash}
            />
          </div>
        </div>



        {/* Task Breakdown */}
        <div className="mb-4 flex items-baseline justify-between">
          <h2 className="flex items-center gap-2 text-lg font-semibold tracking-tight">
            <FileText className="h-4 w-4 text-muted-foreground" />
            Task Breakdown
          </h2>
        </div>

        <div className="mb-8">
          <PayslipTaskBreakdown payslip={payslip} />
        </div>

        {/* Deductions */}
        <div className="mb-4 flex items-baseline justify-between">
          <h2 className="flex items-center gap-2 text-lg font-semibold tracking-tight">
            <Percent className="h-4 w-4 text-muted-foreground" />
            Deductions
          </h2>
          {!canAdjust && payslip.status !== "void" && (
            <span className="text-xs text-muted-foreground">
              Locked — only draft payslips can be edited.
            </span>
          )}
        </div>

        <div className="mb-8">
          <PayslipDeductionsCard
            rows={deductions}
            emptyHint="No deductions applied to this payslip."
          />
        </div>

        {/* Payslip information */}
        <div className="mb-4 flex items-baseline justify-between">
          <h2 className="flex items-center gap-2 text-lg font-semibold tracking-tight">
            <Wallet className="h-4 w-4 text-muted-foreground" />
            Payslip Information
          </h2>
        </div>

        <Card className="gap-4 py-6">
          <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <InfoRow
              label="Employee"
              value={employeeName}
              hint={
                payslip.employee?.code ? `#${payslip.employee.code}` : undefined
              }
            />
            <InfoRow
              label="Role"
              value={payslip.role?.display_name ?? payslip.payroll_period?.role?.display_name ?? "—"}
            />
            <InfoRow
              label="Payroll Period"
              value={
                period
                  ? formatPeriodRange(period.start_date, period.end_date)
                  : "—"
              }
            />
            <InfoRow
              label="Payslip Number"
              value={payslip.payslip_number ?? "—"}
              hint={payslip.payslip_number ? undefined : "Assigned on generation"}
            />
            <InfoRow
              label="Payslip Status"
              value={statusLabel(payslip.status)}
            />
            {payslip.status === "received" && (
              <InfoRow
                label="Date Received"
                value={
                  payslip.received_at
                    ? format(parseISO(payslip.received_at), "MMM d, yyyy")
                    : "—"
                }
              />
            )}
            <InfoRow
              label="Generated"
              value={formatMoment(payslip.created_at)}
            />
          </CardContent>
        </Card>
      </div>

      <PayrollAdjustmentDialog
        key={payslip.id}
        open={openAdjustment}
        setOpen={setOpenAdjustment}
        payslip={payslip}
        onSuccess={() => revalidator.revalidate()}
      />

      <AlertDialog
        open={confirmFinalize}
        onOpenChange={(open) => {
          if (!open) setConfirmFinalize(false)
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {employeeName !== "Unknown employee"
                ? `Are you sure you want to finalize ${employeeName}'s payslip?`
                : "Are you sure you want to finalize this payslip?"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {payslip.employee?.code
                ? `Employee #${payslip.employee.code}. `
                : ""}
              This payslip will be locked and can no longer be edited. You
              cannot unfinalize it afterwards, so make sure to review it
              carefully before continuing.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="cursor-pointer">
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              className="cursor-pointer"
              disabled={finalizing}
              onClick={handleFinalize}
            >
              {finalizing ? "Finalizing…" : "Finalize"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog
        open={confirmMarkReceived}
        onOpenChange={(open) => {
          if (!open) setConfirmMarkReceived(false)
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Mark this payslip as received?</AlertDialogTitle>
            <AlertDialogDescription>
              {employeeName !== "Unknown employee"
                ? `${employeeName}'s payslip will be settled and recorded as received on the date below.`
                : "This payslip will be settled and recorded as received on the date below."}
            </AlertDialogDescription>
          </AlertDialogHeader>

          <div className="space-y-2">
            <Label htmlFor="details-date-received">Date received</Label>
            <Input
              id="details-date-received"
              type="date"
              value={receivedDate}
              disabled={marking}
              onChange={(event) => setReceivedDate(event.target.value)}
            />
          </div>

          <AlertDialogFooter>
            <AlertDialogCancel className="cursor-pointer">
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              className="cursor-pointer"
              disabled={marking}
              onClick={handleMarkReceived}
            >
              {marking ? "Marking…" : "Mark as Received"}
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
}: {
  label: string
  value: string
  icon: ComponentType<{ className?: string }>
  valueClassName?: string
}) {
  return (
    <div className="bg-background p-4">
      <div className="mb-1 flex items-center gap-1.5 text-[10px] font-medium tracking-wider text-muted-foreground uppercase">
        <Icon className="h-3 w-3" />
        {label}
      </div>
      <p
        className={cn(
          "truncate font-mono text-sm font-semibold tabular-nums",
          valueClassName
        )}
      >
        {value}
      </p>
    </div>
  )
}

function InfoRow({
  label,
  value,
  hint,
  valueClassName,
}: {
  label: string
  value: string
  hint?: string
  valueClassName?: string
}) {
  return (
    <div className="space-y-1.5">
      <p className="text-[10px] font-medium tracking-wider text-muted-foreground uppercase">
        {label}
      </p>
      <p className={cn("text-sm font-medium text-foreground", valueClassName)}>
        {value}
        {hint && (
          <span className="ml-1.5 text-xs font-normal text-muted-foreground">
            {hint}
          </span>
        )}
      </p>
    </div>
  )
}

export default PayslipDetails
