import { useEffect, useRef, useState } from "react"
import {
  Banknote,
  Eye,
  RotateCcw,
  Search,
  X,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"

import type { CashReturn, CashReturnPagination } from "@/types/requisition.type"
import { employeeName, money, shortDate } from "../constants"

interface Props {
  data: CashReturnPagination | null
  loading?: boolean
  search: string
  onSearchChange: (term: string) => void
  onView: (cashReturn: CashReturn) => void
  onPageChange: (page: number) => void
}

export default function CashReturnTable({
  data,
  loading = false,
  search,
  onSearchChange,
  onView,
  onPageChange,
}: Props) {
  const [term, setTerm] = useState(search)
  const lastSubmittedRef = useRef(search)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (term === lastSubmittedRef.current) return
    const timeout = setTimeout(() => {
      const value = term.trim()
      lastSubmittedRef.current = value
      onSearchChange(value)
    }, 400)
    return () => clearTimeout(timeout)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [term])

  const returns = data?.returns ?? data?.data ?? []
  const isEmpty = returns.length === 0

  return (
    <Card className="gap-0 overflow-hidden py-0">
      <CardHeader className="flex flex-col gap-4 border-b px-6 sm:flex-row sm:items-center sm:justify-between">
        <CardTitle className="flex items-center gap-2 text-base font-semibold">
          <RotateCcw className="h-4 w-4 text-amber-500" />
          Cash Returns
        </CardTitle>

        <div className="relative mt-4 w-full sm:mt-0 sm:max-w-xs">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            ref={inputRef}
            value={term}
            onChange={(e) => setTerm(e.target.value)}
            placeholder="Search by return or request no..."
            className="h-9 pr-9 pl-9"
          />
          {term && (
            <button
              type="button"
              onClick={() => {
                setTerm("")
                lastSubmittedRef.current = ""
                onSearchChange("")
              }}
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
                  Return #
                </span>
              </TableHead>
              <TableHead>
                <span className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
                  Date
                </span>
              </TableHead>
              <TableHead>
                <span className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
                  Disbursement
                </span>
              </TableHead>
              <TableHead>
                <span className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
                  Returned By
                </span>
              </TableHead>
              <TableHead>
                <span className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
                  Received By
                </span>
              </TableHead>
              <TableHead className="text-right">
                <span className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
                  Amount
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
            {loading && isEmpty ? (
              <TableRow>
                <TableCell
                  colSpan={7}
                  className="h-40 text-center text-sm text-muted-foreground"
                >
                  Loading cash returns…
                </TableCell>
              </TableRow>
            ) : isEmpty ? (
              <TableRow>
                <TableCell colSpan={7} className="h-56 text-center">
                  <div className="flex flex-col items-center justify-center gap-3">
                    <div className="rounded-full bg-muted p-3">
                      <Banknote
                        className="h-6 w-6 text-muted-foreground"
                        strokeWidth={1.5}
                      />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-foreground">
                        No cash returns yet
                      </p>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        Returned unused cash from disbursements appears here.
                      </p>
                    </div>
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              returns.map((cashReturn) => (
                <TableRow
                  key={cashReturn.id}
                  className="group transition-colors hover:bg-muted/40"
                >
                  <TableCell className="pl-6">
                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground transition-colors group-hover:bg-amber-500/10 group-hover:text-amber-600">
                        <RotateCcw className="h-4 w-4" />
                      </div>
                      <div>
                        <span className="font-mono text-xs font-medium">
                          {cashReturn.return_number}
                        </span>
                        <p className="mt-0.5 text-[11px] text-muted-foreground">
                          {shortDate(cashReturn.created_at)}
                        </p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {shortDate(cashReturn.returned_at)}
                  </TableCell>
                  <TableCell className="font-mono text-xs text-muted-foreground">
                    {cashReturn.cash_disbursement?.request_number ?? "—"}
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {employeeName(cashReturn.returned_by)}
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {cashReturn.received_by
                      ? employeeName(cashReturn.received_by)
                      : "—"}
                  </TableCell>
                  <TableCell className="text-right font-mono text-sm font-semibold tabular-nums">
                    {money(cashReturn.amount)}
                  </TableCell>
                  <TableCell className="pr-6 text-right">
                    <Button
                      variant="outline"
                      size="sm"
                      className="cursor-pointer"
                      onClick={() => onView(cashReturn)}
                    >
                      <Eye className="mr-1 h-3.5 w-3.5" />
                      View
                    </Button>
                  </TableCell>
                </TableRow>
              ))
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
              onClick={() => onPageChange(data.current_page - 1)}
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
              onClick={() => onPageChange(data.current_page + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      )}
    </Card>
  )
}
