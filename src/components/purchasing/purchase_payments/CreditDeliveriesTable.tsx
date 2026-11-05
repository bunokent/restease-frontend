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
import type { Delivery, DeliveryPagination, Invoice } from "@/types/purchasing.type.ts"
import {
  Eye,
  FileText,
  Receipt,
  Search,
  Truck,
  X,
} from "lucide-react"
import { useEffect, useLayoutEffect, useRef, useState } from "react"
import { Link } from "react-router-dom"
import { useAuth } from "@/contexts/AuthContext.tsx"
import { cn } from "@/lib/utils"

interface CreditDeliveriesTableProps {
  data: DeliveryPagination | null
  onPageChange: (pageUrl: string | null) => void
  onSearch?: (term: string) => void
  initialSearch?: string
  onRecordInvoice: (delivery: Delivery) => void
  onViewInvoice: (invoice: Invoice) => void
}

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

const money = (value?: string | number | null) =>
  new Intl.NumberFormat("en-PH", {
    style: "currency",
    currency: "PHP",
  }).format(Number(value ?? 0) || 0)

const statusClasses: Record<string, string> = {
  paid: "border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
  ongoing:
    "border-blue-500/30 bg-blue-500/10 text-blue-600 dark:text-blue-400",
  pending:
    "border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400",
}

export function CreditDeliveriesTable({
  data,
  onPageChange,
  onSearch,
  initialSearch = "",
  onRecordInvoice,
  onViewInvoice,
}: CreditDeliveriesTableProps) {
  const { user } = useAuth()
  const roleSegment =
    user?.active_role === "property_custodian" ? "pc" : user?.active_role
  // Administrators do not have a delivery detail route, so their View action
  // opens the parent purchase order instead.
  const isPropertyCustodian = user?.active_role === "property_custodian"

  const deliveries = data?.data ?? []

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

  const isEmpty = deliveries.length === 0

  return (
    <Card className="gap-0 overflow-hidden py-4">
      <CardHeader className="flex flex-col gap-4 border-b px-6 sm:flex-row sm:items-center sm:justify-between">
        <CardTitle className="text-base font-semibold">
          Credit Deliveries
        </CardTitle>

        <div className="relative mt-4 w-full sm:mt-0 sm:max-w-xs">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />

          <Input
            ref={inputRef}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onFocus={handleFocus}
            onBlur={handleBlur}
            placeholder="Search by delivery or PO number..."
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
              <TableHead className="pl-6">Delivery</TableHead>
              <TableHead>PO Number</TableHead>
              <TableHead>Supplier</TableHead>
              <TableHead>Delivered At</TableHead>
              <TableHead className="text-right">Invoice</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="pr-6 text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isEmpty ? (
              <TableRow>
                <TableCell colSpan={7} className="h-64 text-center">
                  <div className="flex flex-col items-center justify-center gap-3">
                    <div className="rounded-full bg-muted p-3">
                      <Truck
                        className="h-6 w-6 text-muted-foreground"
                        strokeWidth={1.5}
                      />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-foreground">
                        No Credit Deliveries Found
                      </p>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {search
                          ? `Nothing matches "${search}".`
                          : "Deliveries for credit purchase orders will show up here."}
                      </p>
                    </div>
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              deliveries.map((delivery) => {
                const invoice = delivery.invoice ?? null
                const status = invoice?.payment_status ?? "pending"

                return (
                  <TableRow
                    key={delivery.id}
                    className="transition-colors hover:bg-muted/40"
                  >
                    <TableCell className="pl-6 font-semibold">
                      <Link
                        to={
                          isPropertyCustodian
                            ? `/${roleSegment}/deliveries/${delivery.id}`
                            : `/${roleSegment}/purchase-orders/${delivery.purchase_order_id}`
                        }
                        className="font-mono hover:text-primary hover:underline"
                      >
                        {delivery.delivery_number ?? "—"}
                      </Link>
                    </TableCell>
                    <TableCell className="font-mono text-xs">
                      {delivery.purchase_order?.po_number ?? "—"}
                    </TableCell>
                    <TableCell>
                      {delivery.purchase_order?.supplier?.name ?? "—"}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {formatDate(delivery.delivered_at)}
                    </TableCell>
                    <TableCell className="text-right font-medium tabular-nums">
                      {invoice ? money(invoice.total) : "—"}
                    </TableCell>
                    <TableCell>
                      {invoice ? (
                        <Badge
                          variant="outline"
                          className={cn("capitalize", statusClasses[status])}
                        >
                          {status}
                        </Badge>
                      ) : (
                        <Badge variant="outline" className="text-muted-foreground">
                          Not invoiced
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell className="pr-6">
                      <div className="flex items-center justify-end gap-2">
                        <Link
                          to={
                            isPropertyCustodian
                              ? `/${roleSegment}/deliveries/${delivery.id}`
                              : `/${roleSegment}/purchase-orders/${delivery.purchase_order_id}`
                          }
                        >
                          <Button
                            variant="outline"
                            size="sm"
                            className="cursor-pointer gap-1.5"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            View
                          </Button>
                        </Link>

                        {invoice ? (
                          <>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => onViewInvoice(invoice)}
                              className="cursor-pointer gap-1.5"
                            >
                              <FileText className="h-3.5 w-3.5" />
                              Invoice
                            </Button>
                          </>
                        ) : (
                          <Button
                            size="sm"
                            onClick={() => onRecordInvoice(delivery)}
                            className="cursor-pointer gap-1.5 bg-violet-600 text-white hover:bg-violet-700"
                          >
                            <Receipt className="h-3.5 w-3.5" />
                            Record Invoice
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
