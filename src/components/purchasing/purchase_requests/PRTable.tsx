import { useEffect, useLayoutEffect, useRef, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import {
  CalendarClockIcon,
  Eye,
  Inbox,
  PackageIcon,
  Search,
  X,
  Truck,
} from "lucide-react"
import { cn } from "@/lib/utils"
import type {
  PurchaseRequest,
  PurchaseRequestPagination,
} from "@/types/purchasing.type.ts"
import { Link, useSearchParams, useRevalidator } from "react-router-dom"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"

import type { DispatchableRequest } from "@/types/transport.type"
import { AssignRiderDialog } from "@/components/transport/AssignRiderDialog"

interface RequestCardListProps {
  pagination: PurchaseRequestPagination
  onSearch?: (term: string) => void
  initialSearch?: string
}

export function PRTable({
  pagination,
  onSearch,
  initialSearch = "",
}: RequestCardListProps) {
  const requests: PurchaseRequest[] = pagination.data
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const [searchParams, setSearchParams] = useSearchParams()

  // ── Search state (local) ──
  const [search, setSearch] = useState(initialSearch)
  const lastSubmittedRef = useRef(initialSearch)

  const inputRef = useRef<HTMLInputElement>(null)
  const wantsFocusRef = useRef(true)

  // ── Dispatch state ──
  const [assignDialogOpen, setAssignDialogOpen] = useState(false)
  const [activeRequest, setActiveRequest] =
    useState<DispatchableRequest | null>(null)
  const revalidator = useRevalidator()

  const openAssignDialog = (request: DispatchableRequest) => {
    setActiveRequest(request)
    setAssignDialogOpen(true)
  }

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

  const isEmpty = requests.length === 0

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
        <CardHeader className="flex flex-col gap-4 border-b px-6 sm:flex-row sm:items-center sm:justify-between">
          <CardTitle className="text-base font-semibold">
            Purchase Requests
          </CardTitle>

          <div className="relative w-full sm:max-w-xs">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />

            <Input
              ref={inputRef}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onFocus={handleFocus}
              onBlur={handleBlur}
              placeholder="Search PR number..."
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
              <TableRow className="bg-muted/40 hover:bg-muted/40">
                <TableHead className="w-[22%]">Request Number</TableHead>
                <TableHead className="w-[22%]">Employee Name</TableHead>
                <TableHead className="w-[14%]">Items Requested</TableHead>
                <TableHead className="w-[18%]">Needed At</TableHead>
                <TableHead className="w-[24%] pr-5 text-right">
                  Actions
                </TableHead>
              </TableRow>
            </TableHeader>

            <TableBody>
              {isEmpty ? (
                <TableRow>
                  <TableCell colSpan={5} className="h-64 text-center">
                    <div className="flex flex-col items-center justify-center gap-3">
                      <div className="rounded-full bg-muted p-3">
                        <Inbox
                          className="h-6 w-6 text-muted-foreground"
                          strokeWidth={1.5}
                        />
                      </div>
                      <div>
                        <p className="text-sm font-medium text-foreground">
                          No Purchase Requests Found
                        </p>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          {search
                            ? `Nothing matches "${search}".`
                            : "There are no purchase requests in this tab yet."}
                        </p>
                      </div>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                requests.map((request) => {
                  const isSelected = selectedIds.has(request.id)
                  const canCreatePO = request.status === "pending"

                  //  Cast to DispatchableRequest — it has the extra fields
                  const dispatchInfo = request as unknown as DispatchableRequest
                  const canDispatch = dispatchInfo.dispatchable === true
                  const reason = dispatchInfo.dispatch_reason

                  const hideDispatch =
                    request.status === "declined" ||
                    request.status === "completed"

                  // Partial when at least one pending line isn't fully covered
                  const pendingLines =
                    dispatchInfo.stock_check?.filter(
                      (line) => !line.is_completed
                    ) ?? []

                  const isPartial =
                    pendingLines.length > 0 &&
                    pendingLines.some((line) => !line.fully_covered)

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
                            {request.request_items_count === 1
                              ? "item"
                              : "items"}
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
                        <div className="mr-2 flex items-center justify-end gap-2">
                          {/* ✅ Dispatch — hidden for declined / completed */}
                          {!hideDispatch && (
                            <Button
                              size="sm"
                              disabled={!canDispatch}
                              title={
                                !canDispatch
                                  ? (reason ?? "Not ready for dispatch")
                                  : undefined
                              }
                              onClick={() => openAssignDialog(dispatchInfo)}
                              className="relative"
                            >
                              <Truck className="mr-1 h-4 w-4" />
                              Dispatch
                              {isPartial && canDispatch && (
                                <span className="ml-1 rounded-full bg-amber-500/20 px-1.5 text-[10px] font-medium text-amber-700 dark:text-amber-300">
                                  Partial
                                </span>
                              )}
                            </Button>
                          )}

                          {canCreatePO && (
                            <Link to={`./convert-to-po?id=${request.id}`}>
                              <Button size="sm" className="cursor-pointer">
                                Create PO
                              </Button>
                            </Link>
                          )}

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
        {!isEmpty && (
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
        )}
      </Card>

      <AssignRiderDialog
        open={assignDialogOpen}
        onOpenChange={setAssignDialogOpen}
        request={activeRequest}
        onSuccess={() => {
          setAssignDialogOpen(false)
          setActiveRequest(null)
          revalidator.revalidate()
        }}
      />
    </div>
  )
}
