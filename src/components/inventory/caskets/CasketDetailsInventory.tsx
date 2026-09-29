import { Link } from "react-router-dom"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  History,
  ShoppingCart,
  RefreshCw,
  ArrowUp,
  ArrowDown,
  Link2,
  Boxes,
  Hash,
  AlertTriangle,
  Palette,
  Ruler,
  Factory,
} from "lucide-react"
import type { Casket } from "@/types/inventory.type.ts"
import { format } from "date-fns"
import { useAuth } from "@/contexts/AuthContext"
import { cn } from "@/lib/utils"
import { AdjustCasketInventoryDialog } from "./AdjustCasketInventoryDialog"

interface CasketDetailsInventoryProps {
  casket: Casket | null
}

/**
 * Formats a number by dropping trailing zeros.
 * 2.00 → "2", 2.50 → "2.5", 2.25 → "2.25", -1.50 → "-1.5"
 */
function formatQty(value: number): string {
  return parseFloat(value.toFixed(2)).toString()
}

export function CasketDetailsInventory({
  casket,
}: CasketDetailsInventoryProps) {
  const [openAdjust, setOpenAdjust] = useState(false)
  const [currentCasket, setCurrentCasket] = useState<Casket | null>(casket)
  const selectedCasket = currentCasket ?? casket
  const logs = casket?.casket_inventory_logs || []
  const { user } = useAuth()

  const filteredLogs = logs.filter((log) => {
    const type = log.type?.toLowerCase()
    return (
      type === "case" ||
      type === "delivery" ||
      type === "adjustment" ||
      type === "manufactured"
    )
  })

  const sortedLogs = [...filteredLogs].sort(
    (a, b) =>
      new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  )

  const getTypeBadgeVariant = (type: string) => {
    switch (type?.toLowerCase()) {
      case "delivery":
        return "default"
      case "adjustment":
        return "secondary"
      case "case":
        return "outline"
      case "manufactured":
        return "default"
      default:
        return "outline"
    }
  }

  const getTypeIcon = (type: string) => {
    switch (type?.toLowerCase()) {
      case "delivery":
        return <ShoppingCart className="h-4 w-4" />
      case "adjustment":
        return <RefreshCw className="h-4 w-4" />
      case "case":
        return <Boxes className="h-4 w-4" />
      case "manufactured":
        return <Factory className="h-4 w-4" />
      default:
        return <History className="h-4 w-4" />
    }
  }

  const getTypeLabel = (type: string) => {
    switch (type?.toLowerCase()) {
      case "delivery":
        return "Delivery"
      case "adjustment":
        return "Stock Adjustment"
      case "case":
        return "Case"
      case "manufactured":
        return "Manufactured"
      default:
        return type || "N/A"
    }
  }

  const getChangeColor = (change: number) => {
    if (change > 0) return "text-green-600"
    if (change < 0) return "text-red-600"
    return "text-muted-foreground"
  }

  const getChangeIcon = (change: number) => {
    if (change > 0) return <ArrowUp className="h-4 w-4" />
    if (change < 0) return <ArrowDown className="h-4 w-4" />
    return null
  }

  const formatDate = (date: string) => {
    try {
      return format(new Date(date), "MMM d, yyyy h:mm a")
    } catch {
      return date
    }
  }

  const formatCurrency = (value: number) =>
    new Intl.NumberFormat("en-PH", {
      style: "currency",
      currency: "PHP",
    }).format(value)

  const totalCases = sortedLogs
    .filter((log) => log.type?.toLowerCase() === "case")
    .reduce((sum, log) => sum + Number(log.quantity_change), 0)

  const totalDeliveries = sortedLogs
    .filter((log) => log.type?.toLowerCase() === "delivery")
    .reduce((sum, log) => sum + Number(log.quantity_change), 0)

  const totalAdjustments = sortedLogs
    .filter((log) => log.type?.toLowerCase() === "adjustment")
    .reduce((sum, log) => sum + Number(log.quantity_change), 0)

  const totalManufactured = sortedLogs
    .filter((log) => log.type?.toLowerCase() === "manufactured")
    .reduce((sum, log) => sum + Number(log.quantity_change), 0)

  const isLowStock =
    casket?.rop != null && casket?.stock != null && casket.stock <= casket.rop
  const accentColor = isLowStock ? "bg-destructive" : "bg-primary"

  const displayName = casket?.type
    ? casket.type.charAt(0).toUpperCase() + casket.type.slice(1)
    : "N/A"

  return (
    <>
      {/* Hero header — casket identity + all stats */}
      <div className="relative mb-6 overflow-hidden rounded-2xl border bg-gradient-to-br from-muted/60 via-background to-background p-6 sm:p-8">
        <div
          aria-hidden
          className={cn(
            "pointer-events-none absolute -top-16 -right-16 h-48 w-48 rounded-full opacity-20 blur-3xl",
            accentColor
          )}
        />

        <div className="relative flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-3">
            {isLowStock && (
              <div className="flex flex-wrap items-center gap-2">
                <Badge
                  variant="destructive"
                  className="gap-1.5 rounded-full text-xs font-medium"
                >
                  <AlertTriangle className="h-3 w-3" />
                  Low stock
                </Badge>
              </div>
            )}

            <div>
              <p className="text-xs font-medium tracking-[0.2em] text-muted-foreground uppercase">
                Casket Inventory
              </p>
              <h1 className="mt-1 font-mono text-3xl font-semibold tracking-tight sm:text-4xl">
                {displayName}
              </h1>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {casket?.color && (
                <Badge
                  variant="outline"
                  className="gap-1.5 rounded-full text-xs font-medium capitalize"
                >
                  <Palette className="h-3 w-3" />
                  {casket.color}
                </Badge>
              )}
              {casket?.size && (
                <Badge
                  variant="secondary"
                  className="gap-1.5 rounded-full text-xs font-medium capitalize"
                >
                  <Ruler className="h-3 w-3" />
                  {casket.size}
                </Badge>
              )}
            </div>
          </div>

          <Button
            type="button"
            variant="outline"
            className="relative w-full sm:w-auto"
            onClick={() => {
              setCurrentCasket(casket)
              setOpenAdjust(true)
            }}
            disabled={!casket}
          >
            <RefreshCw className="mr-2 h-4 w-4" />
            Adjust Stock
          </Button>
        </div>

        {/* Stock strip — primary info */}
        <div className="relative mt-8 grid grid-cols-3 gap-px overflow-hidden rounded-xl border bg-border">
          <Stat
            label="Current Stock"
            value={String(casket?.stock ?? 0)}
            icon={Boxes}
            valueClassName={cn(
              "text-lg sm:text-xl",
              isLowStock ? "text-destructive" : "text-primary"
            )}
          />
          <Stat
            label="Reorder Point"
            value={String(casket?.rop ?? 0)}
            icon={AlertTriangle}
            valueClassName="text-lg sm:text-xl text-amber-600"
          />
          <Stat
            label="Price"
            value={formatCurrency(casket?.price ?? 0)}
            icon={Hash}
            valueClassName="text-lg sm:text-xl"
          />
        </div>

        {/* Transaction summary strip — secondary */}
        <div className="relative mt-3 grid grid-cols-2 gap-px overflow-hidden rounded-xl border bg-border sm:grid-cols-4">
          <Stat
            label="Cases"
            value={`${totalCases >= 0 ? "+" : ""}${formatQty(totalCases)}`}
            icon={Boxes}
          />
          <Stat
            label="Deliveries"
            value={`+${formatQty(totalDeliveries)}`}
            icon={ShoppingCart}
            valueClassName="text-green-600"
          />
          <Stat
            label="Adjustments"
            value={`${totalAdjustments >= 0 ? "+" : ""}${formatQty(totalAdjustments)}`}
            icon={RefreshCw}
            valueClassName="text-blue-600"
          />
          <Stat
            label="Manufactured"
            value={`${totalManufactured >= 0 ? "+" : ""}${formatQty(totalManufactured)}`}
            icon={Factory}
            valueClassName="text-primary"
          />
        </div>
      </div>

      {/* Transaction History — full width */}
      <div className="mb-4 flex items-baseline justify-between">
        <h2 className="flex items-center gap-2 text-lg font-semibold tracking-tight">
          <History className="h-4 w-4 text-muted-foreground" />
          Transaction History
        </h2>
        <span className="text-xs text-muted-foreground">
          {sortedLogs.length} record{sortedLogs.length === 1 ? "" : "s"}
        </span>
      </div>

      <Card className="gap-0 overflow-hidden py-0">
        <CardContent className="p-0">
          {sortedLogs.length === 0 ? (
            <div className="flex flex-col items-center gap-2 py-16 text-center text-muted-foreground">
              <History className="h-12 w-12 opacity-30" />
              <p className="text-lg font-medium">No transactions found</p>
              <p className="text-sm">
                This casket hasn't had any inventory movements yet.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/50 hover:bg-muted/50">
                    <TableHead className="w-[180px]">Date</TableHead>
                    <TableHead className="w-[200px]">Type</TableHead>
                    <TableHead className="w-[140px] text-right">
                      Change
                    </TableHead>
                    <TableHead className="w-[180px]">Reference</TableHead>
                    <TableHead>Note</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {sortedLogs.map((log) => {
                    const change = Number(log.quantity_change)
                    const isPositive = change > 0
                    const type = log.type?.toLowerCase() || ""

                    const anyLog = log as unknown as {
                      delivery_id?: string
                      request_id?: string
                      delivery?: { delivery_number?: string }
                      request?: { request_number?: string }
                    }

                    return (
                      <TableRow key={log.id} className="hover:bg-muted/30">
                        <TableCell className="text-sm whitespace-nowrap">
                          {formatDate(log.created_at)}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            {getTypeIcon(log.type)}
                            <Badge
                              variant={getTypeBadgeVariant(log.type)}
                              className="capitalize"
                            >
                              {getTypeLabel(log.type)}
                            </Badge>
                          </div>
                        </TableCell>
                        <TableCell className="text-right">
                          <span
                            className={cn(
                              "inline-flex items-center gap-1 font-mono font-medium tabular-nums",
                              getChangeColor(change)
                            )}
                          >
                            {getChangeIcon(change)}
                            {isPositive ? "+" : ""}
                            {formatQty(change)}
                          </span>
                        </TableCell>
                        <TableCell>
                          {type === "delivery" && anyLog.delivery_id && (
                            <Link
                              to={`/${user?.active_role === "property_custodian" ? "pc" : user?.active_role}/deliveries/${anyLog.delivery_id}`}
                              className="cursor-pointer hover:underline"
                            >
                              <div className="flex items-center gap-1 text-sm">
                                <Link2 className="h-3.5 w-3.5 text-muted-foreground" />
                                <span className="font-mono text-xs">
                                  {anyLog.delivery?.delivery_number ?? "—"}
                                </span>
                              </div>
                            </Link>
                          )}
                          {type === "request" && anyLog.request_id && (
                            <div className="flex items-center gap-1 text-sm">
                              <Link2 className="h-3.5 w-3.5 text-muted-foreground" />
                              <span className="font-mono text-xs">
                                {anyLog.request?.request_number ?? "—"}
                              </span>
                            </div>
                          )}
                          {type !== "delivery" && type !== "request" && (
                            <span className="text-sm text-muted-foreground">
                              —
                            </span>
                          )}
                        </TableCell>
                        <TableCell>
                          {log.note ? (
                            <span className="text-sm break-words whitespace-pre-wrap text-muted-foreground">
                              {log.note}
                            </span>
                          ) : (
                            <span className="text-sm text-muted-foreground/50">
                              No note
                            </span>
                          )}
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      <AdjustCasketInventoryDialog
        open={openAdjust}
        setOpen={setOpenAdjust}
        currentCasket={selectedCasket}
      />
    </>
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
