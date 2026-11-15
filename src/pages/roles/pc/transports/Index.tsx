import { useEffect, useState } from "react"
import { Link, useSearchParams } from "react-router-dom"
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Eye,
  Loader2,
  MoreHorizontal,
  PackageCheck,
  Clock,
  Search,
  Truck,
  X,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"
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
    }) //property 'transports' does not exist on type 'TransportListResponse'.ts(2339)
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

  const handleStatusChange = (newStatus: string | null) => {
    updateParams({
      status: newStatus === null || newStatus === "all" ? null : newStatus,
      page: null,
    })
  }

  const handlePerPageChange = (newPerPage: string | null) => {
    updateParams({
      per_page: newPerPage === null || newPerPage === "15" ? null : newPerPage,
      page: null,
    })
  }

  const isEmpty = transports.length === 0
  const hasFilters = search !== "" || status !== "all"

  // ── Local stats (computed from fetched transports) ──
  const total = meta?.total ?? transports.length
  const pendingCount = transports.filter((t) => t.status === "pending").length
  const assignedCount = transports.filter((t) => t.status === "assigned").length
  const deliveredCount = transports.filter(
    (t) => t.status === "delivered" || t.status === "completed"
  ).length
  const failedCount = transports.filter((t) => t.status === "failed").length
  const hasPending = pendingCount > 0 || assignedCount > 0

  return (
    <div className="container mx-auto max-w-6xl px-4 py-8">
      {/* ─── Hero header ─── */}
      <div className="relative mb-6 overflow-hidden rounded-2xl border bg-gradient-to-br from-muted/60 via-background to-background p-6 sm:p-8">
        <div
          aria-hidden
          className={cn(
            "pointer-events-none absolute -top-16 -right-16 h-48 w-48 rounded-full opacity-20 blur-3xl",
            hasPending ? "bg-primary" : "bg-muted-foreground"
          )}
        />

        <div className="relative flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <Badge
                variant="outline"
                className="gap-1.5 rounded-full text-xs font-medium"
              >
                <span
                  className={cn(
                    "h-1.5 w-1.5 rounded-full",
                    hasPending ? "bg-primary" : "bg-muted-foreground"
                  )}
                />
                Transport
              </Badge>

              {hasPending && (
                <Badge
                  variant="outline"
                  className="gap-1.5 rounded-full border-orange-500/40 bg-orange-50 text-xs font-medium text-orange-700 dark:bg-orange-950/30 dark:text-orange-400"
                >
                  <AlertTriangle className="h-3 w-3" />
                  {pendingCount + assignedCount} awaiting action
                </Badge>
              )}
            </div>

            <div>
              <p className="text-xs font-medium tracking-[0.2em] text-muted-foreground uppercase">
                Manage Deliveries
              </p>
              <h1 className="mt-1 flex items-center gap-3 text-3xl font-semibold tracking-tight sm:text-4xl">
                <Truck className="h-7 w-7 text-primary sm:h-8 sm:w-8" />
                Transports
              </h1>
            </div>

            <p className="max-w-xl text-sm text-muted-foreground">
              Track all dispatched deliveries, their riders, and current
              delivery status.
            </p>
          </div>
        </div>

        {/* Stat strip */}
        <div className="relative mt-8 grid grid-cols-2 gap-px overflow-hidden rounded-xl border bg-border sm:grid-cols-4">
          <Stat
            label="Total Transports"
            value={String(total)}
            icon={ClipboardList}
            valueClassName="text-foreground"
          />
          <Stat
            label="Pending / Assigned"
            value={String(pendingCount + assignedCount)}
            icon={Clock}
            valueClassName="text-orange-600 dark:text-orange-500"
            dot="bg-orange-500"
          />
          <Stat
            label="Delivered / Completed"
            value={String(deliveredCount)}
            icon={CheckCircle2}
            valueClassName="text-emerald-600 dark:text-emerald-500"
            dot="bg-emerald-500"
          />
          <Stat
            label="Failed"
            value={String(failedCount)}
            icon={PackageCheck}
            valueClassName="text-destructive"
            dot="bg-destructive"
          />
        </div>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="flex flex-col gap-3 p-4 sm:flex-row">
          <div className="relative flex-1">
            <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search transport number, recipient, or rider…"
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
                          <Button size="sm" variant="outline">
                            <Link
                              to={`/pc/transports/${t.id}`}
                              className="inline-flex items-center gap-1"
                            >
                              <Eye className="h-4 w-4" />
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

function Stat({
  label,
  value,
  icon: Icon,
  valueClassName,
  dot,
}: {
  label: string
  value: string
  icon: React.ComponentType<{ className?: string }>
  valueClassName?: string
  dot?: string
}) {
  return (
    <div className="bg-background p-4">
      <div className="mb-1 flex items-center gap-1.5 text-[10px] font-medium tracking-wider text-muted-foreground uppercase">
        <Icon className="h-3 w-3" />
        {label}
      </div>
      <div className="flex items-baseline gap-2">
        {dot && (
          <span
            className={cn("h-1.5 w-1.5 shrink-0 rounded-full", dot)}
            aria-hidden
          />
        )}
        <p
          className={cn(
            "truncate font-mono text-lg font-semibold tabular-nums",
            valueClassName
          )}
        >
          {value}
        </p>
      </div>
    </div>
  )
}
