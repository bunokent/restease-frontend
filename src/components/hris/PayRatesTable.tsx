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
import { Edit, Plus, ReceiptText, Sun, Moon } from "lucide-react"
import type { PayRate } from "@/types/hris.type.ts"
import { format, parseISO } from "date-fns"

interface Props {
  payRates: PayRate[]
  roleLabel: string
  /** Hourly roles (drivers) are paid per hour worked, not per finished task. */
  hourly?: boolean
  onCreate: () => void
  onEdit: (payRate: PayRate) => void
}

type RateStatus = "active" | "scheduled" | "expired"

const STATUS_STYLES: Record<RateStatus, string> = {
  active:
    "bg-green-500/10 text-green-700 ring-green-500/20 dark:text-green-400",
  scheduled:
    "bg-amber-500/10 text-amber-700 ring-amber-500/20 dark:text-amber-400",
  expired: "bg-muted text-muted-foreground ring-border",
}

const STATUS_LABELS: Record<RateStatus, string> = {
  active: "Active",
  scheduled: "Scheduled",
  expired: "Expired",
}

function rateStatus(payRate: PayRate): RateStatus {
  const today = new Date()
  today.setHours(0, 0, 0, 0)

  const from = parseISO(payRate.effective_from)

  if (from > today) return "scheduled"

  if (payRate.effective_to && parseISO(payRate.effective_to) < today) {
    return "expired"
  }

  return "active"
}

const formatPeso = (value: number) =>
  `₱${value.toLocaleString("en-PH", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`

const formatDate = (value: string) => format(parseISO(value), "MMM d, yyyy")

const PayRatesTable = ({
  payRates,
  roleLabel,
  hourly = false,
  onCreate,
  onEdit,
}: Props) => {
  const isEmpty = payRates.length === 0

  const rateUnit = hourly ? " (per hour)" : ""

  return (
    <div className="overflow-hidden rounded-xl border bg-card shadow-sm">
      {/* Header */}
      <div className="flex items-center justify-between gap-4 border-b px-5 py-3">
        <div>
          <h2 className="text-sm font-semibold tracking-wide text-muted-foreground uppercase">
            {roleLabel} Pay Rate History
          </h2>
          <p className="text-xs text-muted-foreground">
            {isEmpty
              ? "No pay rates yet."
              : `${payRates.length} rate${payRates.length === 1 ? "" : "s"} on record`}
          </p>
        </div>

        <Button
          size="sm"
          className="cursor-pointer shadow-sm"
          onClick={onCreate}
        >
          <Plus className="mr-1 h-4 w-4" />
          New Pay Rate
        </Button>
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
            No Pay Rates Found
          </h3>
          <p className="max-w-sm text-sm text-muted-foreground">
            No pay rates have been set for {roleLabel} yet. Create one to start
            tracking {hourly ? "their hourly rates" : "their task-based rates"}.
          </p>
        </div>
      ) : (
        <Table>
          <TableHeader>
            <TableRow className="border-b bg-muted/40 hover:bg-muted/40">
              <TableHead className="h-12 pl-5 text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                Day Rate{rateUnit}
              </TableHead>
              <TableHead className="h-12 text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                Night Rate{rateUnit}
              </TableHead>
              <TableHead className="h-12 text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                Effective From
              </TableHead>
              <TableHead className="h-12 text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                Effective To
              </TableHead>
              <TableHead className="h-12 text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                Status
              </TableHead>
              <TableHead className="h-12 text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                Created By
              </TableHead>
              <TableHead className="h-12 pr-5 text-right text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                Actions
              </TableHead>
            </TableRow>
          </TableHeader>

          <TableBody>
            {payRates.map((payRate) => {
              const status = rateStatus(payRate)
              const createdBy = payRate.created_by

              return (
                <TableRow
                  key={payRate.id}
                  className="group border-b transition-colors last:border-0 hover:bg-muted/40"
                >
                  <TableCell className="pl-5">
                    <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
                      <Sun className="h-3.5 w-3.5 text-amber-500" />
                      {formatPeso(Number(payRate.day_rate))}
                    </span>
                  </TableCell>

                  <TableCell>
                    {payRate.night_rate !== null ? (
                      <span className="inline-flex items-center gap-1.5 text-foreground">
                        <Moon className="h-3.5 w-3.5 text-indigo-500" />
                        {formatPeso(Number(payRate.night_rate))}
                      </span>
                    ) : (
                      <span className="text-xs text-muted-foreground italic">
                        Flat rate
                      </span>
                    )}
                  </TableCell>

                  <TableCell className="text-sm text-muted-foreground">
                    {formatDate(payRate.effective_from)}
                  </TableCell>

                  <TableCell className="text-sm text-muted-foreground">
                    {payRate.effective_to ? (
                      formatDate(payRate.effective_to)
                    ) : (
                      <span className="text-xs text-muted-foreground italic">
                        Open-ended
                      </span>
                    )}
                  </TableCell>

                  <TableCell>
                    <Badge
                      variant="outline"
                      className={`rounded-full text-xs font-medium ${STATUS_STYLES[status]}`}
                    >
                      {STATUS_LABELS[status]}
                    </Badge>
                  </TableCell>

                  <TableCell className="text-sm text-muted-foreground">
                    {createdBy
                      ? `${createdBy.f_name} ${createdBy.l_name}`
                      : "—"}
                  </TableCell>

                  <TableCell className="pr-5 text-right">
                    <Button
                      size="icon"
                      variant="ghost"
                      title="Edit"
                      className="h-8 w-8 cursor-pointer rounded-lg text-muted-foreground transition-colors hover:bg-amber-50 hover:text-amber-600 dark:hover:bg-amber-950/40 dark:hover:text-amber-400"
                      onClick={() => onEdit(payRate)}
                    >
                      <Edit className="h-4 w-4" />
                      <span className="sr-only">Edit</span>
                    </Button>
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

export default PayRatesTable
