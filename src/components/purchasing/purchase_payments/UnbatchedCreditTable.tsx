import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Button, buttonVariants } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import type { PurchasePaymentPagination } from "@/types/purchasing.type.ts"
import { Boxes, Eye, Search, X } from "lucide-react"
import { cn } from "@/lib/utils"
import { useEffect, useLayoutEffect, useRef, useState } from "react"
import { Link } from "react-router-dom"
import { useAuth } from "@/contexts/AuthContext.tsx"

interface UnbatchedCreditTableProps {
  data: PurchasePaymentPagination | null
  onPageChange: (pageUrl: string | null) => void
  onSearch?: (term: string) => void
  initialSearch?: string
}

export function UnbatchedCreditTable({
  data,
  onPageChange,
  onSearch,
  initialSearch = "",
}: UnbatchedCreditTableProps) {
  const { user } = useAuth()
  const roleSegment =
    user?.active_role === "property_custodian" ? "pc" : user?.active_role

  const orders = data?.data ?? []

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

  const isEmpty = orders.length === 0

  return (
    <Card className="gap-0 overflow-hidden py-4">
      <CardHeader className="flex flex-col gap-4 border-b px-6 sm:flex-row sm:items-center sm:justify-between">
        <CardTitle className="text-base font-semibold">
          Unbatched Credit Orders
        </CardTitle>

        <div className="relative mt-4 w-full sm:mt-0 sm:max-w-xs">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />

          <Input
            ref={inputRef}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onFocus={handleFocus}
            onBlur={handleBlur}
            placeholder="Search by PO number or supplier..."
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
              <TableHead className="text-right">
                <span className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
                  Total
                </span>
              </TableHead>
              <TableHead className="text-right">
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
                <TableCell colSpan={6} className="h-64 text-center">
                  <div className="flex flex-col items-center justify-center gap-3">
                    <div className="rounded-full bg-muted p-3">
                      <Boxes
                        className="h-6 w-6 text-muted-foreground"
                        strokeWidth={1.5}
                      />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-foreground">
                        No Unbatched Credit Orders
                      </p>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {search
                          ? `Nothing matches "${search}".`
                          : "Every credit order is already part of a batch."}
                      </p>
                    </div>
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              orders.map((po) => {
                const poStatus = po.status?.toLowerCase() || "pending"
                const isPaid = poStatus === "paid"
                const isCompleted = poStatus === "completed"
                const remaining = Number(po.remaining_balance ?? 0)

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
                    <TableCell className="text-right font-medium tabular-nums">
                      ₱
                      {Number(po.total).toLocaleString("en-US", {
                        minimumFractionDigits: 2,
                      })}
                    </TableCell>
                    <TableCell className="text-right font-medium tabular-nums">
                      ₱
                      {remaining.toLocaleString("en-US", {
                        minimumFractionDigits: 2,
                      })}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          isPaid ? "default" : isCompleted ? "secondary" : "outline"
                        }
                        className={cn(
                          "capitalize",
                          isPaid && "bg-emerald-600 text-white"
                        )}
                      >
                        {poStatus}
                      </Badge>
                    </TableCell>
                    <TableCell className="pr-6 text-right">
                      <Link
                        to={`/${roleSegment}/purchase-orders/${po.id}`}
                        className={cn(
                          buttonVariants({ variant: "outline", size: "sm" }),
                          "cursor-pointer gap-1.5"
                        )}
                      >
                        <Eye className="h-3.5 w-3.5" />
                        View
                      </Link>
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
