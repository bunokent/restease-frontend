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
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card.tsx"
import { Banknote, Eye, Pencil, RotateCcw } from "lucide-react"
import { useNavigate, useSearchParams } from "react-router-dom"
import { cn } from "@/lib/utils"
import type { CashDisbursementRequest } from "@/types/requisition.type.ts"
import type { PayrollDisbursementPagination } from "@/types/hris.type.ts"
import {
  cashStatusStyle,
  employeeName,
  money,
  shortDate,
} from "@/components/requisition/cash/constants"

interface Props {
  data: PayrollDisbursementPagination
  /** User id of the signed-in user — only they may edit / resubmit. */
  currentUserId?: string | null
  onView: (request: CashDisbursementRequest) => void
  onEdit: (request: CashDisbursementRequest) => void
}

/**
 * The cash disbursement requests raised for a payroll period, as a paginated
 * table mirroring the inventory items table. Each row carries a View action
 * and, while the request is still the requester's to act on (pending or
 * returned for correction), an Update / Resubmit action.
 */
export default function PayrollDisbursementTable({
  data,
  currentUserId,
  onView,
  onEdit,
}: Props) {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()

  const requests = data?.data ?? []
  const isEmpty = requests.length === 0

  const handlePageChange = (url: string | null) => {
    if (!url) return

    const page = new URL(url).searchParams.get("page") ?? "1"
    const params = new URLSearchParams(searchParams)

    if (page && page !== "1") {
      params.set("page", page)
    } else {
      params.delete("page")
    }

    navigate(`?${params.toString()}`)
  }

  const isOwner = (request: CashDisbursementRequest) =>
    !!currentUserId && request.employee?.user_id === currentUserId

  const canModify = (request: CashDisbursementRequest) =>
    isOwner(request) &&
    (request.status === "pending" || request.status === "returned")

  const remarksText = (request: CashDisbursementRequest) =>
    request.remarks ?? "—"

  return (
    <div className="mt-6 space-y-4">
      <Card className="gap-0 overflow-hidden py-0">
        <CardHeader className="border-b px-6 pt-4">
          <CardTitle className="flex items-center gap-2 text-base font-semibold">
            <Banknote className="h-4 w-4 text-primary" />
            Cash Disbursement Requests
            <Badge variant="outline" className="rounded-full text-xs font-medium">
              {data?.total ?? 0}
            </Badge>
          </CardTitle>
        </CardHeader>

        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/50 hover:bg-muted/50">
                <TableHead className="pl-6">
                  <span className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
                    Request #
                  </span>
                </TableHead>
                <TableHead>
                  <span className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
                    Requested By
                  </span>
                </TableHead>
                <TableHead>
                  <span className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
                    Status
                  </span>
                </TableHead>
                <TableHead className="text-right">
                  <span className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
                    Amount
                  </span>
                </TableHead>
                <TableHead className="text-right">
                  <span className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
                    Balance
                  </span>
                </TableHead>
                <TableHead>
                  <span className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
                    Needed By
                  </span>
                </TableHead>
                <TableHead>
                  <span className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
                    Remarks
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
                  <TableCell colSpan={8} className="h-56 text-center">
                    <div className="flex flex-col items-center justify-center gap-3">
                      <div className="rounded-full bg-muted p-3">
                        <Banknote
                          className="h-6 w-6 text-muted-foreground"
                          strokeWidth={1.5}
                        />
                      </div>
                      <div>
                        <p className="text-sm font-medium text-foreground">
                          No disbursement requests yet
                        </p>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          Requests raised for this payroll period appear here.
                        </p>
                      </div>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                requests.map((request) => {
                  const status = cashStatusStyle(request.status, "disbursement")
                  const remarks = remarksText(request)
                  const hasRemarks = remarks !== "—"
                  const modifiable = canModify(request)
                  const isReturned = request.status === "returned"

                  return (
                    <TableRow
                      key={request.id}
                      className="group transition-colors hover:bg-muted/40"
                    >
                      <TableCell className="pl-6">
                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground transition-colors group-hover:bg-primary/10 group-hover:text-primary">
                            <Banknote className="h-4 w-4" />
                          </div>
                          <div>
                            <span className="font-mono text-xs font-medium">
                              {request.request_number}
                            </span>
                            <p className="mt-0.5 text-[11px] text-muted-foreground">
                              {shortDate(request.created_at)}
                            </p>
                          </div>
                        </div>
                      </TableCell>

                      <TableCell className="text-sm text-muted-foreground">
                        {request.employee ? employeeName(request.employee) : "—"}
                      </TableCell>

                      <TableCell>
                        <Badge
                          variant="outline"
                          className={cn(
                            "gap-1.5 rounded-full text-xs font-medium",
                            status.className
                          )}
                        >
                          {status.label}
                        </Badge>
                      </TableCell>

                      <TableCell className="text-right font-mono text-sm font-semibold tabular-nums">
                        {money(request.requested_amount)}
                      </TableCell>

                      <TableCell className="text-right font-mono text-sm font-semibold tabular-nums">
                        {request.disbursed_at ? (
                          money(request.balance)
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </TableCell>

                      <TableCell className="text-sm text-muted-foreground">
                        {shortDate(request.required_disbursement_date)}
                      </TableCell>

                      <TableCell className="max-w-xs">
                        <span
                          title={hasRemarks ? remarks : undefined}
                          className={cn(
                            "line-clamp-2 text-sm",
                            !hasRemarks && "text-muted-foreground"
                          )}
                        >
                          {remarks}
                        </span>
                      </TableCell>

                      <TableCell className="pr-6">
                        <div className="flex items-center justify-end gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            className="cursor-pointer"
                            onClick={() => onView(request)}
                          >
                            <Eye className="mr-1 h-3.5 w-3.5" />
                            View
                          </Button>

                          {modifiable && (
                            <Button
                              size="sm"
                              className={cn(
                                "cursor-pointer",
                                isReturned &&
                                  "border-orange-500 bg-orange-50 text-orange-600 hover:bg-orange-100 hover:text-orange-700 dark:bg-orange-950/30 dark:text-orange-400 dark:hover:bg-orange-950/50"
                              )}
                              variant={isReturned ? "outline" : "default"}
                              onClick={() => onEdit(request)}
                            >
                              {isReturned ? (
                                <RotateCcw className="mr-1 h-3.5 w-3.5" />
                              ) : (
                                <Pencil className="mr-1 h-3.5 w-3.5" />
                              )}
                              {isReturned ? "Resubmit" : "Update"}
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

        {!isEmpty && (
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
                onClick={() => handlePageChange(data.prev_page_url)}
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
                onClick={() => handlePageChange(data.next_page_url)}
              >
                Next
              </Button>
            </div>
          </div>
        )}
      </Card>
    </div>
  )
}
