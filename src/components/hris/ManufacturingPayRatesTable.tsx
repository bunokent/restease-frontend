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
import { Boxes, Hammer, Palette, PenTool, Settings2 } from "lucide-react"
import type { PayRate, PayRateCasket, PayRateRole } from "@/types/hris.type.ts"
import { parseISO } from "date-fns"
import { cn } from "@/lib/utils"

interface Props {
  caskets: PayRateCasket[]
  payRates: PayRate[]
  manufacturingRoles: PayRateRole[]
  onManage: (casket: PayRateCasket) => void
}

const formatPeso = (value: number | string) =>
  `₱${Number(value).toLocaleString("en-PH", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`

const ROLE_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  carpenter: Hammer,
  painter: Palette,
  designer: PenTool,
}

/** The rate in effect today for a casket + role, or null. */
function activeRate(
  payRates: PayRate[],
  casketId: number,
  roleId: number
): PayRate | null {
  const today = new Date()
  today.setHours(0, 0, 0, 0)

  const matches = payRates.filter((rate) => {
    if (rate.casket_id !== casketId || rate.role_id !== roleId) return false

    const from = parseISO(rate.effective_from)
    const to = rate.effective_to ? parseISO(rate.effective_to) : null

    return from <= today && (!to || to >= today)
  })

  if (matches.length === 0) return null

  return matches.sort((a, b) =>
    a.effective_from < b.effective_from ? 1 : -1
  )[0]
}

/**
 * The manufacturing team's pay rates, one row per casket. Each casket carries
 * its own carpenter / painter / designer rate, so the table joins every
 * casket to its currently-in-effect rates.
 */
const ManufacturingPayRatesTable = ({
  caskets,
  payRates,
  manufacturingRoles,
  onManage,
}: Props) => {
  const isEmpty = caskets.length === 0

  return (
    <div className="overflow-hidden rounded-xl border bg-card shadow-sm">
      {/* Header */}
      <div className="flex items-center justify-between gap-4 border-b px-5 py-3">
        <div>
          <h2 className="flex items-center gap-2 text-sm font-semibold tracking-wide text-muted-foreground uppercase">
            <Boxes className="h-4 w-4" />
            Manufacturing Team Pay Rates
          </h2>
          <p className="text-xs text-muted-foreground">
            {isEmpty
              ? "No manufactured caskets found."
              : `${caskets.length} casket${caskets.length === 1 ? "" : "s"} · rates are set per casket`}
          </p>
        </div>
      </div>

      {isEmpty ? (
        <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
          <div className="mb-5 rounded-full bg-blue-50 p-4 dark:bg-blue-900/20">
            <Boxes
              className="h-10 w-10 text-blue-500 dark:text-blue-400"
              strokeWidth={1.5}
            />
          </div>
          <h3 className="mb-1 text-base font-semibold text-foreground">
            No Manufactured Caskets
          </h3>
          <p className="max-w-sm text-sm text-muted-foreground">
            Manufacturing pay rates apply to caskets built in-house. Add a
            non-purchasable casket to set its rates.
          </p>
        </div>
      ) : (
        <Table>
          <TableHeader>
            <TableRow className="border-b bg-muted/40 hover:bg-muted/40">
              <TableHead className="h-12 pl-5 text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                Casket
              </TableHead>
              {manufacturingRoles.map((role) => (
                <TableHead
                  key={role.id}
                  className="h-12 text-xs font-semibold tracking-wider text-muted-foreground uppercase"
                >
                  {role.display_name}
                </TableHead>
              ))}
              <TableHead className="h-12 pr-5 text-right text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                Actions
              </TableHead>
            </TableRow>
          </TableHeader>

          <TableBody>
            {caskets.map((casket) => (
              <TableRow
                key={casket.id}
                className="group border-b transition-colors last:border-0 hover:bg-muted/40"
              >
                <TableCell className="pl-5">
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground transition-colors group-hover:bg-primary/10 group-hover:text-primary">
                      <Boxes className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-foreground">
                        {casket.name}
                      </p>
                      <p className="truncate text-[11px] text-muted-foreground">
                        {casket.color} · {casket.size}
                      </p>
                    </div>
                  </div>
                </TableCell>

                {manufacturingRoles.map((role) => {
                  const rate = activeRate(payRates, casket.id, role.id)
                  const Icon = ROLE_ICONS[role.name] ?? Hammer

                  return (
                    <TableCell key={role.id}>
                      {rate ? (
                        <span
                          className={cn(
                            "inline-flex items-center gap-1.5 font-medium text-foreground tabular-nums"
                          )}
                        >
                          <Icon className="h-3.5 w-3.5 text-muted-foreground" />
                          {formatPeso(rate.day_rate)}
                        </span>
                      ) : (
                        <Badge
                          variant="outline"
                          className="rounded-full border-dashed text-[11px] font-normal text-muted-foreground"
                        >
                          No active rate
                        </Badge>
                      )}
                    </TableCell>
                  )
                })}

                <TableCell className="pr-5 text-right">
                  <Button
                    size="sm"
                    variant="outline"
                    className="cursor-pointer"
                    onClick={() => onManage(casket)}
                  >
                    <Settings2 className="mr-1 h-3.5 w-3.5" />
                    Manage Rates
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </div>
  )
}

export default ManufacturingPayRatesTable
