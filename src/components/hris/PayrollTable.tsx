import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table.tsx"
import { Badge } from "@/components/ui/badge.tsx"
import { Button } from "@/components/ui/button.tsx"
import { Spinner } from "@/components/ui/spinner.tsx"
import {
  BadgeCheck,
  Banknote,
  CheckCircle2,
  Eye,
  Lock,
  Plus,
  ReceiptText,
  PencilLine,
} from "lucide-react"
import type { Payroll, PayrollPeriod } from "@/types/hris.type.ts"
import { formatWeekRange } from "@/lib/week.ts"

interface Props {
  payrolls: Payroll[]
  period: PayrollPeriod | null
  finalizingId: string | null
  onView: (payroll: Payroll) => void
  onEditDeductions: (payroll: Payroll) => void
  onEditBonuses: (payroll: Payroll) => void
  onFinalize: (payroll: Payroll) => void
  onPay: (payroll: Payroll) => void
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

const formatPeso = (value: string | number) =>
  `₱${Number(value).toLocaleString("en-PH", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`

const employeeName = (payroll: Payroll) => {
  const employee = payroll.employee

  if (!employee) return "—"

  return `${employee.f_name} ${employee.l_name}`
}

const PayrollTable = ({
  payrolls,
  period,
  finalizingId,
  onView,
  onEditDeductions,
  onEditBonuses,
  onFinalize,
  onPay,
}: Props) => {
  const isEmpty = payrolls.length === 0

  return (
    <div className="overflow-hidden rounded-xl border bg-card shadow-sm">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b px-5 py-3">
        <div>
          <h2 className="text-sm font-semibold tracking-wide text-muted-foreground uppercase">
            Weekly Payroll
          </h2>
          <p className="text-xs text-muted-foreground">
            {period
              ? `Week of ${formatWeekRange(period.start_date)} · ${
                  isEmpty
                    ? "no payrolls yet"
                    : `${payrolls.length} payroll${payrolls.length === 1 ? "" : "s"}`
                }`
              : "No period generated for this week yet."}
          </p>
        </div>

        {period && !isEmpty && (
          <Badge
            variant="outline"
            className={`rounded-full text-xs font-medium ${
              period.status === "closed"
                ? STATUS_STYLES.void
                : STATUS_STYLES.paid
            }`}
          >
            {period.status === "closed" ? <Lock /> : <BadgeCheck />}
            {period.status.charAt(0).toUpperCase() +
              period.status.slice(1)}{" "}
            Period
          </Badge>
        )}
      </div>

      {isEmpty ? (
        <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
          <div className="mb-5 rounded-full bg-blue-50 p-4 dark:bg-blue-900/20">
            <ReceiptText
              className="h-10 w-10 text-blue-500 dark:text-blue-400"
              strokeWidth={1.5}
            />
          </div>
          <h3 className="mb-1 text-base font-semibold text-foreground">
            No Payrolls Found
          </h3>
          <p className="max-w-sm text-sm text-muted-foreground">
            {period?.status === "closed"
              ? "This week's payroll period is already closed."
              : "Generate drafts to create this role's payroll from the week's finished tasks."}
          </p>
        </div>
      ) : (
        <Table>
          <TableHeader>
            <TableRow className="border-b bg-muted/40 hover:bg-muted/40">
              <TableHead className="h-12 pl-5 text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                Employee
              </TableHead>
              <TableHead className="h-12 text-center text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                Tasks
              </TableHead>
              <TableHead className="h-12 text-right text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                Gross
              </TableHead>
              <TableHead className="h-12 text-right text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                Deductions
              </TableHead>
              <TableHead className="h-12 text-right text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                Net
              </TableHead>
              <TableHead className="h-12 text-center text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                Status
              </TableHead>
              <TableHead className="h-12 pr-5 text-right text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                Actions
              </TableHead>
            </TableRow>
          </TableHeader>

          <TableBody>
            {payrolls.map((payroll) => {
              const isDraft = payroll.status === "draft"
              const isFinalized = payroll.status === "finalized"
              const isFinalizing = finalizingId === payroll.id

              return (
                <TableRow
                  key={payroll.id}
                  className="border-b transition-colors last:border-0 hover:bg-muted/40"
                >
                  <TableCell className="pl-5 font-medium text-foreground">
                    {employeeName(payroll)}
                  </TableCell>

                  <TableCell className="text-center text-sm text-muted-foreground tabular-nums">
                    {payroll.task_count}
                  </TableCell>

                  <TableCell className="text-right text-sm text-foreground tabular-nums">
                    {formatPeso(payroll.gross_amount)}
                  </TableCell>

                  <TableCell className="text-right text-sm text-muted-foreground tabular-nums">
                    {Number(payroll.total_deductions) > 0 ? (
                      <span className="text-red-600 dark:text-red-400">
                        −{formatPeso(payroll.total_deductions)}
                      </span>
                    ) : (
                      "—"
                    )}
                  </TableCell>

                  <TableCell className="text-right font-semibold text-foreground tabular-nums">
                    {formatPeso(payroll.net_amount)}
                  </TableCell>

                  <TableCell className="text-center">
                    <Badge
                      variant="outline"
                      className={`rounded-full text-xs font-medium ${statusStyle(payroll.status)}`}
                    >
                      {statusLabel(payroll.status)}
                    </Badge>
                  </TableCell>

                  <TableCell className="pr-5 text-right">
                    <div className="flex flex-wrap items-center justify-end gap-1.5">
                      <Button
                        size="sm"
                        variant="outline"
                        className="cursor-pointer"
                        onClick={() => onView(payroll)}
                      >
                        <Eye className="mr-1 h-3.5 w-3.5" />
                        View
                      </Button>

                      {isDraft && (
                        <>
                          <Button
                            size="sm"
                            variant="outline"
                            className="cursor-pointer"
                            onClick={() => onEditDeductions(payroll)}
                          >
                            <PencilLine className="mr-1 h-3.5 w-3.5" />
                            Deductions
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            className="cursor-pointer"
                            onClick={() => onEditBonuses(payroll)}
                          >
                            <Plus className="mr-1 h-3.5 w-3.5" />
                            Bonus
                          </Button>
                          <Button
                            size="sm"
                            className="cursor-pointer"
                            disabled={isFinalizing}
                            onClick={() => onFinalize(payroll)}
                          >
                            {isFinalizing ? (
                              <Spinner className="spin-in" />
                            ) : (
                              <CheckCircle2 className="mr-1 h-3.5 w-3.5" />
                            )}
                            Finalize
                          </Button>
                        </>
                      )}

                      {isFinalized && (
                        <Button
                          size="sm"
                          className="cursor-pointer"
                          onClick={() => onPay(payroll)}
                        >
                          <Banknote className="mr-1 h-3.5 w-3.5" />
                          Record Payment
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      )}
    </div>
  )
}

export default PayrollTable
