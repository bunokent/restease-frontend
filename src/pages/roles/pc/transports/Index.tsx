import { useEffect, useState } from "react"
import { Link, useSearchParams } from "react-router-dom"
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  Eye,
  Loader2,
  MoreHorizontal,
  Search,
  Truck,
  X,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { fetchTransports } from "@/services/transport.service"
import type {
  Transport,
  TransportListMeta,
  TransportStatus,
} from "@/types/transport.type"

/* ─────────────────────────────────────────────
   Config
   ───────────────────────────────────────────── */

const STATUS_STYLES: Record<
  TransportStatus,
  { label: string; className: string }
> = {
  pending: {
    label: "Pending",
    className: "bg-muted text-muted-foreground",
  },
  assigned: {
    label: "Assigned",
    className:
      "bg-blue-500/10 text-blue-700 dark:text-blue-300 border-blue-500/20",
  },
  picked_up: {
    label: "Picked Up",
    className:
      "bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/20",
  },
  in_transit: {
    label: "In Transit",
    className:
      "bg-purple-500/10 text-purple-700 dark:text-purple-300 border-purple-500/20",
  },
  delivered: {
    label: "Delivered",
    className:
      "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/20",
  },
  completed: {
    label: "Completed",
    className:
      "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/20",
  },
  failed: {
    label: "Failed",
    className: "bg-destructive/10 text-destructive border-destructive/20",
  },
  cancelled: {
    label: "Cancelled",
    className: "bg-muted text-muted-foreground",
  },
}

const PER_PAGE_OPTIONS = [10, 15, 25, 50]

const formatDateTime = (value: string | null) => {
  if (!value) return "—"
  return new Date(value).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  })
}

/**
 * Builds a compact page range for pagination:
 *   [1, "…", 4, 5, 6, "…", 20] for current=5, last=20
 *   [1, 2, 3, 4, 5] for last=5
 */
function buildPageRange(current: number, last: number): (number | "…")[] {
  const near = 1

  if (last <= 7) {
    return Array.from({ length: last }, (_, i) => i + 1)
  }

  const pages: (number | "…")[] = []
  pages.push(1)

  if (current > near + 2) {
    pages.push("…")
  }

  const start = Math.max(2, current - near)
  const end = Math.min(last - 1, current + near)
  for (let i = start; i <= end; i++) {
    pages.push(i)
  }

  if (current < last - near - 1) {
    pages.push("…")
  }

  pages.push(last)

  return pages
}

/* ─────────────────────────────────────────────
   Page
   ───────────────────────────────────────────── */

export default function TransportListPage() {
  const [searchParams, setSearchParams] = useSearchParams()

  // ── Read state from URL ──
  const page = Number(searchParams.get("page") ?? "1")
  const status = searchParams.get("status") ?? "all"
  const perPage = Number(searchParams.get("per_page") ?? "10")
  const search = searchParams.get("search") ?? ""

  // ── Local search input (debounced to URL) ──
  const [searchInput, setSearchInput] = useState(search)

  const [transports, setTransports] = useState<Transport[]>([])
  const [meta, setMeta] = useState<TransportListMeta | null>(null)
  const [loading, setLoading] = useState(true)

  // Sync local input when URL changes (back/forward navigation)
  useEffect(() => {
    setSearchInput(search)
  }, [search])

  // Debounce search input → URL
  useEffect(() => {
    if (searchInput === search) return

    const timer = setTimeout(() => {
      updateParams({
        search: searchInput.trim() || null,
        page: null, // reset to page 1 on new search
      })
    }, 400)

    return () => clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchInput])

  // ── Fetch transports ──
  useEffect(() => {
    setLoading(true)

    fetchTransports({
      search: search || undefined,
      status: status === "all" ? undefined : status,
      page,
      limit: perPage,
    })
      .then((res) => {
        setTransports(res?.data?.transports ?? [])
        setMeta(res?.data?.meta ?? null)
      })
      .catch(() => {
        setTransports([])
        setMeta(null)
      })
      .finally(() => setLoading(false))
  }, [search, status, page, perPage])

  // ── URL params helper ──
  function updateParams(updates: Record<string, string | number | null>) {
    const next = new URLSearchParams(searchParams)

    Object.entries(updates).forEach(([key, value]) => {
      if (value === null || value === "") {
        next.delete(key)
      } else {
        next.set(key, String(value))
      }
    })

    setSearchParams(next, { replace: true })
  }

  const handlePageChange = (newPage: number) => {
    updateParams({ page: newPage === 1 ? null : newPage })
    window.scrollTo({ top: 0, behavior: "smooth" })
  }

  const handleStatusChange = (newStatus: string) => {
    updateParams({
      status: newStatus === "all" ? null : newStatus,
      page: null,
    })
  }

  const handlePerPageChange = (newPerPage: string) => {
    updateParams({
      per_page: newPerPage === "15" ? null : newPerPage,
      page: null,
    })
  }

  const isEmpty = transports.length === 0
  const hasFilters = search !== "" || status !== "all"

  return (
    <div className="container mx-auto space-y-6 p-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Transports</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          All dispatched deliveries and their current status.
        </p>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="flex flex-col gap-3 p-4 sm:flex-row">
          <div className="relative flex-1">
            <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search transport number or recipient…"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              className="h-9 pr-9 pl-9"
            />
            {searchInput && (
              <button
                onClick={() => setSearchInput("")}
                className="absolute top-1/2 right-2 -translate-y-1/2 rounded-full p-1 text-muted-foreground transition-colors hover:bg-muted"
                aria-label="Clear search"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <Select value={status} onValueChange={handleStatusChange}>
            <SelectTrigger className="h-9 w-full sm:w-[180px]">
              <SelectValue placeholder="All statuses" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Statuses</SelectItem>
              <SelectItem value="assigned">Assigned</SelectItem>
              <SelectItem value="picked_up">Picked Up</SelectItem>
              <SelectItem value="in_transit">In Transit</SelectItem>
              <SelectItem value="delivered">Delivered</SelectItem>
              <SelectItem value="completed">Completed</SelectItem>
              <SelectItem value="failed">Failed</SelectItem>
              <SelectItem value="cancelled">Cancelled</SelectItem>
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      {/* Table */}
      <Card className="overflow-hidden">
        <CardContent className="p-0">
          {loading ? (
            <div className="flex h-64 items-center justify-center">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          ) : isEmpty ? (
            <div className="flex h-64 flex-col items-center justify-center gap-2 text-center">
              <Truck className="h-10 w-10 text-muted-foreground/40" />
              <p className="text-sm font-medium">No transports found</p>
              <p className="text-xs text-muted-foreground">
                {hasFilters
                  ? "Try adjusting your filters."
                  : "Dispatches will appear here."}
              </p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/40 hover:bg-muted/40">
                  <TableHead>Transport No.</TableHead>
                  <TableHead>Recipient</TableHead>
                  <TableHead>Rider</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Created</TableHead>
                  <TableHead className="pr-5 text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {transports.map((t) => {
                  const badge = STATUS_STYLES[t.status] ?? STATUS_STYLES.pending
                  return (
                    <TableRow key={t.id}>
                      <TableCell>
                        <span className="font-medium">
                          {t.transport_number}
                        </span>
                      </TableCell>
                      <TableCell>
                        <span className="text-sm">{t.recipient_name}</span>
                      </TableCell>
                      <TableCell>
                        <span className="text-sm">{t.rider?.name ?? "—"}</span>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className={badge.className}>
                          {badge.label}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                          <Calendar className="h-3.5 w-3.5" />
                          {formatDateTime(t.created_at)}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center justify-end gap-2">
                          <Button size="sm" variant="outline" asChild>
                            <Link to={`/pc/transports/${t.id}`}>
                              <Eye className="mr-1 h-4 w-4" />
                              View
                            </Link>
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>

        {/* Pagination */}
        {!loading && !isEmpty && meta && meta.last_page > 1 && (
          <div className="flex flex-col items-stretch gap-3 border-t px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            {/* Left: per-page + summary */}
            <div className="flex items-center justify-between gap-3 text-xs text-muted-foreground sm:justify-start">
              <div className="flex items-center gap-2">
                <span>Rows per page</span>
                <Select
                  value={String(perPage)}
                  onValueChange={handlePerPageChange}
                >
                  <SelectTrigger className="h-8 w-[70px] text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {PER_PAGE_OPTIONS.map((n) => (
                      <SelectItem key={n} value={String(n)}>
                        {n}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <span className="hidden sm:inline">
                Showing{" "}
                <span className="font-medium text-foreground tabular-nums">
                  {meta.from ?? 0}–{meta.to ?? 0}
                </span>{" "}
                of{" "}
                <span className="font-medium text-foreground tabular-nums">
                  {meta.total}
                </span>
              </span>
            </div>

            {/* Right: page controls */}
            <div className="flex items-center justify-center gap-1">
              <Button
                variant="outline"
                size="icon"
                className="h-8 w-8"
                disabled={meta.current_page === 1}
                onClick={() => handlePageChange(meta.current_page - 1)}
                aria-label="Previous page"
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>

              {buildPageRange(meta.current_page, meta.last_page).map(
                (page, i) =>
                  page === "…" ? (
                    <span
                      key={`gap-${i}`}
                      className="flex h-8 w-8 items-center justify-center text-muted-foreground"
                      aria-hidden
                    >
                      <MoreHorizontal className="h-4 w-4" />
                    </span>
                  ) : (
                    <Button
                      key={page}
                      variant={
                        page === meta.current_page ? "default" : "outline"
                      }
                      size="icon"
                      className="h-8 w-8 text-xs tabular-nums"
                      onClick={() => handlePageChange(page)}
                      aria-label={`Go to page ${page}`}
                      aria-current={
                        page === meta.current_page ? "page" : undefined
                      }
                    >
                      {page}
                    </Button>
                  )
              )}

              <Button
                variant="outline"
                size="icon"
                className="h-8 w-8"
                disabled={meta.current_page === meta.last_page}
                onClick={() => handlePageChange(meta.current_page + 1)}
                aria-label="Next page"
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        )}
      </Card>
    </div>
  )
}
