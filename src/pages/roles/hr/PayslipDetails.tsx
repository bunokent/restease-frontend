import { useState, type ComponentType } from "react"
import { Badge } from "@/components/ui/badge.tsx"
import { Button } from "@/components/ui/button.tsx"
import { Card, CardContent } from "@/components/ui/card.tsx"
import { Input } from "@/components/ui/input.tsx"
import { Label } from "@/components/ui/label.tsx"
import { Spinner } from "@/components/ui/spinner.tsx"
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table.tsx"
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
  markPayslipPaid,
} from "@/services/hris.service.ts"
import type {
  PayrollAdjustment,
  Payslip,
  PayslipItem,
} from "@/types/hris.type.ts"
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
  Hammer,
  Hash,
  ListChecks,
  Lock,
  PencilLine,
  Percent,
  Plus,
  ReceiptText,
  Truck,
  User,
  Wallet,
} from "lucide-react"
import {
  useLoaderData,
  useRevalidator,
  type LoaderFunctionArgs,
} from "react-router-dom"
import PayrollAdjustmentDialog from "@/components/hris/PayrollAdjustmentDialog.tsx"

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

/** Body retrieval tasks belong to drivers; everything else is a casket. */
const isBodyRetrieval = (item: PayslipItem) =>
  item.source_type?.endsWith("BodyRetrievalRecord") ?? false

const taskName = (item: PayslipItem) =>
  isBodyRetrieval(item) ? "Body Retrieval" : "Manufactured Casket"

const taskReference = (item: PayslipItem) =>
  isBodyRetrieval(item)
    ? item.source?.hospital_or_morgue
    : item.source?.serial_num

/**
 * The completion timestamp for a task lives on the source model, on a different
 * column per role (carpenter → carpented, painter → painted, …).
 */
const taskDate = (payslip: Payslip, item: PayslipItem) => {
  switch (payslip.role?.name ?? payslip.payroll_period?.role?.name) {
    case "driver":
      return item.source?.arrived_at
    case "carpenter":
      return item.source?.carpented
    case "painter":
      return item.source?.painted
    case "designer":
      return item.source?.designed
    default:
      return null
  }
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
  const [confirmMarkPaid, setConfirmMarkPaid] = useState<boolean>(false)
  const [paidDate, setPaidDate] = useState<string>(() =>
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

  const items = payslip.payslip_items ?? []
  const deductions = payslip.deductions ?? []
  const period = payslip.payroll_period ?? null

  const canAdjust = payslip.status === "draft"
  // Finalizing locks the payslip and assigns its numbers; until then it is
  // still a draft that can be adjusted.
  const canFinalize = payslip.status === "draft"
  const canMarkPaid = payslip.status === "finalized"
  // The download unlocks on finalize; once the payslip is settled (paid) the
  // acknowledgement has been issued physically, so the button goes away.
  const canDownload = payslip.status === "finalized"

  const tasksTotal = items.reduce((sum, item) => sum + Number(item.amount), 0)

  // Drivers are paid by the hour (retrieved_at → arrived_at); their items
  // carry hours_worked. Manufacturing roles are paid per finished task.
  const isHourly = items.some((item) => item.hours_worked != null)
  const totalHours = items.reduce(
    (sum, item) => sum + Number(item.hours_worked ?? 0),
    0
  )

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

  const handleMarkPaid = async () => {
    setMarking(true)

    try {
      const response = await markPayslipPaid(payslip.id, paidDate || undefined)
      toast.success(response?.message)
      revalidator.revalidate()
    } catch (error) {
      toast.error(resolveErrorMessage(error, "Failed to mark as paid"))
    } finally {
      setMarking(false)
      setConfirmMarkPaid(false)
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
            {(canAdjust || canFinalize || canMarkPaid || canDownload) && (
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

                {canMarkPaid && (
                  <Button
                    size="sm"
                    className="cursor-pointer"
                    onClick={() => {
                      setPaidDate(formatDateInput(new Date()))
                      setConfirmMarkPaid(true)
                    }}
                  >
                    <Banknote className="mr-1 h-3.5 w-3.5" />
                    Mark as Paid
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

          {/* Numbering strip — both numbers are assigned on finalize */}
          <div className="relative mt-3 grid grid-cols-2 gap-px overflow-hidden rounded-xl border bg-border">
            <Stat
              label="Payslip Number"
              value={payslip.payslip_number ?? "—"}
              icon={Hash}
            />
            <Stat
              label="Acknowledgement Number"
              value={payslip.acknowledgement_number ?? "—"}
              icon={ReceiptText}
            />
          </div>
        </div>

        {/* Tasks Done */}
        <div className="mb-4 flex items-baseline justify-between">
          <h2 className="flex items-center gap-2 text-lg font-semibold tracking-tight">
            <ListChecks className="h-4 w-4 text-muted-foreground" />
            Tasks Done
          </h2>
          <span className="text-xs text-muted-foreground">
            {items.length} task{items.length === 1 ? "" : "s"}
            {totalHours > 0 && <> · {totalHours.toFixed(2)} hrs</>} ·{" "}
            {formatPeso(tasksTotal)}
          </span>
        </div>

        <Card className="mb-8 gap-0 overflow-hidden py-0">
          <CardContent className="p-0">
            {items.length === 0 ? (
              <div className="flex flex-col items-center gap-2 py-16 text-center text-muted-foreground">
                <ListChecks className="h-12 w-12 opacity-30" />
                <p className="text-lg font-medium">No tasks priced</p>
                <p className="text-sm">
                  No completed tasks were found for this payslip.
                </p>
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/50 hover:bg-muted/50">
                    <TableHead className="w-[190px] pl-5">Date</TableHead>
                    <TableHead>Task</TableHead>
                    <TableHead className="w-[130px]">Rate Type</TableHead>
                    {isHourly && (
                      <TableHead className="w-[100px] text-right">
                        Hours
                      </TableHead>
                    )}
                    <TableHead className="w-[130px] text-right">
                      Rate{isHourly ? "/hr" : ""}
                    </TableHead>
                    <TableHead className="w-[140px] pr-5 text-right">
                      Amount
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {items.map((item) => (
                    <TableRow
                      key={item.id}
                      className="transition-colors hover:bg-muted/30"
                    >
                      <TableCell className="pl-5 text-sm whitespace-nowrap">
                        {formatMoment(taskDate(payslip, item))}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          {isBodyRetrieval(item) ? (
                            <Truck className="h-4 w-4 shrink-0 text-muted-foreground" />
                          ) : (
                            <Hammer className="h-4 w-4 shrink-0 text-muted-foreground" />
                          )}
                          <div className="min-w-0">
                            <p className="text-sm font-medium">
                              {taskName(item)}
                            </p>
                            {taskReference(item) && (
                              <p className="truncate font-mono text-xs text-muted-foreground">
                                {taskReference(item)}
                              </p>
                            )}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant="outline"
                          className="rounded-full text-xs font-medium capitalize"
                        >
                          {item.rate_type}
                        </Badge>
                      </TableCell>
                      {isHourly && (
                        <TableCell className="text-right text-sm text-muted-foreground tabular-nums">
                          {item.hours_worked != null
                            ? Number(item.hours_worked).toFixed(2)
                            : "—"}
                        </TableCell>
                      )}
                      <TableCell className="text-right text-sm text-muted-foreground tabular-nums">
                        {formatPeso(item.rate)}
                      </TableCell>
                      <TableCell className="pr-5 text-right text-sm font-semibold tabular-nums">
                        {formatPeso(item.amount)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
                <TableFooter>
                  <TableRow className="hover:bg-transparent">
                    <TableCell
                      colSpan={isHourly ? 5 : 4}
                      className="pl-5 text-xs font-semibold tracking-wider text-muted-foreground uppercase"
                    >
                      Tasks Total
                    </TableCell>
                    <TableCell className="pr-5 text-right font-semibold tabular-nums">
                      {formatPeso(tasksTotal)}
                    </TableCell>
                  </TableRow>
                </TableFooter>
              </Table>
            )}
          </CardContent>
        </Card>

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
          <AdjustmentCard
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
              hint={payslip.payslip_number ? undefined : "Assigned on finalize"}
            />
            <InfoRow
              label="Acknowledgement Number"
              value={payslip.acknowledgement_number ?? "—"}
              hint={
                payslip.acknowledgement_number
                  ? undefined
                  : "Assigned on finalize"
              }
            />
            <InfoRow
              label="Payslip Status"
              value={statusLabel(payslip.status)}
            />
            {payslip.status === "paid" && (
              <InfoRow
                label="Date Paid"
                value={
                  payslip.date_paid
                    ? format(parseISO(payslip.date_paid), "MMM d, yyyy")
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
            <AlertDialogTitle>Finalize this payslip?</AlertDialogTitle>
            <AlertDialogDescription>
              {employeeName !== "Unknown employee"
                ? `${employeeName}'s payslip will be locked, assigned a payslip number and acknowledgement number, and can no longer be edited.`
                : "This payslip will be locked, assigned a payslip number and acknowledgement number, and can no longer be edited."}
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
        open={confirmMarkPaid}
        onOpenChange={(open) => {
          if (!open) setConfirmMarkPaid(false)
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Mark this payslip as paid?</AlertDialogTitle>
            <AlertDialogDescription>
              {employeeName !== "Unknown employee"
                ? `${employeeName}'s payslip will be settled and recorded as paid on the date below.`
                : "This payslip will be settled and recorded as paid on the date below."}
            </AlertDialogDescription>
          </AlertDialogHeader>

          <div className="space-y-2">
            <Label htmlFor="details-date-paid">Date paid</Label>
            <Input
              id="details-date-paid"
              type="date"
              value={paidDate}
              disabled={marking}
              onChange={(event) => setPaidDate(event.target.value)}
            />
          </div>

          <AlertDialogFooter>
            <AlertDialogCancel className="cursor-pointer">
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              className="cursor-pointer"
              disabled={marking}
              onClick={handleMarkPaid}
            >
              {marking ? "Marking…" : "Mark as Paid"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

function AdjustmentCard({
  rows,
  emptyHint,
}: {
  rows: PayrollAdjustment[]
  emptyHint: string
}) {
  const total = rows.reduce((sum, row) => sum + Number(row.amount), 0)

  return (
    <Card className="gap-0 overflow-hidden py-0">
      <div className="flex items-center justify-between border-b bg-muted/40 px-5 py-3">
        <h3 className="flex items-center gap-2 text-sm font-semibold tracking-wide text-muted-foreground uppercase">
          <Percent className="h-3.5 w-3.5" />
          Deductions
        </h3>
        <span className="text-sm font-semibold text-red-600 tabular-nums dark:text-red-400">
          {formatPeso(total)}
        </span>
      </div>

      <CardContent className="p-0">
        {rows.length === 0 ? (
          <p className="px-5 py-10 text-center text-sm text-muted-foreground">
            {emptyHint}
          </p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/30 hover:bg-muted/30">
                <TableHead className="w-12 pl-5">#</TableHead>
                <TableHead>Note</TableHead>
                <TableHead className="w-[140px] pr-5 text-right">
                  Amount
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((row, index) => (
                <TableRow
                  key={row.id}
                  className="transition-colors hover:bg-muted/30"
                >
                  <TableCell className="pl-5 text-sm text-muted-foreground tabular-nums">
                    {index + 1}
                  </TableCell>
                  <TableCell className="text-sm font-medium">
                    {row.note}
                  </TableCell>
                  <TableCell className="pr-5 text-right text-sm font-semibold text-red-600 tabular-nums dark:text-red-400">
                    −{formatPeso(row.amount)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
            <TableFooter>
              <TableRow className="hover:bg-transparent">
                <TableCell
                  colSpan={2}
                  className="pl-5 text-xs font-semibold tracking-wider text-muted-foreground uppercase"
                >
                  Total Deductions
                </TableCell>
                <TableCell className="pr-5 text-right font-semibold text-red-600 tabular-nums dark:text-red-400">
                  −{formatPeso(total)}
                </TableCell>
              </TableRow>
            </TableFooter>
          </Table>
        )}
      </CardContent>
    </Card>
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
