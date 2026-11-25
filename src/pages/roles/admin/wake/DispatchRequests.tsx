import * as React from "react"
import { useSearchParams, Link } from "react-router-dom"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Inbox,
  Loader2,
  RefreshCw,
  Search,
  Truck,
  X,
} from "lucide-react"
import EmptyState from "@/components/EmptyState"
import type {
  DamageLossPagination,
  DispatchChangePagination,
  DispatchReviewOutcome,
  EquipmentDispatchStatus,
} from "@/types/case.type"
import {
  fetchDamageLossReport,
  fetchDispatchChanges,
} from "@/services/case.service"
import { extractApiError } from "@/lib/apiError"
import { cn } from "@/lib/utils"

/** Laravel returns "YYYY-MM-DD HH:mm:ss", which Safari won't parse as-is. */
const parseDate = (value?: string | null): Date | null => {
  if (!value) return null
  const normalized = value.includes("T") ? value : value.replace(" ", "T")
  const date = new Date(normalized)
  return Number.isNaN(date.getTime()) ? null : date
}

const formatDateTime = (value?: string | null) => {
  const date = parseDate(value)
  if (!date) return "—"

  return `${date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  })}, ${date.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
  })}`
}

const OUTCOME_CONFIG: Record<
  DispatchReviewOutcome,
  { label: string; className: string }
> = {
  approved: {
    label: "Approved",
    className:
      "border-emerald-200 bg-emerald-500/10 text-emerald-700 dark:border-emerald-800/30 dark:bg-emerald-900/20 dark:text-emerald-400",
  },
  changes_requested: {
    label: "Changes requested",
    className:
      "border-amber-200 bg-amber-500/10 text-amber-700 dark:border-amber-800/30 dark:bg-amber-900/20 dark:text-amber-400",
  },
  pending: {
    label: "Pending",
    className:
      "border-yellow-200 bg-yellow-500/10 text-yellow-700 dark:border-yellow-800/30 dark:bg-yellow-900/20 dark:text-yellow-400",
  },
}

const STATUS_CONFIG: Record<string, { label: string; className: string }> = {
  pending: {
    label: "Pending",
    className:
      "border-yellow-200 bg-yellow-500/10 text-yellow-700 dark:border-yellow-800/30 dark:bg-yellow-900/20 dark:text-yellow-400",
  },
  dispatched: {
    label: "Dispatched",
    className:
      "border-blue-200 bg-blue-500/10 text-blue-700 dark:border-blue-800/30 dark:bg-blue-900/20 dark:text-blue-400",
  },
  partially_returned: {
    label: "Partially returned",
    className:
      "border-amber-200 bg-amber-500/10 text-amber-700 dark:border-amber-800/30 dark:bg-amber-900/20 dark:text-amber-400",
  },
  returned: {
    label: "Returned",
    className:
      "border-emerald-200 bg-emerald-500/10 text-emerald-700 dark:border-emerald-800/30 dark:bg-emerald-900/20 dark:text-emerald-400",
  },
  cancelled: {
    label: "Cancelled",
    className:
      "border-slate-200 bg-slate-500/10 text-slate-600 dark:border-slate-700 dark:bg-slate-800/40 dark:text-slate-400",
  },
}

const OutcomeBadge = ({ outcome }: { outcome: DispatchReviewOutcome }) => {
  const cfg = OUTCOME_CONFIG[outcome] ?? OUTCOME_CONFIG.pending
  return (
    <Badge variant="outline" className={cn("whitespace-nowrap", cfg.className)}>
      {cfg.label}
    </Badge>
  )
}

const DispatchStatusBadge = ({
  status,
}: {
  status: EquipmentDispatchStatus | string
}) => {
  const cfg = STATUS_CONFIG[status]
  return (
    <Badge
      variant="outline"
      className={cn(
        "whitespace-nowrap",
        cfg?.className ??
          "border-border bg-muted text-muted-foreground dark:border-border"
      )}
    >
      {cfg?.label ?? status}
    </Badge>
  )
}

const buildParams = (search: string, page: number) => {
  const params = new URLSearchParams()
  if (search) params.set("search", search)
  if (page > 1) params.set("page", String(page))
  const query = params.toString()
  return query ? `?${query}` : ""
}

type TabValue = "changes" | "damage-loss"

/**
 * Admin-only page for reviewing dispatch activity. The "Dispatch Changes"
 * tab groups changes per funeral case — one row per case that can be pressed
 * to view all modified dispatch requests within it. The "Damage & Loss" tab
 * keeps the existing report of units recorded as damaged or lost on returns.
 */
const AdminDispatchRequests = () => {
  const [searchParams, setSearchParams] = useSearchParams()

  const tab = (searchParams.get("tab") as TabValue) || "changes"
  const searchTerm = searchParams.get("search") ?? ""
  const page = Number(searchParams.get("page") ?? "1") || 1

  const [inputValue, setInputValue] = React.useState(searchTerm)
  const [changes, setChanges] = React.useState<DispatchChangePagination | null>(
    null
  )
  const [report, setReport] = React.useState<DamageLossPagination | null>(null)
  const [loading, setLoading] = React.useState(true)
  const [error, setError] = React.useState<string | null>(null)
  const [expandedCases, setExpandedCases] = React.useState<Set<string>>(
    new Set()
  )

  React.useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setInputValue(searchTerm)
  }, [searchTerm])

  const load = React.useCallback(async () => {
    setLoading(true)
    setError(null)

    try {
      const params = buildParams(searchTerm, page)
      if (tab === "changes") {
        setChanges(await fetchDispatchChanges(params))
      } else {
        setReport(await fetchDamageLossReport(params))
      }
    } catch (error) {
      setError(
        extractApiError(
          error,
          tab === "changes"
            ? "Failed to load dispatch changes."
            : "Failed to load the damage and loss report."
        )
      )
    } finally {
      setLoading(false)
    }
  }, [tab, searchTerm, page])

  React.useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load()
  }, [load])

  const applySearch = (event: React.FormEvent) => {
    event.preventDefault()
    const params = new URLSearchParams()
    params.set("tab", tab)
    if (inputValue.trim()) params.set("search", inputValue.trim())
    setSearchParams(params)
  }

  const goToPage = (next: number) => {
    if (next < 1) return
    const params = new URLSearchParams()
    params.set("tab", tab)
    if (searchTerm) params.set("search", searchTerm)
    if (next > 1) params.set("page", String(next))
    setSearchParams(params)
  }

  const changeTab = (value: string) => {
    const params = new URLSearchParams()
    params.set("tab", value)
    if (searchTerm) params.set("search", searchTerm)
    setSearchParams(params)
  }

  const clearSearch = () => {
    const params = new URLSearchParams()
    params.set("tab", tab)
    setInputValue("")
    setSearchParams(params)
  }

  const toggleCase = (funeralCaseId: string) => {
    setExpandedCases((prev) => {
      const next = new Set(prev)
      if (next.has(funeralCaseId)) next.delete(funeralCaseId)
      else next.add(funeralCaseId)
      return next
    })
  }

  const isExpanded = (funeralCaseId: string) => expandedCases.has(funeralCaseId)

  const searchForm = (
    <form onSubmit={applySearch} className="relative w-full sm:w-72">
      <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
      <Input
        value={inputValue}
        onChange={(event) => setInputValue(event.target.value)}
        placeholder={
          tab === "changes"
            ? "Search case no., deceased, item, reviewer…"
            : "Search case no., item…"
        }
        className="pl-9"
      />
      {inputValue && (
        <button
          type="button"
          aria-label="Clear search"
          onClick={clearSearch}
          className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-0.5 text-muted-foreground transition hover:text-foreground"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      )}
    </form>
  )

  const loadingRow = (
    <div className="flex items-center justify-center gap-2 py-16 text-sm text-muted-foreground">
      <Loader2 className="h-4 w-4 animate-spin" />
      Loading…
    </div>
  )

  const errorRow = (
    <div className="flex flex-col items-center gap-3 py-16">
      <p className="text-sm text-destructive">{error}</p>
      <Button variant="outline" size="sm" onClick={() => void load()}>
        Try Again
      </Button>
    </div>
  )

  const pagination = (
    paginator: DispatchChangePagination | DamageLossPagination | null
  ) => {
    if (!paginator || paginator.total === 0) return null
    return (
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-muted-foreground">
          Showing{" "}
          <span className="font-medium text-foreground">
            {paginator.from ?? 0}
          </span>
          –
          <span className="font-medium text-foreground">
            {paginator.to ?? 0}
          </span>{" "}
          of{" "}
          <span className="font-medium text-foreground">{paginator.total}</span>
        </p>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={loading || page <= 1}
            onClick={() => goToPage(page - 1)}
          >
            <ChevronLeft className="h-4 w-4" />
            Previous
          </Button>
          <span className="text-xs text-muted-foreground">
            Page {paginator.current_page} of {paginator.last_page}
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={loading || page >= paginator.last_page}
            onClick={() => goToPage(page + 1)}
          >
            Next
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>
    )
  }

  const changeCases = changes?.data ?? []
  const damageRows = report?.data ?? []

  return (
    <div className="flex flex-col gap-6 p-6">
      {/* ---------- Header ---------- */}
      <div className="relative mb-6 overflow-hidden rounded-2xl border bg-gradient-to-br from-muted/60 via-background to-background p-6 sm:p-8">
        <div
          aria-hidden
          className="pointer-events-none absolute -top-16 -right-16 h-48 w-48 rounded-full bg-primary opacity-20 blur-3xl"
        />

        <div className="relative flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-3">
            <div>
              <p className="text-xs font-medium tracking-[0.2em] text-muted-foreground uppercase">
                Operations
              </p>
              <h1 className="mt-1 flex items-center gap-3 text-3xl font-semibold tracking-tight sm:text-4xl">
                <Truck className="h-7 w-7 text-primary sm:h-8 sm:w-8" />
                Dispatch Requests
              </h1>
            </div>
            <p className="max-w-xl text-sm text-muted-foreground">
              See what needs your attention at a glance — review outcomes,
              custodian changes, damage and loss — grouped per funeral case.
              Press a case to inspect every item request. Read-only.
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <Button
              variant="outline"
              size="icon"
              onClick={() => void load()}
              disabled={loading}
              aria-label="Refresh dispatch requests"
            >
              <RefreshCw
                className={cn("h-4 w-4", loading && "animate-spin")}
              />
            </Button>
          </div>
        </div>
      </div>

      <Tabs value={tab} onValueChange={changeTab}>
        <TabsList>
          <TabsTrigger value="changes">Dispatch Requests</TabsTrigger>
          <TabsTrigger value="damage-loss">Damage &amp; Loss</TabsTrigger>
        </TabsList>

        {/* ---------- Dispatch Changes tab (grouped per case) ---------- */}
        <TabsContent value="changes" className="mt-4 space-y-4">
          <Card>
            <CardHeader className="gap-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <CardTitle className="text-base">
                  Dispatch requests by case
                </CardTitle>
                {searchForm}
              </div>
            </CardHeader>
            <CardContent className="p-0">
              {loading ? (
                loadingRow
              ) : error ? (
                errorRow
              ) : changeCases.length === 0 ? (
                <div className="py-16">
                  <EmptyState
                    icon={Inbox}
                    title="No dispatch requests"
                    description={
                      searchTerm
                        ? `No dispatch requests match “${searchTerm}”.`
                        : "No equipment has been requested for any funeral case yet."
                    }
                  />
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-8"> </TableHead>
                        <TableHead>Case / Deceased</TableHead>
                        <TableHead>Review outcome</TableHead>
                        <TableHead className="text-right">Changed items</TableHead>
                        <TableHead>Dispatch status</TableHead>
                        <TableHead>Reviewed</TableHead>
                        <TableHead>Driver / Rider</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {changeCases.map((c) => (
                        <React.Fragment key={c.funeral_case_id}>
                          {/* Case summary row (clickable to expand) */}
                          <TableRow
                            className="group cursor-pointer border-b border-muted/20 transition-colors hover:bg-muted/50"
                            onClick={() => toggleCase(c.funeral_case_id)}
                            role="button"
                            tabIndex={0}
                            aria-label={`View dispatch requests for case ${c.case_number ?? c.funeral_case_id}`}
                            onKeyDown={(e) => {
                              if (e.key === "Enter" || e.key === " ") {
                                e.preventDefault()
                                toggleCase(c.funeral_case_id)
                              }
                            }}
                          >
                            <TableCell className="w-8">
                              <ChevronRight
                                className={cn(
                                  "h-4 w-4 text-muted-foreground transition-transform",
                                  isExpanded(c.funeral_case_id)
                                    ? "rotate-90"
                                    : ""
                                )}
                              />
                            </TableCell>
                            <TableCell className="min-w-[180px]">
                              <Link
                                to={`/admin/wake-schedule/${c.funeral_case_id}`}
                                className="font-medium text-primary hover:underline"
                                onClick={(event) => event.stopPropagation()}
                              >
                                {c.case_number ?? "—"}
                              </Link>
                              <p className="text-xs text-muted-foreground">
                                {c.deceased_name ?? "—"}
                              </p>
                            </TableCell>
                            <TableCell>
                              <OutcomeBadge outcome={c.review_outcome} />
                            </TableCell>
                            <TableCell className="text-right whitespace-nowrap">
                              {c.changed_count > 0 ? (
                                <span className="font-medium text-amber-600 dark:text-amber-400">
                                  {c.changed_count} of {c.dispatch_count} changed
                                </span>
                              ) : (
                                <span className="text-muted-foreground">
                                  0 of {c.dispatch_count}
                                </span>
                              )}
                            </TableCell>
                            <TableCell>
                              <DispatchStatusBadge status={c.dispatch_status} />
                            </TableCell>
                            <TableCell className="whitespace-nowrap">
                              <p className="text-muted-foreground">
                                {formatDateTime(c.latest_reviewed_at)}
                              </p>
                              {c.reviewer_name && (
                                <p className="text-xs text-muted-foreground">
                                  by {c.reviewer_name}
                                </p>
                              )}
                            </TableCell>
                            <TableCell className="whitespace-nowrap text-muted-foreground">
                              {c.deliverer_name ?? "—"}
                            </TableCell>
                          </TableRow>

                          {/* Expanded dispatch detail rows */}
                          {isExpanded(c.funeral_case_id) && (
                            <TableRow className="border-b border-muted/20 bg-muted/30">
                              <TableCell colSpan={7}>
                                <div className="border-t border-muted/30 p-3">
                                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                                    <p className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
                                      Items ({c.dispatches.length})
                                    </p>
                                    {c.changed_count > 0 && (
                                      <Badge
                                        variant="outline"
                                        className="border-amber-200 bg-amber-500/10 text-amber-700 dark:border-amber-800/30 dark:bg-amber-900/20 dark:text-amber-400"
                                      >
                                        {c.changed_count} adjusted by custodian
                                      </Badge>
                                    )}
                                  </div>
                                  <div className="overflow-x-auto">
                                    <Table>
                                      <TableHeader>
                                        <TableRow>
                                          <TableHead className="text-left">
                                            Item
                                          </TableHead>
                                          <TableHead className="text-right">
                                            Previous Qty
                                          </TableHead>
                                          <TableHead className="text-right">
                                            Actual Qty
                                          </TableHead>
                                          <TableHead className="text-left">
                                            Status
                                          </TableHead>
                                          <TableHead className="text-left">
                                            Reviewed by
                                          </TableHead>
                                          <TableHead className="text-left">
                                            Driver / Rider
                                          </TableHead>
                                          <TableHead className="text-left">
                                            Feedback
                                          </TableHead>
                                        </TableRow>
                                      </TableHeader>
                                      <TableBody>
                                        {c.dispatches.map((d) => (
                                            <TableRow
                                              key={d.id}
                                              className={cn(
                                                "text-sm",
                                                d.changed && "bg-amber-500/5"
                                              )}
                                            >
                                              <TableCell className="font-medium">
                                                <div className="flex items-start gap-2">
                                                  <div className="min-w-0">
                                                    <p>{d.item_name ?? "Item"}</p>
                                                    {(d.description ||
                                                      d.item_number) && (
                                                      <p className="truncate text-xs font-normal text-muted-foreground">
                                                        {[
                                                          d.description,
                                                          d.item_number,
                                                        ]
                                                          .filter(Boolean)
                                                          .join(" · ")}
                                                      </p>
                                                    )}
                                                  </div>
                                                  {d.changed && (
                                                    <Badge
                                                      variant="outline"
                                                      className="shrink-0 border-amber-200 bg-amber-500/10 text-amber-700 dark:border-amber-800/30 dark:bg-amber-900/20 dark:text-amber-400"
                                                    >
                                                      Changed
                                                    </Badge>
                                                  )}
                                                </div>
                                              </TableCell>
                                              <TableCell className="text-right whitespace-nowrap text-muted-foreground">
                                                {d.previous_quantity ?? "—"}
                                              </TableCell>
                                              <TableCell className="text-right whitespace-nowrap">
                                                {d.quantity} {d.unit ?? ""}
                                              </TableCell>
                                              <TableCell className="whitespace-nowrap">
                                                <DispatchStatusBadge
                                                  status={d.status}
                                                />
                                              </TableCell>
                                              <TableCell className="whitespace-nowrap">
                                                <p className="text-muted-foreground">
                                                  {d.reviewed_by ?? "—"}
                                                </p>
                                                {d.reviewed_at && (
                                                  <p className="text-xs text-muted-foreground">
                                                    {formatDateTime(d.reviewed_at)}
                                                  </p>
                                                )}
                                              </TableCell>
                                              <TableCell className="whitespace-nowrap text-muted-foreground">
                                                {d.dispatcher_name ?? "—"}
                                              </TableCell>
                                              <TableCell className="max-w-xs text-muted-foreground">
                                                {d.custodian_feedback ?? "—"}
                                              </TableCell>
                                            </TableRow>
                                        ))}
                                      </TableBody>
                                    </Table>
                                  </div>
                                </div>
                              </TableCell>
                            </TableRow>
                          )}
                        </React.Fragment>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
          {pagination(changes)}
        </TabsContent>

        {/* ---------- Damage & Loss tab (existing report) ---------- */}
        <TabsContent value="damage-loss" className="mt-4 space-y-4">
          <div className="grid gap-4 sm:grid-cols-3">
            <StatCard
              label="Units damaged"
              value={report?.totals?.damaged ?? 0}
              accent="text-amber-600 dark:text-amber-400"
            />
            <StatCard
              label="Units lost"
              value={report?.totals?.lost ?? 0}
              accent="text-destructive"
            />
            <StatCard
              label="Records"
              value={report?.total ?? 0}
              accent="text-foreground"
            />
          </div>

          <Card>
            <CardHeader className="gap-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <CardTitle className="text-base">
                  Reported damage &amp; loss
                </CardTitle>
                {searchForm}
              </div>
            </CardHeader>
            <CardContent className="p-0">
              {loading ? (
                loadingRow
              ) : error ? (
                errorRow
              ) : damageRows.length === 0 ? (
                <div className="py-16">
                  <EmptyState
                    icon={Inbox}
                    title="Nothing reported"
                    description={
                      searchTerm
                        ? `No damaged or lost equipment matches “${searchTerm}”.`
                        : "No equipment has been recorded as damaged or lost yet."
                    }
                  />
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Reported</TableHead>
                        <TableHead>Case No.</TableHead>
                        <TableHead>Item</TableHead>
                        <TableHead className="text-right">Damaged</TableHead>
                        <TableHead className="text-right">Lost</TableHead>
                        <TableHead>Notes</TableHead>
                        <TableHead>Recorded by</TableHead>
                        <TableHead>Returned by</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {damageRows.map((entry) => (
                        <TableRow key={entry.id}>
                          <TableCell className="whitespace-nowrap text-muted-foreground">
                            {formatDateTime(entry.returned_at)}
                          </TableCell>
                          <TableCell className="font-medium">
                            {entry.case_number ? (
                              <Link
                                to={`/admin/wake-schedule/${entry.funeral_case_id}`}
                                className="text-primary hover:underline"
                              >
                                {entry.case_number}
                              </Link>
                            ) : (
                              "—"
                            )}
                          </TableCell>
                          <TableCell>
                            <div className="space-y-0.5">
                              <p className="font-medium text-foreground">
                                {entry.item_name ?? "Item"}
                              </p>
                              {(entry.description || entry.item_number) && (
                                <p className="text-xs text-muted-foreground">
                                  {[entry.description, entry.item_number]
                                    .filter(Boolean)
                                    .join(" · ")}
                                </p>
                              )}
                            </div>
                          </TableCell>
                          <TableCell className="text-right">
                            {entry.quantity_damaged > 0 ? (
                              <Badge
                                variant="outline"
                                className="border-transparent bg-amber-500/10 text-amber-600 dark:text-amber-400"
                              >
                                {entry.quantity_damaged}
                              </Badge>
                            ) : (
                              <span className="text-muted-foreground">—</span>
                            )}
                          </TableCell>
                          <TableCell className="text-right">
                            {entry.quantity_lost > 0 ? (
                              <Badge
                                variant="outline"
                                className="border-transparent bg-destructive/10 text-destructive"
                              >
                                {entry.quantity_lost}
                              </Badge>
                            ) : (
                              <span className="text-muted-foreground">—</span>
                            )}
                          </TableCell>
                          <TableCell className="max-w-xs text-muted-foreground">
                            {entry.notes ? (
                              entry.notes
                            ) : (
                              <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400">
                                <AlertTriangle className="h-3 w-3" />
                                No note
                              </span>
                            )}
                          </TableCell>
                          <TableCell className="whitespace-nowrap text-muted-foreground">
                            {entry.reported_by ?? "—"}
                          </TableCell>
                          <TableCell className="whitespace-nowrap text-muted-foreground">
                            {entry.returned_by ?? "—"}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
          {pagination(report)}
        </TabsContent>
      </Tabs>
    </div>
  )
}

const StatCard = ({
  label,
  value,
  accent,
}: {
  label: string
  value: number
  accent: string
}) => (
  <Card>
    <CardContent className="space-y-1 py-5">
      <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
        {label}
      </p>
      <p className={`text-2xl font-semibold ${accent}`}>{value}</p>
    </CardContent>
  </Card>
)

export default AdminDispatchRequests
