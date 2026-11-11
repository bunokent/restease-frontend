import type { Delivery, DeliveryPagination } from "@/types/purchasing.type"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  CalendarClock,
  Eye,
  Inbox,
  Loader2,
  Package,
  Pencil,
  Search,
  User,
  X,
} from "lucide-react"
import { Link, useNavigation } from "react-router-dom"
import { cn } from "@/lib/utils"
import { useAuth } from "@/contexts/AuthContext"
import { PropertyCustodianPermission } from "@/constants/Permissions"
import { useEffect, useLayoutEffect, useRef, useState } from "react"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { UpdateDeliveryFormDialog } from "./UpdateDeliveryFormDialog"
import { RecordReturnDeliveryFormDialog } from "../returns/RecordReturnDeliveryFormDialog"

interface DeliveryTableProps {
  deliveries?: DeliveryPagination | null
  onPageChange?: (page: number) => void
  onSearch?: (term: string) => void
  onUpdated?: () => void
  initialSearch?: string
}

const formatDateTime = (dateString?: string | null) => {
  if (!dateString) return "—"
  const date = new Date(dateString.replace(" ", "T"))
  if (isNaN(date.getTime())) return dateString
  return date.toLocaleString("en-PH", {
    dateStyle: "medium",
    timeStyle: "short",
  })
}

const deliveryTypeBadge = (type?: string) => {
  const t = (type ?? "").toLowerCase()

  if (t === "return") {
    return {
      label: "Return",
      className:
        "border-transparent bg-violet-500/10 text-violet-700 dark:text-violet-400",
    }
  }

  if (t === "inbound") {
    return {
      label: "Inbound",
      className:
        "border-transparent bg-blue-500/10 text-blue-700 dark:text-blue-400",
    }
  }

  return {
    label: type ? type.charAt(0).toUpperCase() + type.slice(1) : "—",
    className: "text-muted-foreground",
  }
}

export function DeliveryTable({
  deliveries,
  onPageChange,
  onSearch,
  initialSearch = "",
}: DeliveryTableProps) {
  const rows = deliveries?.data ?? []
  const pagination = deliveries ?? {
    current_page: 1,
    from: 0,
    to: 0,
    total: 0,
    last_page: 1,
    prev_page_url: null,
    next_page_url: null,
  }

  const [search, setSearch] = useState(initialSearch)
  const lastSubmittedRef = useRef(initialSearch)

  const { user } = useAuth()
  const canManageDeliveries =
    user?.permissions?.some(
      (p) => p.name === PropertyCustodianPermission.CAN_MANAGE_DELIVERIES
    ) ?? false
  const rolePrefix =
    user?.active_role === "property_custodian"
      ? "pc"
      : (user?.active_role ?? "admin")

  const navigation = useNavigation()
  const isTableLoading = navigation.state === "loading"

  // ── Update dialog state ──────────────────────────────────────────────
  const [openUpdate, setOpenUpdate] = useState(false)
  const [currentDelivery, setCurrentDelivery] = useState<Delivery | null>(null)

  const handleOpenUpdate = (delivery: Delivery) => {
    setCurrentDelivery(delivery)
    setOpenUpdate(true)
  }

  const handleCloseUpdate = () => {
    setOpenUpdate(false)
    setTimeout(() => setCurrentDelivery(null), 150)
  }
  // ─────────────────────────────────────────────────────────────────────

  // ----- Focus handling -----------------------------------------------
  const inputRef = useRef<HTMLInputElement>(null)
  const wantsFocusRef = useRef(true)

  useEffect(() => {
    inputRef.current?.focus()
  }, [])

  useLayoutEffect(() => {
    const el = inputRef.current
    if (!el) return

    if (wantsFocusRef.current && document.activeElement !== el) {
      const pos = el.selectionStart ?? el.value.length
      el.focus()
      try {
        el.setSelectionRange(pos, pos)
      } catch {
        // ignore
      }
    }
  })

  const handleFocus = () => {
    wantsFocusRef.current = true
  }

  const handleBlur = () => {
    wantsFocusRef.current = false
  }
  // --------------------------------------------------------------------

  // Debounced autosearch
  useEffect(() => {
    if (search === lastSubmittedRef.current) return

    const timeout = setTimeout(() => {
      const value = search.trim()
      lastSubmittedRef.current = value
      onSearch?.(value)
    }, 400)

    return () => clearTimeout(timeout)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search])

  const handleClearSearch = () => {
    setSearch("")
    lastSubmittedRef.current = ""
    onSearch?.("")
    wantsFocusRef.current = true
    inputRef.current?.focus()
  }

  const isEmpty = !rows || rows.length === 0

  return (
    <>
      <Card className="overflow-hidden">
        <CardHeader className="flex flex-col gap-4 border-b px-6 sm:flex-row sm:items-center sm:justify-between">
          <CardTitle className="text-base font-semibold">Deliveries</CardTitle>

          <div className="relative w-full sm:max-w-xs">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />

            <Input
              ref={inputRef}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onFocus={handleFocus}
              onBlur={handleBlur}
              placeholder="Search delivery number..."
              className="h-9 pr-9 pl-9"
            />

            {search && (
              <button
                type="button"
                onClick={handleClearSearch}
                className="absolute top-1/2 right-3 -translate-y-1/2 text-muted-foreground transition hover:text-foreground"
                aria-label="Clear search"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </CardHeader>

        <CardContent className="relative p-0" aria-busy={isTableLoading}>
          {isTableLoading && (
            <div className="absolute inset-0 z-10 flex items-start justify-center bg-background/60 backdrop-blur-[1px]">
              <div className="mt-24 flex items-center gap-2 rounded-full border bg-background px-4 py-2 text-sm font-medium shadow-md">
                <Loader2 className="h-4 w-4 animate-spin text-primary" />
                Loading…
              </div>
            </div>
          )}
          {isEmpty ? (
            <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
              <div className="mb-5 rounded-full bg-blue-50 p-4 dark:bg-blue-900/20">
                <Inbox
                  className="h-12 w-12 text-blue-500 dark:text-blue-400"
                  strokeWidth={1.5}
                />
              </div>

              <h3 className="mb-2 text-lg font-semibold text-gray-900 dark:text-white">
                No Deliveries Found
              </h3>

              <p className="text-sm text-gray-500 dark:text-gray-400">
                {search
                  ? `No deliveries match "${search}".`
                  : "Delivery list is empty."}
              </p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/40 hover:bg-muted/40">
                  <TableHead className="h-12 pl-6 font-semibold">
                    Delivery No.
                  </TableHead>

                  <TableHead className="h-12 font-semibold">
                    PO / Return
                  </TableHead>

                  <TableHead className="h-12 font-semibold">Type</TableHead>

                  <TableHead className="h-12 font-semibold">
                    Delivery Person
                  </TableHead>

                  <TableHead className="h-12 font-semibold">
                    Delivered At
                  </TableHead>

                  <TableHead className="h-12 text-center font-semibold">
                    Items
                  </TableHead>

                  <TableHead className="h-12 pr-6 text-right font-semibold">
                    Actions
                  </TableHead>
                </TableRow>
              </TableHeader>

              <TableBody>
                {rows.map((delivery) => {
                  const po = delivery.purchase_order
                  const itemCount = delivery.delivery_items?.length ?? 0

                  const typeBadge = deliveryTypeBadge(delivery.type)

                  // Once a return slip exists for this delivery, it can no
                  // longer be updated.
                  const hasReturnSlips =
                    (delivery.return_slips?.length ?? 0) > 0

                  // net_15 deliveries lock once invoiced; pay-on-purchase
                  // deliveries lock once their order is completed.
                  const paymentTerms = po?.payment_terms
                  const isNet15Invoiced =
                    paymentTerms === "net_15" && Boolean(delivery.invoice)
                  const isOnPurchaseCompleted =
                    paymentTerms === "on_purchase" &&
                    (po?.status ?? "").toLowerCase() === "completed"

                  const updateBlockedReason = hasReturnSlips
                    ? "This delivery can no longer be updated because a return has been created for it."
                    : isNet15Invoiced
                      ? "This delivery can no longer be updated because an invoice has already been recorded for it."
                      : isOnPurchaseCompleted
                        ? "This delivery can no longer be updated because its pay-on-purchase order is already completed."
                        : undefined

                  // Returns whose resolution is still pending (or unset)
                  const pendingReturnCount =
                    delivery.delivery_items?.filter((item) =>
                      (item.return_items ?? []).some((r) => {
                        const resolution = r.resolution
                        return !resolution || resolution === "pending"
                      })
                    ).length ?? 0

                  return (
                    <TableRow
                      key={delivery.id}
                      className="transition-colors hover:bg-muted/30"
                    >
                      <TableCell className="py-4 pl-6">
                        <Link
                          to={delivery.id}
                          className="font-medium hover:text-primary hover:underline"
                        >
                          {delivery.delivery_number ||
                            `DR #${delivery.id.slice(0, 8)}`}
                        </Link>
                      </TableCell>

                      <TableCell className="py-4">
                        {delivery.origin_return_slip ? (
                          <Link
                            to={`/${rolePrefix}/returns/${delivery.origin_return_slip.id}`}
                            className="font-medium transition-colors hover:text-primary hover:underline"
                          >
                            {delivery.origin_return_slip.return_number}
                          </Link>
                        ) : po ? (
                          <Link
                            to={`/${rolePrefix}/purchase-orders/${po.id}`}
                            className="font-medium transition-colors hover:text-primary hover:underline"
                          >
                            {po.po_number ??
                              `PO #${delivery.purchase_order_id.slice(0, 8)}`}
                          </Link>
                        ) : (
                          <span className="font-medium text-muted-foreground">
                            PO #{delivery.purchase_order_id.slice(0, 8)}
                          </span>
                        )}
                      </TableCell>

                      <TableCell className="py-4">
                        <Badge
                          variant="outline"
                          className={cn(
                            "rounded-full text-xs font-medium",
                            typeBadge.className
                          )}
                        >
                          {typeBadge.label}
                        </Badge>
                      </TableCell>

                      <TableCell className="py-4">
                        <div className="flex items-center gap-2 text-sm">
                          <User className="h-4 w-4 shrink-0 text-muted-foreground" />
                          <span>
                            {delivery.delivery_source === "in_house"
                              ? delivery.rider
                                ? [
                                    delivery.rider.f_name,
                                    delivery.rider.l_name,
                                  ]
                                    .filter(Boolean)
                                    .join(" ")
                                : "In-House"
                              : delivery.delivery_person || "—"}
                          </span>
                        </div>
                      </TableCell>

                      <TableCell className="py-4">
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                          <CalendarClock className="h-4 w-4 shrink-0" />
                          <span>{formatDateTime(delivery.delivered_at)}</span>
                        </div>
                      </TableCell>

                      <TableCell className="py-4 text-center">
                        <div className="inline-flex items-center gap-1.5">
                          <Package className="h-4 w-4 text-muted-foreground" />
                          <span className="font-medium">{itemCount}</span>
                        </div>
                      </TableCell>

                      <TableCell className="py-4 pr-6">
                        <div className="flex items-center justify-end gap-1">
                          <Link to={delivery.id} className="cursor-pointer">
                            <Button
                              variant="ghost"
                              size="sm"
                              className="relative cursor-pointer border border-border/60 bg-muted/60 hover:bg-muted dark:border-border dark:bg-muted/40 dark:hover:bg-muted/70"
                            >
                              <span className="relative inline-flex items-center">
                                <Eye className="mr-1 h-4 w-4" />
                                View
                                {pendingReturnCount > 0 && (
                                  <span
                                    aria-label={`${pendingReturnCount} pending return${
                                      pendingReturnCount > 1 ? "s" : ""
                                    }`}
                                    title={`${pendingReturnCount} pending return${
                                      pendingReturnCount > 1 ? "s" : ""
                                    }`}
                                    className="absolute -top-1 -right-1.5 h-1.5 w-1.5 rounded-full bg-red-500 ring-2 ring-background"
                                  />
                                )}
                              </span>
                            </Button>
                          </Link>

                          {canManageDeliveries && (
                            <Button
                              size="sm"
                              className="cursor-pointer"
                              onClick={() => handleOpenUpdate(delivery)}
                              disabled={Boolean(updateBlockedReason)}
                              title={updateBlockedReason}
                            >
                              <Pencil className="mr-1 h-4 w-4" />
                              Update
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
        </CardContent>

        <div className="flex items-center justify-between border-t px-6 py-3 text-sm">
          <span className="text-muted-foreground">
            Showing {pagination.from ?? 0}–{pagination.to ?? 0} of{" "}
            {pagination.total ?? 0}
          </span>

          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              className="cursor-pointer"
              disabled={!pagination.prev_page_url}
              onClick={() => onPageChange?.(pagination.current_page - 1)}
            >
              Previous
            </Button>

            <span className="text-muted-foreground">
              Page {pagination.current_page} of {pagination.last_page}
            </span>

            <Button
              size="sm"
              variant="outline"
              className="cursor-pointer"
              disabled={!pagination.next_page_url}
              onClick={() => onPageChange?.(pagination.current_page + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      </Card>

      {/* Update Delivery Dialog */}
      {currentDelivery &&
        (currentDelivery.type === "return" ||
        currentDelivery.return_origin_id ? (
          <RecordReturnDeliveryFormDialog
            returnSlipID={currentDelivery.return_origin_id ?? ""}
            deliveryID={currentDelivery.id}
            open={openUpdate}
            onOpenChange={(v) => (v ? setOpenUpdate(true) : handleCloseUpdate())}
          />
        ) : (
          <UpdateDeliveryFormDialog
            delivery_id={currentDelivery.id}
            open={openUpdate}
            setOpen={(v) => (v ? setOpenUpdate(true) : handleCloseUpdate())}
          />
        ))}
    </>
  )
}

export default DeliveryTable
