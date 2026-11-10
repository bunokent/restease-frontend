import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import type {
  PurchaseOrder,
  PurchasePaymentPagination,
} from "@/types/purchasing.type.ts"
import {
  CreditCard,
  PhilippinePeso,
  Search,
  X,
  Eye,
} from "lucide-react"
import { useEffect, useLayoutEffect, useRef, useState } from "react"
import { Link } from "react-router-dom"
import { useAuth } from "@/contexts/AuthContext.tsx"

function formatDate(value?: string | null) {
  if (!value) return "—"
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  })
}

interface PurchasePaymentTableProps {
  data: PurchasePaymentPagination
  onOpenModal: (po: PurchaseOrder) => void
  onPageChange: (pageUrl: string | null) => void
  onSearch?: (term: string) => void
  initialSearch?: string
}

export function PurchasePaymentTable({
  data,
  onOpenModal,
  onPageChange,
  onSearch,
  initialSearch = "",
}: PurchasePaymentTableProps) {
  const { user } = useAuth()
  const roleSegment =
    user?.active_role === "property_custodian" ? "pc" : user?.active_role

  const purchaseOrders = data?.data ?? []

  // ── Search state (local) ──
  const [search, setSearch] = useState(initialSearch)
  const lastSubmittedRef = useRef(initialSearch)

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

  const isEmpty = purchaseOrders.length === 0

  return (
    <Card className="gap-0 overflow-hidden py-4">
      {/* Header with title + search */}
      <CardHeader className="flex flex-col gap-4 border-b px-6 sm:flex-row sm:items-center sm:justify-between">
        <CardTitle className="text-base font-semibold">
          Purchase Payments
        </CardTitle>

        <div className="relative mt-4 w-full sm:mt-0 sm:max-w-xs">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />

          <Input
            ref={inputRef}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onFocus={handleFocus}
            onBlur={handleBlur}
            placeholder="Search by PO number..."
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

      <CardContent className="p-0">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/50 hover:bg-muted/50">
              <TableHead className="pl-6">
                <span className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
                  PO Number
                </span>
              </TableHead>
              <TableHead>
                <span className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
                  Supplier
                </span>
              </TableHead>
              <TableHead>
                <span className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
                  Terms
                </span>
              </TableHead>
              <TableHead>
                <span className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
                  Total Amount
                </span>
              </TableHead>
              <TableHead>
                <span className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
                  Paid At
                </span>
              </TableHead>
              <TableHead className="pr-6 text-right">
                <span className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
                  Actions
                </span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isEmpty ? (
              <TableRow>
                <TableCell colSpan={6} className="h-64 text-center">
                  <div className="flex flex-col items-center justify-center gap-3">
                    <div className="rounded-full bg-muted p-3">
                      <CreditCard
                        className="h-6 w-6 text-muted-foreground"
                        strokeWidth={1.5}
                      />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-foreground">
                        No Purchase Orders Found
                      </p>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {search
                          ? `Nothing matches "${search}".`
                          : "There are no purchase payments to display."}
                      </p>
                    </div>
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              purchaseOrders.map((po) => {
                const availableBalance = Number(po.available_balance ?? 0)
                // A pay-on-purchase order gets exactly one payment record.
                const hasPayment = (po.payment_purchases ?? []).length > 0
                // A completed order whose lines were all closed short (zero
                // delivered quantity) had no deliveries, so there is nothing to
                // pay for — hide the action.
                const deliveredTotal = (po.purchase_items ?? []).reduce(
                  (sum, item) => sum + Number(item.number_of_deliveries ?? 0),
                  0
                )
                const noDeliveries =
                  po.status === "completed" && deliveredTotal <= 0
                // The most recent payment recorded against this order.
                const paidAt =
                  (po.payment_purchases ?? [])
                    .map((payment) => payment.paid_at)
                    .filter((value): value is string => !!value)
                    .sort()
                    .at(-1) ?? null

                return (
                  <TableRow
                    key={po.id}
                    className="transition-colors hover:bg-muted/40"
                  >
                    <TableCell className="pl-6 font-semibold">
                      <Link
                        to={`/${roleSegment}/purchase-orders/${po.id}`}
                        className="font-mono hover:text-primary hover:underline"
                      >
                        {po.po_number}
                      </Link>
                    </TableCell>
                    <TableCell>{po.supplier?.name ?? "—"}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className="capitalize">
                        {po.payment_terms === "on_purchase"
                          ? "Pay on Purchase"
                          : po.payment_terms === "net_15"
                            ? "Net 15"
                            : (po.payment_terms ?? "—")}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      ₱
                      {Number(po.total).toLocaleString("en-US", {
                        minimumFractionDigits: 2,
                      })}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {formatDate(paidAt)}
                    </TableCell>
                    <TableCell className="pr-6">
                      <div className="flex items-center justify-end gap-2">
                        <Link
                          to={`/${roleSegment}/purchase-orders/${po.id}`}
                        >
                          <Button
                            variant="outline"
                            size="sm"
                            className="cursor-pointer"
                          >
                            <Eye className="mr-1 h-3.5 w-3.5" />
                            View
                          </Button>
                        </Link>

                        {/* Pay-on-purchase is only payable once the order is
                            completed. */}
                        {po.status === "completed" &&
                          !hasPayment &&
                          availableBalance > 0 &&
                          !noDeliveries && (
                            <Button
                              size="sm"
                              onClick={() => onOpenModal(po)}
                              className="cursor-pointer gap-1.5 bg-blue-600 text-white hover:bg-blue-700"
                            >
                              <PhilippinePeso className="h-3.5 w-3.5" />
                              Record Payment
                            </Button>
                          )}
                      </div>
                    </TableCell>
                  </TableRow>
                )
              })
            )}
          </TableBody>
        </Table>
      </CardContent>

      {/* Pagination footer */}
      {!isEmpty && data && (
        <div className="flex items-center justify-between border-t px-6 py-3 text-sm">
          <span className="text-muted-foreground">
            Showing {data.from ?? 0}–{data.to ?? 0} of {data.total}
          </span>

          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              className="cursor-pointer"
              disabled={!data.prev_page_url}
              onClick={() => onPageChange(data.prev_page_url)}
            >
              Previous
            </Button>

            <span className="text-muted-foreground">
              Page {data.current_page} of {data.last_page}
            </span>

            <Button
              size="sm"
              variant="outline"
              className="cursor-pointer"
              disabled={!data.next_page_url}
              onClick={() => onPageChange(data.next_page_url)}
            >
              Next
            </Button>
          </div>
        </div>
      )}
    </Card>
  )
}
