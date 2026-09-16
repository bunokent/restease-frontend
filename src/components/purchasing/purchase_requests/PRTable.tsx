import { useState } from "react"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { CalendarClockIcon, Eye, Inbox, PackageIcon } from "lucide-react"
import { cn } from "@/lib/utils"
import type {
  PurchaseRequest,
  PurchaseRequestPagination,
} from "@/types/purchasing.type.ts"
import { Link, useSearchParams } from "react-router-dom"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"

interface RequestCardListProps {
  pagination: PurchaseRequestPagination
}

const DESCRIPTION_BY_STATUS: Record<string, string> = {
  pending:
    "Review pending purchase requests. Click Create PO on a row — or select multiple using the toolbar — to convert them into a purchase order.",
  approved:
    "These purchase requests have been approved. Open a row to view its details.",
  declined:
    "These purchase requests were declined. Open a row to view its details.",
  completed:
    "These purchase requests have been completed and converted into purchase orders.",
  all: "All purchase requests across every status. Pending rows can be converted into purchase orders; all rows are viewable.",
}

export function PRTable({ pagination }: RequestCardListProps) {
  const requests: PurchaseRequest[] = pagination.data
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const [searchParams, setSearchParams] = useSearchParams()

  const activeStatus = searchParams.get("status") ?? "pending"
  const description =
    DESCRIPTION_BY_STATUS[activeStatus] ?? DESCRIPTION_BY_STATUS.all

  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    return date.toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    })
  }

  const pendingRequests = requests.filter((r) => r.status === "pending")

  const toggleSelectAll = () => {
    setSelectedIds((prev) => {
      const pendingIds = pendingRequests.map((r) => r.id)
      const allSelected = pendingIds.every((id) => prev.has(id))

      const next = new Set(prev)
      if (allSelected) {
        pendingIds.forEach((id) => next.delete(id))
      } else {
        pendingIds.forEach((id) => next.add(id))
      }
      return next
    })
  }

  const isAllSelected =
    pendingRequests.length > 0 &&
    pendingRequests.every((r) => selectedIds.has(r.id))

  // Count only selections visible on this page — prevents phantom totals
  const selectedOnPage = requests.filter((r) => selectedIds.has(r.id)).length

  const goToPage = (page: number) => {
    const next = new URLSearchParams(searchParams)
    next.set("page", String(page))
    setSearchParams(next)
  }

  if (requests.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-gray-200 bg-gray-50/50 px-6 py-16 text-center dark:border-gray-700 dark:bg-gray-800/30">
        <div className="mb-5 rounded-full bg-blue-50 p-4 dark:bg-blue-900/20">
          <Inbox
            className="h-12 w-12 text-blue-500 dark:text-blue-400"
            strokeWidth={1.5}
          />
        </div>

        <h3 className="mb-2 text-lg font-semibold text-gray-900 dark:text-white">
          No Purchase Requests Found
        </h3>

        <p className="mb-6 text-sm text-gray-500 dark:text-gray-400">
          Requests are empty.
        </p>
      </div>
    )
  }

  return (
    <div className="py-2">
      {selectedIds.size > 0 && (
        <div className="mb-2 flex items-center justify-between rounded-lg border bg-muted/50 px-4 py-3">
          <span className="text-sm font-medium">
            {selectedIds.size} request
            {selectedIds.size > 1 ? "s" : ""} selected
            {selectedOnPage !== selectedIds.size && (
              <span className="ml-1 text-muted-foreground">
                ({selectedOnPage} on this page)
              </span>
            )}
          </span>

          <div className="flex items-center gap-2">
            {pendingRequests.length > 0 && (
              <div className="flex items-center gap-2 pr-2">
                <Checkbox
                  id="select-all"
                  checked={isAllSelected}
                  onCheckedChange={toggleSelectAll}
                />
                <label
                  htmlFor="select-all"
                  className="cursor-pointer text-sm font-medium"
                >
                  Select All
                </label>
              </div>
            )}

            <Link
              to={`./convert-to-po?ids=${Array.from(selectedIds).join(",")}`}
            >
              <Button size="sm" variant="outline">
                Create PO
                {selectedIds.size > 1 ? "s" : ""}
              </Button>
            </Link>

            <Button
              size="sm"
              variant="ghost"
              onClick={() => setSelectedIds(new Set())}
            >
              Clear
            </Button>
          </div>
        </div>
      )}

      <Card className="overflow-hidden">
        <CardHeader className="border-b px-6">
          <CardTitle className="text-base font-semibold">
            Purchase Requests
          </CardTitle>
          <CardDescription>{description}</CardDescription>
        </CardHeader>

        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/40 hover:bg-muted/40">
                <TableHead className="w-[22%]">Request Number</TableHead>
                <TableHead className="w-[22%]">Employee Name</TableHead>
                <TableHead className="w-[14%]">Items Requested</TableHead>
                <TableHead className="w-[18%]">Needed At</TableHead>
                <TableHead className="w-[24%] text-center">Actions</TableHead>
              </TableRow>
            </TableHeader>

            <TableBody>
              {requests.map((request) => {
                const isSelected = selectedIds.has(request.id)
                const canCreatePO = request.status === "pending"

                return (
                  <TableRow
                    key={request.id}
                    className={cn(
                      "transition-colors",
                      isSelected && "bg-muted/50"
                    )}
                  >
                    <TableCell>
                      <span className="font-medium">
                        {request.request_number}
                      </span>
                    </TableCell>

                    <TableCell>
                      <span className="text-sm">
                        {request.employee?.f_name} {request.employee?.l_name}
                      </span>
                    </TableCell>

                    <TableCell>
                      <div className="flex items-center gap-2">
                        <PackageIcon className="h-4 w-4 text-muted-foreground" />
                        <span className="text-sm">
                          {request.request_items_count ?? 0}{" "}
                          {request.request_items_count === 1 ? "item" : "items"}
                        </span>
                      </div>
                    </TableCell>

                    <TableCell>
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <CalendarClockIcon className="h-4 w-4" />
                        {request.earliest_needed_at
                          ? formatDate(request.earliest_needed_at)
                          : "—"}
                      </div>
                    </TableCell>

                    <TableCell>
                      <div className="flex items-center justify-center gap-2">
                        <Link to={`./${request.id}`}>
                          <Button
                            size="sm"
                            variant="outline"
                            className="cursor-pointer"
                          >
                            <Eye />
                            View
                          </Button>
                        </Link>

                        {canCreatePO && (
                          <Link to={`./convert-to-po?ids=${request.id}`}>
                            <Button size="sm" className="cursor-pointer">
                              Create PO
                            </Button>
                          </Link>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </CardContent>

        {/* Pagination footer */}
        <div className="flex items-center justify-between border-t px-6 py-3 text-sm">
          <span className="text-muted-foreground">
            Showing {pagination.from ?? 0}–{pagination.to ?? 0} of{" "}
            {pagination.total}
          </span>

          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              disabled={!pagination.prev_page_url}
              onClick={() => goToPage(pagination.current_page - 1)}
            >
              Previous
            </Button>

            <span className="text-muted-foreground">
              Page {pagination.current_page} of {pagination.last_page}
            </span>

            <Button
              size="sm"
              variant="outline"
              disabled={!pagination.next_page_url}
              onClick={() => goToPage(pagination.current_page + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      </Card>
    </div>
  )
}
