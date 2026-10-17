import { useState, type ComponentType } from "react"
import { Badge } from "@/components/ui/badge.tsx"
import { Button } from "@/components/ui/button.tsx"
import { Card, CardContent } from "@/components/ui/card.tsx"
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table.tsx"
import { useGoBack } from "@/hooks/useGoBack.ts"
import { formatWeekRange } from "@/lib/week.ts"
import { cn } from "@/lib/utils"
import { fetchPayroll } from "@/services/hris.service.ts"
import type {
  Payroll,
  PayrollAdjustment,
  PayrollItem,
  PayrollPayment,
} from "@/types/hris.type.ts"
import type { AxiosError } from "axios"
import { format } from "date-fns"
import {
  ArchiveX,
  ArrowLeftIcon,
  BadgeCheck,
  Banknote,
  CalendarDays,
  CircleDollarSign,
  Coins,
  FileText,
  Gift,
  Hammer,
  ListChecks,
  Lock,
  PencilLine,
  Percent,
  Plus,
  Receipt,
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
import PaymentDialog from "@/components/hris/PaymentDialog.tsx"

// eslint-disable-next-line react-refresh/only-export-components
export const payrollDetailsLoader = async ({ params }: LoaderFunctionArgs) => {
  try {
    const id = params.id ?? ""
    const response = await fetchPayroll(id)

    return response.data as Payroll
  } catch (error) {
    console.error(error as AxiosError)
  }
}

type PayrollStatus = "draft" | "finalized" | "paid" | "void"

const STATUS_STYLES: Record<PayrollStatus, string> = {
  draft: "bg-amber-500/10 text-amber-700 ring-amber-500/20 dark:text-amber-400",
  finalized: "bg-blue-500/10 text-blue-700 ring-blue-500/20 dark:text-blue-400",
  paid: "bg-green-500/10 text-green-700 ring-green-500/20 dark:text-green-400",
  void: "bg-muted text-muted-foreground ring-border",
}

const STATUS_LABELS: Record<PayrollStatus, string> = {
  draft: "Draft",
  finalized: "Finalized",
  paid: "Paid",
  void: "Void",
}

const statusStyle = (status: string) =>
  STATUS_STYLES[status as PayrollStatus] ?? STATUS_STYLES.void

const statusLabel = (status: string) =>
  STATUS_LABELS[status as PayrollStatus] ?? status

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

/** Body retrieval tasks belong to drivers; everything else is a casket. */
const isBodyRetrieval = (item: PayrollItem) =>
  item.source_type?.endsWith("BodyRetrievalRecord") ?? false

const taskName = (item: PayrollItem) =>
  isBodyRetrieval(item) ? "Body Retrieval" : "Manufactured Casket"

const taskReference = (item: PayrollItem) =>
  isBodyRetrieval(item)
    ? item.source?.hospital_or_morgue
    : item.source?.serial_num

/**
 * The completion timestamp for a task lives on the source model, on a different
 * column per role (carpenter → carpented, painter → painted, …).
 */
const taskDate = (payroll: Payroll, item: PayrollItem) => {
  switch (payroll.role?.name) {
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

const recordedBy = (payment: PayrollPayment) => {
  const by = payment.created_by

  if (!by || typeof by === "string") return "—"

  return `${by.f_name} ${by.l_name}`.trim()
}

const PayrollDetails = () => {
  const payroll = useLoaderData<Payroll>()
  const back = useGoBack()
  const revalidator = useRevalidator()

  // Deductions and bonuses are only editable while the payroll is still a draft
  // and can only be paid once it has been finalized.
  const [adjustmentKind, setAdjustmentKind] = useState<"deduction" | "bonus">(
    "deduction"
  )
  const [openAdjustment, setOpenAdjustment] = useState<boolean>(false)
  const [openPayment, setOpenPayment] = useState<boolean>(false)

  if (!payroll?.id) {
    return (
      <div className="p-5">
        <div className="px-2 py-5">
          <Button className="cursor-pointer" onClick={back}>
            <ArrowLeftIcon className="h-5 w-5" />
          </Button>
        </div>
        <div className="mt-55 flex min-h-screen flex-col items-center">
          <ArchiveX className="size-8" />
          <p className="mt-5 text-2xl font-bold">Payroll not found</p>
        </div>
      </div>
    )
  }

  const items = payroll.payroll_items ?? []
  const payments = payroll.payments ?? []
  const deductions = payroll.deductions ?? []
  const bonuses = payroll.bonuses ?? []
  const period = payroll.payroll_period ?? null

  const canAdjust = payroll.status === "draft"
  const canPay = payroll.status === "finalized"

  const tasksTotal = items.reduce((sum, item) => sum + Number(item.amount), 0)
  const paidTotal = payments.reduce(
    (sum, payment) => sum + Number(payment.amount),
    0
  )
  const balance = Math.max(Number(payroll.net_amount) - paidTotal, 0)

  const employeeName = payroll.employee
    ? `${payroll.employee.f_name} ${payroll.employee.l_name}`.trim()
    : "Unknown employee"

  const openAdjustmentFor = (kind: "deduction" | "bonus") => {
    setAdjustmentKind(kind)
    setOpenAdjustment(true)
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
        {/* Hero header — payroll identity + all stats */}
        <div className="relative mb-6 overflow-hidden rounded-2xl border bg-gradient-to-br from-muted/60 via-background to-background p-6 sm:p-8">
          <div
            aria-hidden
            className="pointer-events-none absolute -top-16 -right-16 h-48 w-48 rounded-full bg-primary opacity-20 blur-3xl"
          />

          <div className="relative flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
            <div className="space-y-3">
              <div>
                <p className="text-xs font-medium tracking-[0.2em] text-muted-foreground uppercase">
                  Payroll Details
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
                  {payroll.role?.display_name ?? "—"}
                </Badge>
                <Badge
                  variant="outline"
                  className={cn(
                    "gap-1.5 rounded-full text-xs font-medium",
                    statusStyle(payroll.status)
                  )}
                >
                  {renderStatusIcon(payroll.status)}
                  {statusLabel(payroll.status)}
                </Badge>
                {period && (
                  <Badge
                    variant="secondary"
                    className="gap-1.5 rounded-full text-xs font-medium"
                  >
                    <CalendarDays className="h-3 w-3" />
                    Week of {formatWeekRange(period.start_date)}
                  </Badge>
                )}
              </div>
            </div>

            {/* Editing actions — a draft can be adjusted, a finalized payroll can be paid. */}
            {(canAdjust || canPay) && (
              <div className="flex flex-wrap gap-2">
                {canAdjust && (
                  <>
                    <Button
                      size="sm"
                      variant="outline"
                      className="cursor-pointer"
                      onClick={() => openAdjustmentFor("deduction")}
                    >
                      <Plus className="mr-1 h-3.5 w-3.5" />
                      Add Deduction
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="cursor-pointer"
                      onClick={() => openAdjustmentFor("bonus")}
                    >
                      <Gift className="mr-1 h-3.5 w-3.5" />
                      Add Bonus
                    </Button>
                  </>
                )}

                {canPay && (
                  <Button
                    size="sm"
                    className="cursor-pointer"
                    onClick={() => setOpenPayment(true)}
                  >
                    <Banknote className="mr-1 h-3.5 w-3.5" />
                    Record Payment
                  </Button>
                )}
              </div>
            )}
          </div>

          {/* Pay strip — primary info */}
          <div className="relative mt-8 grid grid-cols-2 gap-px overflow-hidden rounded-xl border bg-border lg:grid-cols-4">
            <Stat
              label="Gross"
              value={formatPeso(payroll.gross_amount)}
              icon={CircleDollarSign}
            />
            <Stat
              label="Deductions"
              value={`−${formatPeso(payroll.total_deductions)}`}
              icon={Percent}
              valueClassName={
                Number(payroll.total_deductions) > 0
                  ? "text-red-600 dark:text-red-400"
                  : undefined
              }
            />
            <Stat
              label="Bonuses"
              value={`+${formatPeso(payroll.total_bonuses)}`}
              icon={Gift}
              valueClassName={
                Number(payroll.total_bonuses) > 0
                  ? "text-green-600 dark:text-green-500"
                  : undefined
              }
            />
            <Stat
              label="Net Pay"
              value={formatPeso(payroll.net_amount)}
              icon={Wallet}
              valueClassName="text-lg sm:text-xl text-primary"
            />
          </div>

          {/* Settlement strip — secondary */}
          <div className="relative mt-3 grid grid-cols-3 gap-px overflow-hidden rounded-xl border bg-border">
            <Stat
              label="Tasks"
              value={String(payroll.task_count)}
              icon={ListChecks}
            />
            <Stat
              label="Paid"
              value={formatPeso(paidTotal)}
              icon={Banknote}
              valueClassName="text-green-600 dark:text-green-500"
            />
            <Stat
              label="Balance"
              value={formatPeso(balance)}
              icon={Coins}
              valueClassName={
                balance > 0
                  ? "text-amber-600 dark:text-amber-500"
                  : "text-green-600 dark:text-green-500"
              }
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
            {items.length} task{items.length === 1 ? "" : "s"} ·{" "}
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
                  No completed tasks were found for this payroll.
                </p>
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/50 hover:bg-muted/50">
                    <TableHead className="w-[190px] pl-5">Date</TableHead>
                    <TableHead>Task</TableHead>
                    <TableHead className="w-[130px]">Rate Type</TableHead>
                    <TableHead className="w-[130px] text-right">Rate</TableHead>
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
                        {formatMoment(taskDate(payroll, item))}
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
                      colSpan={4}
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

        {/* Payment Records */}
        <div className="mb-4 flex items-baseline justify-between">
          <h2 className="flex items-center gap-2 text-lg font-semibold tracking-tight">
            <Receipt className="h-4 w-4 text-muted-foreground" />
            Payment Records
          </h2>
          <span className="text-xs text-muted-foreground">
            {payments.length} payment{payments.length === 1 ? "" : "s"} ·{" "}
            {formatPeso(paidTotal)} paid
          </span>
        </div>

        <Card className="mb-8 gap-0 overflow-hidden py-0">
          <CardContent className="p-0">
            {payments.length === 0 ? (
              <div className="flex flex-col items-center gap-2 py-16 text-center text-muted-foreground">
                <Receipt className="h-12 w-12 opacity-30" />
                <p className="text-lg font-medium">No payments recorded</p>
                <p className="text-sm">This payroll has not been paid yet.</p>
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/50 hover:bg-muted/50">
                    <TableHead className="w-[150px] pl-5">Date</TableHead>
                    <TableHead className="w-[110px]">Type</TableHead>
                    <TableHead className="w-[170px]">Reference</TableHead>
                    <TableHead className="w-[200px]">Bank / Account</TableHead>
                    <TableHead className="w-[180px]">Recorded By</TableHead>
                    <TableHead>Remarks</TableHead>
                    <TableHead className="w-[140px] pr-5 text-right">
                      Amount
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {payments.map((payment) => {
                    const isCheque = payment.type === "cheque"
                    const reference = isCheque
                      ? payment.cheque_number
                      : payment.invoice_number
                    const bank = [payment.bank_name, payment.account_number]
                      .filter(Boolean)
                      .join(" · ")

                    return (
                      <TableRow
                        key={payment.id}
                        className="transition-colors hover:bg-muted/30"
                      >
                        <TableCell className="pl-5 text-sm whitespace-nowrap">
                          {formatMoment(payment.paid_at)}
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant={isCheque ? "secondary" : "outline"}
                            className="gap-1.5 rounded-full text-xs font-medium capitalize"
                          >
                            {isCheque ? (
                              <FileText className="h-3 w-3" />
                            ) : (
                              <Banknote className="h-3 w-3" />
                            )}
                            {payment.type}
                          </Badge>
                        </TableCell>
                        <TableCell className="font-mono text-xs">
                          {reference ?? "—"}
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">
                          {bank || "—"}
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">
                          {recordedBy(payment)}
                        </TableCell>
                        <TableCell className="text-sm break-words whitespace-normal text-muted-foreground">
                          {payment.remarks ?? "—"}
                        </TableCell>
                        <TableCell className="pr-5 text-right text-sm font-semibold tabular-nums">
                          {formatPeso(payment.amount)}
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
                <TableFooter>
                  <TableRow className="hover:bg-transparent">
                    <TableCell
                      colSpan={6}
                      className="pl-5 text-xs font-semibold tracking-wider text-muted-foreground uppercase"
                    >
                      Remaining Balance
                    </TableCell>
                    <TableCell className="pr-5 text-right font-semibold tabular-nums">
                      {formatPeso(balance)}
                    </TableCell>
                  </TableRow>
                </TableFooter>
              </Table>
            )}
          </CardContent>
        </Card>

        {/* Deductions & Bonuses — the two lists that make up the adjustments */}
        <div className="mb-4 flex items-baseline justify-between">
          <h2 className="flex items-center gap-2 text-lg font-semibold tracking-tight">
            <Percent className="h-4 w-4 text-muted-foreground" />
            Deductions & Bonuses
          </h2>
          {!canAdjust && payroll.status !== "void" && (
            <span className="text-xs text-muted-foreground">
              Locked — only draft payrolls can be edited.
            </span>
          )}
        </div>

        <div className="mb-8 grid grid-cols-1 gap-4 lg:grid-cols-2">
          <AdjustmentCard
            title="Deductions"
            rows={deductions}
            tone="negative"
            emptyHint="No deductions applied to this payroll."
            icon={Percent}
          />

          <AdjustmentCard
            title="Bonuses"
            rows={bonuses}
            tone="positive"
            emptyHint="No bonuses applied to this payroll."
            icon={Gift}
          />
        </div>

        {/* Payroll information */}
        <div className="mb-4 flex items-baseline justify-between">
          <h2 className="flex items-center gap-2 text-lg font-semibold tracking-tight">
            <Wallet className="h-4 w-4 text-muted-foreground" />
            Payroll Information
          </h2>
        </div>

        <Card className="gap-4 py-6">
          <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <InfoRow
              label="Employee"
              value={employeeName}
              hint={
                payroll.employee?.code ? `#${payroll.employee.code}` : undefined
              }
            />
            <InfoRow label="Role" value={payroll.role?.display_name ?? "—"} />
            <InfoRow
              label="Payroll Week"
              value={period ? formatWeekRange(period.start_date) : "—"}
              hint={period ? `Ends ${period.end_date}` : undefined}
            />
            <InfoRow
              label="Period Status"
              value={
                period
                  ? period.status.charAt(0).toUpperCase() +
                    period.status.slice(1)
                  : "—"
              }
            />
            <InfoRow
              label="Payroll Status"
              value={statusLabel(payroll.status)}
            />
            <InfoRow
              label="Generated"
              value={formatMoment(payroll.created_at)}
            />
          </CardContent>
        </Card>
      </div>

      <PayrollAdjustmentDialog
        key={`${payroll.id}-${adjustmentKind}`}
        open={openAdjustment}
        setOpen={setOpenAdjustment}
        payroll={payroll}
        kind={adjustmentKind}
        onSuccess={() => revalidator.revalidate()}
      />

      <PaymentDialog
        key={payroll.id}
        open={openPayment}
        setOpen={setOpenPayment}
        payroll={payroll}
        onSuccess={() => revalidator.revalidate()}
      />
    </div>
  )
}

function AdjustmentCard({
  title,
  rows,
  tone,
  emptyHint,
  icon: Icon,
}: {
  title: string
  rows: PayrollAdjustment[]
  tone: "negative" | "positive"
  emptyHint: string
  icon: ComponentType<{ className?: string }>
}) {
  const total = rows.reduce((sum, row) => sum + Number(row.amount), 0)

  const toneClassName =
    tone === "negative"
      ? "text-red-600 dark:text-red-400"
      : "text-green-600 dark:text-green-500"

  return (
    <Card className="gap-0 overflow-hidden py-0">
      <div className="flex items-center justify-between border-b bg-muted/40 px-5 py-3">
        <h3 className="flex items-center gap-2 text-sm font-semibold tracking-wide text-muted-foreground uppercase">
          <Icon className="h-3.5 w-3.5" />
          {title}
        </h3>
        <span
          className={cn("text-sm font-semibold tabular-nums", toneClassName)}
        >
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
                  <TableCell
                    className={cn(
                      "pr-5 text-right text-sm font-semibold tabular-nums",
                      toneClassName
                    )}
                  >
                    {tone === "negative" ? "−" : "+"}
                    {formatPeso(row.amount)}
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
                  Total {title}
                </TableCell>
                <TableCell
                  className={cn(
                    "pr-5 text-right font-semibold tabular-nums",
                    toneClassName
                  )}
                >
                  {tone === "negative" ? "−" : "+"}
                  {formatPeso(total)}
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

export default PayrollDetails
