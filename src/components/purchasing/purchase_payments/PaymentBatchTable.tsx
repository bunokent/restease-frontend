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
  PaymentBatch,
  PaymentBatchPagination,
} from "@/types/purchasing.type.ts"
import {
  CalendarClock,
  CalendarRange,
  Search,
  X,
  Eye,
  Lock,
  PhilippinePeso,
} from "lucide-react"
import { useEffect, useLayoutEffect, useRef, useState } from "react"
import { Link } from "react-router-dom"
import { useAuth } from "@/contexts/AuthContext.tsx"

interface PaymentBatchTableProps {
  data: PaymentBatchPagination | null
  onPageChange: (pageUrl: string | null) => void
  onSearch?: (term: string) => void
  initialSearch?: string
  onMarkClosed?: (batch: PaymentBatch) => void
  onRecordPayment?: (batch: PaymentBatch) => void
}

function formatDate(value?: string | null) {
  if (!value) return "—"
  const [year, month, day] = value.split("T")[0].split("-")
  if (!year || !month || !day) return value
  return new Date(Number(year), Number(month) - 1, Number(day)).toLocaleDateString(
    "en-US",
    { month: "short", day: "numeric", year: "numeric" }
  )
}

function formatTime(value?: string | null) {
  if (!value) return "—"
  const [hourStr, minute] = value.split(":")
  const hour = Number(hourStr)
  if (Number.isNaN(hour)) return value
  const suffix = hour >= 12 ? "PM" : "AM"
  const normalized = hour % 12 === 0 ? 12 : hour % 12
  return `${normalized}:${minute ?? "00"} ${suffix}`
}

export function PaymentBatchTable({
  data,
  onPageChange,
  onSearch,
  initialSearch = "",
  onMarkClosed,
  onRecordPayment,
}: PaymentBatchTableProps) {
  const { user } = useAuth()
  const isAdmin = user?.active_role === "admin"
  const roleSegment =
    user?.active_role === "property_custodian" ? "pc" : user?.active_role

  const batches = data?.data ?? []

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

  const isEmpty = batches.length === 0

  return (
    <Card className="gap-0 overflow-hidden py-4">
      <CardHeader className="flex flex-col gap-4 border-b px-6 sm:flex-row sm:items-center sm:justify-between">
        <CardTitle className="text-base font-semibold">Payment Batches</CardTitle>

        <div className="relative mt-4 w-full sm:mt-0 sm:max-w-xs">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />

          <Input
            ref={inputRef}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onFocus={handleFocus}
            onBlur={handleBlur}
            placeholder="Search by batch code or supplier..."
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
                  Batch Code
                </span>
              </TableHead>
              <TableHead>
                <span className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
                  Supplier
                </span>
              </TableHead>
              <TableHead>
                <span className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
                  Period
                </span>
              </TableHead>
              <TableHead>
                <span className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
                  Cutoff
                </span>
              </TableHead>
              <TableHead>
                <span className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
                  Total
                </span>
              </TableHead>
              <TableHead>
                <span className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
                  Remaining
                </span>
              </TableHead>
              <TableHead>
                <span className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
                  Status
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
                <TableCell colSpan={8} className="h-64 text-center">
                  <div className="flex flex-col items-center justify-center gap-3">
                    <div className="rounded-full bg-muted p-3">
                      <CalendarRange
                        className="h-6 w-6 text-muted-foreground"
                        strokeWidth={1.5}
                      />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-foreground">
                        No Payment Batches Found
                      </p>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {search
                          ? `Nothing matches "${search}".`
                          : "Create a payment batch to group net 15 purchases."}
                      </p>
                    </div>
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              batches.map((batch) => {
                const isPaid = batch.status === "paid"
                const isClosed = batch.status === "closed"
                const remaining = Number(batch.remaining_balance ?? 0)

                return (
                  <TableRow
                    key={batch.id}
                    className="transition-colors hover:bg-muted/40"
                  >
                    <TableCell className="pl-6 font-mono text-xs font-semibold">
                      <Link
                        to={`/${roleSegment}/purchase-payments/payment-batches/${batch.id}`}
                        className="hover:text-primary hover:underline"
                      >
                        {batch.code}
                      </Link>
                    </TableCell>
                    <TableCell>{batch.supplier?.name ?? "—"}</TableCell>
                    <TableCell className="text-muted-foreground">
                      {formatDate(batch.start_date)} – {formatDate(batch.end_date)}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      <span className="inline-flex items-center gap-1">
                        <CalendarClock className="h-3.5 w-3.5" />
                        {formatTime(batch.cutoff_time)}
                      </span>
                    </TableCell>
                    <TableCell className="font-medium">
                      ₱
                      {Number(batch.total).toLocaleString("en-US", {
                        minimumFractionDigits: 2,
                      })}
                    </TableCell>
                    <TableCell className="font-medium">
                      ₱
                      {remaining.toLocaleString("en-US", {
                        minimumFractionDigits: 2,
                      })}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          isPaid ? "default" : isClosed ? "secondary" : "outline"
                        }
                        className={
                          isPaid
                            ? "bg-emerald-600 text-white capitalize"
                            : "capitalize"
                        }
                      >
                        {batch.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="pr-6">
                      <div className="flex items-center justify-end gap-2">
                        <Link
                          to={`/${roleSegment}/purchase-payments/payment-batches/${batch.id}`}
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

                        {batch.status === "open" && onMarkClosed && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => onMarkClosed(batch)}
                            className="cursor-pointer"
                          >
                            <Lock className="mr-1 h-3.5 w-3.5" />
                            Mark as Closed
                          </Button>
                        )}

                        {isAdmin &&
                          batch.status === "closed" &&
                          remaining > 0 &&
                          !!batch.due_date &&
                          batch.late_rate_percent !== null &&
                          batch.late_rate_percent !== undefined &&
                          onRecordPayment && (
                            <Button
                              size="sm"
                              onClick={() => onRecordPayment(batch)}
                              className="cursor-pointer bg-blue-600 text-white hover:bg-blue-700"
                            >
                              <PhilippinePeso className="mr-1 h-3.5 w-3.5" />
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
