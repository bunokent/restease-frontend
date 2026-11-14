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
  CheckCircle2,
  Download,
  Eye,
  Lock,
  PencilLine,
  ReceiptText,
  Wallet,
} from "lucide-react"
import type { Payslip, PayrollPeriod } from "@/types/hris.type.ts"
import { formatPeriodRange } from "@/lib/week.ts"

interface Props {
  payslips: Payslip[]
  period: PayrollPeriod | null
  finalizingId: string | null
  downloadingId: string | null
  onView: (payslip: Payslip) => void
  onEditDeductions: (payslip: Payslip) => void
  onFinalize: (payslip: Payslip) => void
  onMarkReceived: (payslip: Payslip) => void
  onDownload: (payslip: Payslip) => void
}

type PayslipStatus = "draft" | "finalized" | "received" | "void"

const STATUS_STYLES: Record<PayslipStatus, string> & { paid?: string } = {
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

const formatPeso = (value: string | number) =>
  `₱${Number(value).toLocaleString("en-PH", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`

const employeeName = (payslip: Payslip) => {
  const employee = payslip.employee

  if (!employee) return "—"

  return `${employee.f_name} ${employee.l_name}`
}

const PayrollTable = ({
  payslips,
  period,
  finalizingId,
  downloadingId,
  onView,
  onEditDeductions,
  onFinalize,
  onMarkReceived,
  onDownload,
}: Props) => {
  const isEmpty = payslips.length === 0

  return (
    <div className="overflow-hidden rounded-xl border bg-card shadow-sm">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b px-5 py-3">
        <div>
          <h2 className="text-sm font-semibold tracking-wide text-muted-foreground uppercase">
            Payslips
          </h2>
          <p className="text-xs text-muted-foreground">
            {period
              ? `${formatPeriodRange(period.start_date, period.end_date)} · ${
                  isEmpty
                    ? "no payslips yet"
                    : `${payslips.length} payslip${payslips.length === 1 ? "" : "s"}`
                }`
              : "No period generated for this range yet."}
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
            No Payslips Found
          </h3>
          <p className="max-w-sm text-sm text-muted-foreground">
            {period?.status === "closed"
              ? "This payroll period is already closed."
              : "Generate drafts to create this role's payslips from the period's finished tasks."}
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
            {payslips.map((payslip) => {
              const isDraft = payslip.status === "draft"
              const isFinalized = payslip.status === "finalized"
              const isReceived = payslip.status === "received"
              const isFinalizing = finalizingId === payslip.id
              const isDownloading = downloadingId === payslip.id

              return (
                <TableRow
                  key={payslip.id}
                  className="border-b transition-colors last:border-0 hover:bg-muted/40"
                >
                  <TableCell className="pl-5">
                    <p className="font-medium text-foreground">
                      {employeeName(payslip)}
                    </p>
                    <p className="font-mono text-xs text-muted-foreground">
                      {payslip.payslip_number ?? "—"}
                    </p>
                  </TableCell>

                  <TableCell className="text-center text-sm text-muted-foreground tabular-nums">
                    {payslip.task_count}
                  </TableCell>

                  <TableCell className="text-right text-sm text-foreground tabular-nums">
                    {formatPeso(payslip.gross_amount)}
                  </TableCell>

                  <TableCell className="text-right font-semibold text-foreground tabular-nums">
                    {formatPeso(payslip.net_amount)}
                  </TableCell>

                  <TableCell className="text-center">
                    <Badge
                      variant="outline"
                      className={`rounded-full text-xs font-medium ${statusStyle(payslip.status)}`}
                    >
                      {statusLabel(payslip.status)}
                    </Badge>
                  </TableCell>

                  <TableCell className="pr-5 text-right">
                    <div className="flex flex-wrap items-center justify-end gap-1.5">
                      <Button
                        size="sm"
                        variant="outline"
                        className="cursor-pointer"
                        onClick={() => onView(payslip)}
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
                            onClick={() => onEditDeductions(payslip)}
                          >
                            <PencilLine className="mr-1 h-3.5 w-3.5" />
                            Deductions
                          </Button>
                          <Button
                            size="sm"
                            className="cursor-pointer"
                            disabled={isFinalizing}
                            onClick={() => onFinalize(payslip)}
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
                          onClick={() => onMarkReceived(payslip)}
                        >
                          <Wallet className="mr-1 h-3.5 w-3.5" />
                          Mark as Received
                        </Button>
                      )}

                      {(isFinalized || isReceived) && (
                        <Button
                          size="sm"
                          variant="outline"
                          className="cursor-pointer"
                          disabled={isDownloading}
                          onClick={() => onDownload(payslip)}
                        >
                          {isDownloading ? (
                            <Spinner className="spin-in" />
                          ) : (
                            <Download className="mr-1 h-3.5 w-3.5" />
                          )}
                          Download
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
