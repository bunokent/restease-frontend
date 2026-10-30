import { Percent } from "lucide-react"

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
import type { PayrollAdjustment } from "@/types/hris.type.ts"

interface Props {
  rows: PayrollAdjustment[]
  emptyHint: string
}

const formatPeso = (value: string | number) =>
  `₱${Number(value).toLocaleString("en-PH", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`

/**
 * The deduction line items of a payslip, with their running total.
 */
const PayslipDeductionsCard = ({ rows, emptyHint }: Props) => {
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
                <TableHead>Name</TableHead>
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
                    {row.name}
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

export default PayslipDeductionsCard
