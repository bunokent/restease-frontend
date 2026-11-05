import type { ReturnSlip, ReturnSlipPagination } from "@/types/purchasing.type"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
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
  Truck,
  User,
  X,
} from "lucide-react"
import { Link, useNavigation } from "react-router-dom"
import { useEffect, useLayoutEffect, useRef, useState } from "react"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { UpdateReturnSlipFormDialog } from "./UpdateReturnSlipFormDialog"
import { useAuth } from "@/contexts/AuthContext"

interface ReturnSlipTableProps {
  returnSlips?: ReturnSlipPagination | null
  onPageChange?: (page: number) => void
  onSearch?: (term: string) => void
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

export function ReturnSlipTable({
  returnSlips,
  onPageChange,
  onSearch,
  initialSearch = "",
}: ReturnSlipTableProps) {
  const { user } = useAuth()
  // Administrators view returns read-only.
  const canManage = user?.active_role === "property_custodian"

  const rows = returnSlips?.data ?? []
  const pagination = returnSlips ?? {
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

  const navigation = useNavigation()
  const isTableLoading = navigation.state === "loading"

  // ── Update dialog state ──────────────────────────────────────────────
  const [openUpdate, setOpenUpdate] = useState(false)
  const [currentSlip, setCurrentSlip] = useState<ReturnSlip | null>(null)

  const handleOpenUpdate = (slip: ReturnSlip) => {
    setCurrentSlip(slip)
    setOpenUpdate(true)
  }

  const handleCloseUpdate = () => {
    setOpenUpdate(false)
    setTimeout(() => setCurrentSlip(null), 150)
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
          <CardTitle className="text-base font-semibold">
            Return Slips
          </CardTitle>

          <div className="relative w-full sm:max-w-xs">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />

            <Input
              ref={inputRef}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onFocus={handleFocus}
              onBlur={handleBlur}
              placeholder="Search return number..."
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
                No Return Slips Found
              </h3>

              <p className="text-sm text-gray-500 dark:text-gray-400">
                {search
                  ? `No return slips match "${search}".`
                  : "Return slip list is empty."}
              </p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/40 hover:bg-muted/40">
                  <TableHead className="h-12 pl-6 font-semibold">
                    Return No.
                  </TableHead>

                  <TableHead className="h-12 font-semibold">
                    Delivery No.
                  </TableHead>

                  <TableHead className="h-12 font-semibold">Supplier</TableHead>

                  <TableHead className="h-12 font-semibold">
                    Returned At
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
                {rows.map((slip) => {
                  const delivery = slip.delivery
                  const supplier = delivery?.purchase_order?.supplier
                  const itemCount = slip.return_items?.length ?? 0

                  // Once a refund or a replacement delivery is recorded on
                  // this return slip, it can no longer be updated.
                  const isUpdateLocked = (slip.return_items ?? []).some(
                    (item) =>
                      item.refunded_at != null ||
                      item.refunded_amount != null ||
                      (item.delivery_items?.length ?? 0) > 0
                  )

                  // At least one line is still awaiting resolution.
                  const hasProcessing = (slip.return_items ?? []).some(
                    (item) =>
                      (item.resolution_status ?? "").toLowerCase() ===
                      "processing"
                  )

                  return (
                    <TableRow
                      key={slip.id}
                      className="transition-colors hover:bg-muted/30"
                    >
                      <TableCell className="py-4 pl-6">
                        <Link
                          to={slip.id}
                          className="font-medium hover:text-primary hover:underline"
                        >
                          {slip.return_number || `RN #${slip.id.slice(0, 8)}`}
                        </Link>
                      </TableCell>

                      <TableCell className="py-4">
                        <div className="flex items-center gap-2 text-sm">
                          <Truck className="h-4 w-4 shrink-0 text-muted-foreground" />
                          <span className="font-medium">
                            {delivery?.delivery_number ?? "—"}
                          </span>
                        </div>
                      </TableCell>

                      <TableCell className="py-4">
                        <div className="flex items-center gap-2 text-sm">
                          <User className="h-4 w-4 shrink-0 text-muted-foreground" />
                          <span>{supplier?.name ?? "—"}</span>
                        </div>
                      </TableCell>

                      <TableCell className="py-4">
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                          <CalendarClock className="h-4 w-4 shrink-0" />
                          <span>{formatDateTime(slip.returned_at)}</span>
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
                          <Link to={slip.id} className="cursor-pointer">
                            <Button
                              variant="ghost"
                              size="sm"
                              className="relative cursor-pointer border border-border/60 bg-muted/60 hover:bg-muted dark:border-border dark:bg-muted/40 dark:hover:bg-muted/70"
                              title={
                                hasProcessing
                                  ? "This return slip has items still processing."
                                  : undefined
                              }
                            >
                              <span className="relative inline-flex items-center">
                                <Eye className="mr-1 h-4 w-4" />
                                View
                              </span>
                              {hasProcessing && (
                                <span
                                  className="absolute -top-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-red-500 ring-2 ring-background"
                                  aria-hidden
                                />
                              )}
                            </Button>
                          </Link>

                          {canManage && (
                            <Button
                              size="sm"
                              className="cursor-pointer"
                              onClick={() => handleOpenUpdate(slip)}
                              disabled={isUpdateLocked}
                              title={
                                isUpdateLocked
                                  ? "This return slip can no longer be updated because a refund or replacement delivery has been recorded."
                                  : undefined
                              }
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

      {/* Update Return Slip Dialog */}
      {currentSlip && (
        <UpdateReturnSlipFormDialog
          returnSlipID={currentSlip.id}
          open={openUpdate}
          onOpenChange={(v) => (v ? setOpenUpdate(true) : handleCloseUpdate())}
        />
      )}
    </>
  )
}

export default ReturnSlipTable
