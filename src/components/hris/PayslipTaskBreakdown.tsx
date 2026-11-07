import {
  Card,
  CardContent,
} from "@/components/ui/card.tsx"
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table.tsx"
import type { Payslip, PayslipItem } from "@/types/hris.type.ts"
import { format, parseISO } from "date-fns"

interface Props {
  payslip: Payslip
}

const formatPeso = (value: string | number) =>
  `₱${Number(value).toLocaleString("en-PH", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`

/** Driver tasks are body retrievals or interment assignments; the rest are caskets. */
const isBodyRetrieval = (item: PayslipItem) =>
  item.source_type?.endsWith("BodyRetrievalRecord") ?? false

const isInterment = (item: PayslipItem) =>
  item.source_type?.endsWith("IntermentAssignment") ?? false

/** The casket a manufacturing task produced — its rate is per casket. */
const casketType = (item: PayslipItem) =>
  item.source?.casket_request?.casket?.type ?? null

const taskName = (item: PayslipItem) =>
  isBodyRetrieval(item)
    ? "Body Retrieval"
    : isInterment(item)
      ? "Interment Assignment"
      : (casketType(item) ?? "Manufactured Casket")

const taskReference = (item: PayslipItem) =>
  isBodyRetrieval(item)
    ? item.source?.hospital_or_morgue
    : isInterment(item)
      ? item.source?.funeral_case?.case_number
      : item.source?.serial_num

/**
 * The completion timestamp for a task lives on the source model, on a different
 * column per role (carpenter → carpented, painter → painted, …).
 */
const taskDate = (payslip: Payslip, item: PayslipItem) => {
  switch (payslip.role?.name ?? payslip.payroll_period?.role?.name) {
    case "driver":
      return isInterment(item)
        ? item.source?.completed_at
        : item.source?.arrived_at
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

/**
 * The task breakdown of a payslip — one row per finished task, priced at the
 * role's (or the casket's) rate. Drivers show hours worked.
 */
const PayslipTaskBreakdown = ({ payslip }: Props) => {
  const items = payslip.payslip_items ?? []
  const tasksTotal = items.reduce((sum, item) => sum + Number(item.amount), 0)

  // Drivers are paid by the hour (retrieved_at → arrived_at); their items
  // carry hours_worked. Manufacturing roles are paid per finished task.
  const isHourly = items.some((item) => item.hours_worked != null)

  return (
    <Card className="gap-0 overflow-hidden py-0">
      <CardContent className="p-0">
        {items.length === 0 ? (
          <p className="px-5 py-10 text-center text-sm text-muted-foreground">
            No tasks recorded for this payslip.
          </p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/30 hover:bg-muted/30">
                <TableHead className="w-12 pl-5">#</TableHead>
                <TableHead>Task</TableHead>
                <TableHead>Reference</TableHead>
                <TableHead>Date</TableHead>
                {isHourly && (
                  <TableHead className="text-right">Hours</TableHead>
                )}
                <TableHead>Rate</TableHead>
                <TableHead className="pr-5 text-right">Amount</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((item, index) => (
                <TableRow
                  key={item.id}
                  className="transition-colors hover:bg-muted/30"
                >
                  <TableCell className="pl-5 text-sm text-muted-foreground tabular-nums">
                    {index + 1}
                  </TableCell>
                  <TableCell className="text-sm font-medium">
                    {taskName(item)}
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {taskReference(item) || "—"}
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {taskDate(payslip, item)
                      ? format(
                          parseISO(taskDate(payslip, item) as string),
                          "MMM d, yyyy"
                        )
                      : "—"}
                  </TableCell>
                  {isHourly && (
                    <TableCell className="text-right text-sm tabular-nums">
                      {item.hours_worked ?? "—"}
                    </TableCell>
                  )}
                  <TableCell className="text-sm tabular-nums">
                    {item.rate_type
                      ? `${item.rate_type} • ${formatPeso(item.rate)}`
                      : formatPeso(item.rate)}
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
                  colSpan={isHourly ? 6 : 5}
                  className="pl-5 text-xs font-semibold tracking-wider text-muted-foreground uppercase"
                >
                  Total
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
  )
}

export default PayslipTaskBreakdown
