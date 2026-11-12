import React, { useState } from "react"
import { Link, useSearchParams } from "react-router-dom"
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Package,
  History,
  ShoppingCart,
  FileText,
  RotateCcw,
  RefreshCw,
  ArrowUp,
  ArrowDown,
  Link2,
  Truck,
  Pencil,
  Edit,
  Boxes,
  Hash,
  AlertTriangle,
  Barcode,
  Image as ImageIcon,
  Maximize2,
} from "lucide-react"
import type { ItemDetail } from "@/types/purchasing.type.ts"
import { format } from "date-fns"
import { useAuth } from "@/contexts/AuthContext"
import { AdjustItemInventoryDialog } from "./AdjustItemInventoryDialog"
import UpdateItemInventory from "./UpdateItemInventory"
import { ItemImage } from "@/components/inventory/items/ItemImage"
import { ImageLightbox } from "@/components/ui/imageLightbox"
import { cn } from "@/lib/utils"

/** Build the public URL for a stored item image path. */
function getStoredItemImageUrl(path: string | null | undefined): string | null {
  if (!path) return null
  const backendUrl = import.meta.env.VITE_API_URL || "http://localhost:8000"
  return `${backendUrl}/storage/${path}`
}

interface ItemDetailsInventoryProps {
  item: ItemDetail | null
  setItem: React.Dispatch<React.SetStateAction<ItemDetail | null>>
  setOpenAdjust: React.Dispatch<React.SetStateAction<boolean>>
  setOpenUpdate: React.Dispatch<React.SetStateAction<boolean>>
  openUpdate: boolean
  openAdjust: boolean
}

export function ItemDetailsInventory({
  item,
  setItem,
  setOpenUpdate,
  openUpdate,
  openAdjust,
  setOpenAdjust,
}: ItemDetailsInventoryProps) {
  const [searchParams, setSearchParams] = useSearchParams()
  const [lightboxOpen, setLightboxOpen] = useState(false)

  const currentMonth = searchParams.get("month") || "all"
  const currentYear = searchParams.get("year") || "all"

  const logsPaginator = item?.item_inventory_logs
  const logs = !Array.isArray(logsPaginator)
    ? logsPaginator?.data || []
    : logsPaginator || []

  const { user } = useAuth()

  const rolePath =
    user?.active_role === "property_custodian" ? "pc" : user?.active_role

  const handleMonthChange = (value: string | null) => {
    const params = new URLSearchParams(searchParams)
    if (!value || value === "all") {
      params.delete("month")
    } else {
      params.set("month", value)
    }
    params.delete("page")
    setSearchParams(params)
  }

  const handleYearChange = (value: string | null) => {
    const params = new URLSearchParams(searchParams)
    if (!value || value === "all") {
      params.delete("year")
    } else {
      params.set("year", value)
    }
    params.delete("page")
    setSearchParams(params)
  }

  const handlePageChange = (newPage: number) => {
    const params = new URLSearchParams(searchParams)
    if (newPage > 1) {
      params.set("page", String(newPage))
    } else {
      params.delete("page")
    }
    setSearchParams(params)
  }

  const sortedLogs = [...logs].sort(
    (a, b) =>
      new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  )

  const getTypeBadgeVariant = (type: string) => {
    switch (type?.toLowerCase()) {
      case "purchase":
        return "default"
      case "delivery":
        return "default"
      case "adjustment":
        return "secondary"
      case "request":
        return "destructive"
      case "return":
        return "outline"
      case "dispatch":
        return "destructive"
      case "dispatch_return":
        return "secondary"
      default:
        return "outline"
    }
  }

  const getTypeIcon = (type: string) => {
    switch (type?.toLowerCase()) {
      case "purchase":
        return <ShoppingCart className="h-4 w-4" />
      case "delivery":
        return <ShoppingCart className="h-4 w-4" />
      case "adjustment":
        return <RefreshCw className="h-4 w-4" />
      case "request":
        return <FileText className="h-4 w-4" />
      case "return":
        return <RotateCcw className="h-4 w-4" />
      case "dispatch":
        return <Truck className="h-4 w-4" />
      case "dispatch_return":
        return <RotateCcw className="h-4 w-4" />
      default:
        return <History className="h-4 w-4" />
    }
  }

  const getTypeLabel = (type: string) => {
    switch (type?.toLowerCase()) {
      case "purchase":
        return "Purchase"
      case "delivery":
        return "Delivery"
      case "adjustment":
        return "Stock Adjustment"
      case "request":
        return "Request"
      case "return":
        return "Return"
      case "dispatch":
        return "Dispatch"
      case "dispatch_return":
        return "Dispatch Return"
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

  const totalDeliveries = sortedLogs
    .filter((log) => log.type?.toLowerCase() === "delivery")
    .reduce((sum, log) => sum + Number(log.quantity_change), 0)

  const totalAdjustments = sortedLogs
    .filter((log) => log.type?.toLowerCase() === "adjustment")
    .reduce((sum, log) => sum + Number(log.quantity_change), 0)

  const totalRequests = sortedLogs
    .filter((log) => log.type?.toLowerCase() === "request")
    .reduce((sum, log) => sum + Number(log.quantity_change), 0)

  const totalReturns = sortedLogs
    .filter((log) => log.type?.toLowerCase() === "return")
    .reduce((sum, log) => sum + Number(log.quantity_change), 0)

  const totalDispatches = sortedLogs
    .filter((log) => log.type?.toLowerCase() === "dispatch")
    .reduce((sum, log) => sum + Number(log.quantity_change), 0)

  const totalDispatchReturns = sortedLogs
    .filter((log) => log.type?.toLowerCase() === "dispatch_return")
    .reduce((sum, log) => sum + Number(log.quantity_change), 0)

  const isLowStock =
    item?.rop != null && item?.stock != null && item.stock <= item.rop
  const accentColor = isLowStock ? "bg-destructive" : "bg-primary"
  const imageUrl = getStoredItemImageUrl(item?.image)

  return (
    <div className="container mx-auto max-w-6xl px-4 py-8">
      <div className="relative mb-6 overflow-hidden rounded-2xl border bg-gradient-to-br from-muted/60 via-background to-background p-6 sm:p-8">
        <div
          aria-hidden
          className={cn(
            "pointer-events-none absolute -top-16 -right-16 h-48 w-48 rounded-full opacity-20 blur-3xl",
            accentColor
          )}
        />

        <div className="relative flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
            <button
              type="button"
              onClick={() => imageUrl && setLightboxOpen(true)}
              disabled={!imageUrl}
              aria-label={imageUrl ? "View full image" : "No image available"}
              className={cn(
                "group relative flex h-32 w-32 shrink-0 items-center justify-center overflow-hidden rounded-xl border bg-muted shadow-sm sm:h-40 sm:w-40",
                imageUrl ? "cursor-zoom-in" : "cursor-default"
              )}
            >
              {imageUrl ? (
                <>
                  <ItemImage
                    path={item?.image}
                    alt={item?.item?.name || "Item image"}
                  />
                  <span className="absolute inset-0 flex items-center justify-center bg-black/0 opacity-0 transition-opacity group-hover:bg-black/30 group-hover:opacity-100">
                    <Maximize2 className="h-6 w-6 text-white" />
                  </span>
                </>
              ) : (
                <span className="flex flex-col items-center justify-center text-muted-foreground/50">
                  <ImageIcon className="mb-1 h-8 w-8" />
                  <span className="text-[10px] font-medium uppercase">
                    No Image
                  </span>
                </span>
              )}
            </button>

            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <Badge
                  variant="outline"
                  className="gap-1.5 rounded-full text-xs font-medium capitalize"
                >
                  <span
                    className={cn(
                      "h-1.5 w-1.5 rounded-full",
                      isLowStock ? "bg-destructive" : "bg-primary"
                    )}
                  />
                  {item?.item?.type || "N/A"}
                </Badge>
                {item?.item?.is_wake_item && (
                  <Badge
                    variant="outline"
                    className="gap-1.5 rounded-full text-xs font-medium border-primary/50 text-primary bg-primary/5"
                  >
                    Wake Item
                  </Badge>
                )}
                {isLowStock && (
                  <Badge
                    variant="destructive"
                    className="gap-1.5 rounded-full text-xs font-medium"
                  >
                    <AlertTriangle className="h-3 w-3" />
                    Low stock
                  </Badge>
                )}
              </div>

              <div>
                <p className="text-xs font-medium tracking-[0.2em] text-muted-foreground uppercase">
                  Inventory
                </p>
                <h1 className="mt-1 font-mono text-3xl font-semibold tracking-tight sm:text-4xl">
                  {item?.item?.name || "N/A"}
                </h1>
              </div>

              <p className="flex items-start gap-1.5 text-sm text-muted-foreground">
                <Package className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span className="max-w-xl">
                  {item?.description || "No description"}
                </span>
              </p>
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <Button
              variant="outline"
              className="cursor-pointer border-orange-500 bg-orange-50 text-orange-600 hover:bg-orange-100 hover:text-orange-700 dark:bg-orange-950/30 dark:text-orange-400 dark:hover:bg-orange-950/50"
              onClick={() => setOpenUpdate(true)}
            >
              <Edit className="mr-1 h-4 w-4" />
              Update Item
            </Button>
            <Button
              className="cursor-pointer shadow-sm"
              onClick={() => setOpenAdjust(true)}
            >
              <Pencil className="mr-1 h-4 w-4" />
              Adjust Item
            </Button>
          </div>
        </div>

        <div className="relative mt-8 grid grid-cols-2 gap-px overflow-hidden rounded-xl border bg-border sm:grid-cols-4">
          <Stat
            label="Current Stock"
            value={String(item?.stock ?? 0)}
            icon={Boxes}
            valueClassName={cn(
              "text-lg sm:text-xl",
              isLowStock ? "text-destructive" : "text-primary"
            )}
          />
          <Stat
            label="Reorder Point"
            value={String(item?.rop ?? 0)}
            icon={AlertTriangle}
            valueClassName="text-lg sm:text-xl text-amber-600"
          />
          <Stat
            label="Unit"
            value={item?.item?.unit || "—"}
            icon={Hash}
            valueClassName="text-lg sm:text-xl"
          />
          <Stat
            label="Item Number"
            value={item?.item_number || "—"}
            icon={Barcode}
            valueClassName="text-lg sm:text-xl"
          />
        </div>

        <div className="relative mt-3 grid grid-cols-2 gap-px overflow-hidden rounded-xl border bg-border sm:grid-cols-4">
          <Stat
            label="Transactions"
            value={String(sortedLogs.length)}
            icon={History}
          />
          <Stat
            label="Deliveries"
            value={`+${totalDeliveries.toFixed(2)}`}
            icon={ShoppingCart}
            valueClassName="text-green-600"
          />
          <Stat
            label="Adjustments"
            value={`${totalAdjustments >= 0 ? "+" : ""}${totalAdjustments.toFixed(2)}`}
            icon={RefreshCw}
            valueClassName="text-blue-600"
          />
          <Stat
            label="Requests"
            value={`${totalRequests >= 0 ? "+" : ""}${totalRequests.toFixed(2)}`}
            icon={FileText}
            valueClassName="text-yellow-600"
          />
          <Stat
            label="Returns"
            value={`${totalReturns >= 0 ? "+" : ""}${totalReturns.toFixed(2)}`}
            icon={RotateCcw}
            valueClassName="text-red-600"
          />
          <Stat
            label="Dispatches"
            value={`${totalDispatches >= 0 ? "+" : ""}${totalDispatches.toFixed(2)}`}
            icon={Truck}
            valueClassName="text-orange-600"
          />
          <Stat
            label="Dispatch Returns"
            value={`${totalDispatchReturns >= 0 ? "+" : ""}${totalDispatchReturns.toFixed(2)}`}
            icon={RotateCcw}
            valueClassName="text-violet-600"
            className="col-span-2"
          />
        </div>
      </div>

      <div className="mb-4 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="flex items-center gap-2 text-lg font-semibold tracking-tight">
          <History className="h-4 w-4 text-muted-foreground" />
          Transaction History
        </h2>
        <div className="flex flex-wrap items-center gap-2">
          {/* Month Select */}
          <span className="text-xs font-medium text-muted-foreground">Month</span>
          <Select value={currentMonth} onValueChange={handleMonthChange}>
            <SelectTrigger className="h-9 w-[130px]">
              <SelectValue>
                {(value) => (value === "all" ? "All Months" : value)}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Months</SelectItem>
              <SelectItem value="January">January</SelectItem>
              <SelectItem value="February">February</SelectItem>
              <SelectItem value="March">March</SelectItem>
              <SelectItem value="April">April</SelectItem>
              <SelectItem value="May">May</SelectItem>
              <SelectItem value="June">June</SelectItem>
              <SelectItem value="July">July</SelectItem>
              <SelectItem value="August">August</SelectItem>
              <SelectItem value="September">September</SelectItem>
              <SelectItem value="October">October</SelectItem>
              <SelectItem value="November">November</SelectItem>
              <SelectItem value="December">December</SelectItem>
            </SelectContent>
          </Select>

          {/* Year Select */}
          <span className="text-xs font-medium text-muted-foreground">Year</span>
          <Select value={currentYear} onValueChange={handleYearChange}>
            <SelectTrigger className="h-9 w-[110px]">
              <SelectValue>
                {(value) => (value === "all" ? "All Years" : value)}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Years</SelectItem>
              <SelectItem value="2024">2024</SelectItem>
              <SelectItem value="2025">2025</SelectItem>
              <SelectItem value="2026">2026</SelectItem>
              <SelectItem value="2027">2027</SelectItem>
            </SelectContent>
          </Select>

          <span className="text-xs text-muted-foreground ml-2">
            {!Array.isArray(logsPaginator)
              ? `${logsPaginator?.total ?? logs.length} record(s)`
              : `${logs.length} record(s)`}
          </span>
        </div>
      </div>

      <Card className="gap-0 overflow-hidden py-0">
        <CardContent className="p-0">
          {sortedLogs.length === 0 ? (
            <div className="flex flex-col items-center gap-2 py-16 text-center text-muted-foreground">
              <History className="h-12 w-12 opacity-30" />
              <p className="text-lg font-medium">No transactions found</p>
              <p className="text-sm">
                This variant hasn't had any inventory adjustments yet.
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
                            {change}
                          </span>
                        </TableCell>
                        <TableCell>
                          {/* Delivery — link to delivery */}
                          {type === "delivery" && log.delivery_id && (
                            <Link
                              to={`/${rolePath}/deliveries/${log.delivery_id}`}
                              className="cursor-pointer hover:underline"
                            >
                              <div className="flex items-center gap-1 text-sm">
                                <Link2 className="h-3.5 w-3.5 text-muted-foreground" />
                                <span className="font-mono text-xs">
                                  {log.delivery?.delivery_number ??
                                    log.delivery_id}
                                </span>
                              </div>
                            </Link>
                          )}

                          {/* Return — link to the return slip, showing its return number */}
                          {type === "return" && log.return_slip_id && (
                            <Link
                              to={`/${rolePath}/returns/${log.return_slip_id}`}
                              className="cursor-pointer hover:underline"
                            >
                              <div className="flex items-center gap-1 text-sm">
                                <Link2 className="h-3.5 w-3.5 text-muted-foreground" />
                                <span className="font-mono text-xs">
                                  {log.return_slip?.return_number ??
                                    log.return_slip_id}
                                </span>
                              </div>
                            </Link>
                          )}

                          {/* Purchase order */}
                          {type === "purchase" && log.purchase_order_id && (
                            <Link
                              to={`/${rolePath}/purchase-orders/${log.purchase_order_id}`}
                              className="cursor-pointer hover:underline"
                            >
                              <div className="flex items-center gap-1 text-sm">
                                <Link2 className="h-3.5 w-3.5 text-muted-foreground" />
                                <span className="font-mono text-xs">
                                  {log.purchase_order?.po_number ??
                                    log.purchase_order_id}
                                </span>
                              </div>
                            </Link>
                          )}

                          {/* Request / dispatch / dispatch return */}
                          {(type === "request" ||
                            type === "dispatch" ||
                            type === "dispatch_return") &&
                            log.request_id && (
                              <Link
                                to={`/${rolePath}/purchase-requests/${log.request_id}`}
                                className="cursor-pointer hover:underline"
                              >
                                <div className="flex items-center gap-1 text-sm">
                                  <Link2 className="h-3.5 w-3.5 text-muted-foreground" />
                                  <span className="font-mono text-xs">
                                    {log.request?.request_number ??
                                      log.request_id}
                                  </span>
                                </div>
                              </Link>
                            )}

                          {/* Adjustment and anything else */}
                          {(type === "adjustment" ||
                            (type !== "purchase" &&
                              type !== "delivery" &&
                              type !== "request" &&
                              type !== "adjustment" &&
                              type !== "return" &&
                              type !== "dispatch" &&
                              type !== "dispatch_return")) && (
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

        {logsPaginator && !Array.isArray(logsPaginator) && logsPaginator.last_page > 1 && (
          <div className="flex items-center justify-between border-t px-6 py-3 text-sm">
            <span className="text-muted-foreground">
              Showing {logsPaginator.from ?? 0}–{logsPaginator.to ?? 0} of {logsPaginator.total}
            </span>

            <div className="flex items-center gap-2">
              <Button
                size="sm"
                variant="outline"
                className="cursor-pointer"
                disabled={logsPaginator.current_page <= 1}
                onClick={() => handlePageChange(logsPaginator.current_page - 1)}
              >
                Previous
              </Button>

              <span className="text-muted-foreground">
                Page {logsPaginator.current_page} of {logsPaginator.last_page}
              </span>

              <Button
                size="sm"
                variant="outline"
                className="cursor-pointer"
                disabled={logsPaginator.current_page >= logsPaginator.last_page}
                onClick={() => handlePageChange(logsPaginator.current_page + 1)}
              >
                Next
              </Button>
            </div>
          </div>
        )}
      </Card>

      <AdjustItemInventoryDialog
        currentItem={item}
        setCurrentItem={setItem}
        open={openAdjust}
        setOpen={setOpenAdjust}
        page="details"
      />

      <UpdateItemInventory
        item_detail_id={item?.id}
        open={openUpdate}
        setOpen={setOpenUpdate}
      />

      {lightboxOpen && imageUrl && (
        <ImageLightbox
          images={[imageUrl]}
          index={0}
          alt={`${item?.item?.name ?? "Item"} image`}
          onClose={() => setLightboxOpen(false)}
        />
      )}
    </div>
  )
}

function Stat({
  label,
  value,
  icon: Icon,
  valueClassName,
  className,
}: {
  label: string
  value: string
  icon: React.ComponentType<{ className?: string }>
  valueClassName?: string
  className?: string
}) {
  return (
    <div className={cn("bg-background p-4", className)}>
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
