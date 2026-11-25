import { useCallback, useEffect, useMemo, useState } from "react"
import { useSearchParams } from "react-router-dom"
import {
  AlertCircle,
  CheckCircle2,
  ChevronRight,
  Loader2,
  Package,
  RefreshCw,
  Search,
  Truck,
  X,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { cn } from "@/lib/utils"
import {
  fetchAllPendingEquipmentRequests,
  fetchDeliverers,
  reviewPendingCaseRequests,
} from "@/services/case.service"
import type {
  FuneralCaseEquipmentDispatch,
  DelivererOption,
  ReviewEquipmentPayload,
} from "@/types/case.type"
import { extractApiError } from "@/lib/apiError"
import { toast } from "sonner"

/* ---------- helpers ---------- */

// Backend returns "YYYY-MM-DD HH:mm:ss" (space-separated) which Safari parses
// as Invalid Date. Normalize to ISO before constructing.
const parseDate = (value?: string | null): Date | null => {
  if (!value) return null
  const normalized = value.includes("T") ? value : value.replace(" ", "T")
  const date = new Date(normalized)
  return Number.isNaN(date.getTime()) ? null : date
}

const formatDateTime = (value?: string | null) => {
  const date = parseDate(value)
  if (!date) return "—"
  return date.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  })
}

/** One consistent label for both the dropdown option and the selected value. */
const formatDeliverer = (d: DelivererOption): string =>
  d.role ? `${d.name} (${d.role})` : d.name

const STATUS_CONFIG: Record<string, { label: string; className: string }> = {
  pending: {
    label: "Pending Review",
    className: cn(
      "border-yellow-200 bg-yellow-100 text-yellow-800",
      "dark:border-yellow-800/30 dark:bg-yellow-900/20 dark:text-yellow-400"
    ),
  },
  dispatched: {
    label: "Dispatched",
    className: cn(
      "border-blue-200 bg-blue-500/10 text-blue-700",
      "dark:border-blue-800/30 dark:bg-blue-900/20 dark:text-blue-400"
    ),
  },
  partially_returned: {
    label: "Partially Returned",
    className: cn(
      "border-amber-200 bg-amber-500/10 text-amber-700",
      "dark:border-amber-800/30 dark:bg-amber-900/20 dark:text-amber-400"
    ),
  },
  cancelled: {
    label: "Cancelled",
    className: cn(
      "border-slate-200 bg-slate-100 text-slate-700",
      "dark:border-slate-800/30 dark:bg-slate-900/20 dark:text-slate-400"
    ),
  },
  returned: {
    label: "Returned",
    className: cn(
      "border-emerald-200 bg-emerald-500/10 text-emerald-700",
      "dark:border-emerald-800/30 dark:bg-emerald-900/20 dark:text-emerald-400"
    ),
  },
}

interface PendingCase {
  funeral_case_id: string
  case_number: string | null
  deceased_name: string | null
  created_at: string | null
  dispatches: FuneralCaseEquipmentDispatch[]
}

/* ---------- small presentational bits ---------- */

const StatusBadge = ({ status }: { status: string }) => {
  const cfg = STATUS_CONFIG[status]
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-medium whitespace-nowrap",
        cfg?.className ?? "border-border bg-muted text-muted-foreground"
      )}
    >
      {cfg?.label ?? status}
    </span>
  )
}

/** Whether this case already has custodian feedback/quantity adjustments. */
const ReviewStateBadge = ({ sent }: { sent: boolean }) => (
  <span
    className={cn(
      "inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-medium whitespace-nowrap",
      sent
        ? "border-amber-200 bg-amber-500/10 text-amber-700 dark:border-amber-800/30 dark:bg-amber-900/20 dark:text-amber-400"
        : "border-yellow-200 bg-yellow-500/10 text-yellow-700 dark:border-yellow-800/30 dark:bg-yellow-900/20 dark:text-yellow-400"
    )}
  >
    {sent ? "Changes sent" : "Awaiting review"}
  </span>
)

/* ---------- page ---------- */

const DispatchRequestsIndex = () => {
  const [searchParams] = useSearchParams()
  const [cases, setCases] = useState<PendingCase[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [searchTerm, setSearchTerm] = useState(
    () => searchParams.get("search") ?? ""
  )

  const [showReviewDialog, setShowReviewDialog] = useState(false)
  const [selectedCase, setSelectedCase] = useState<PendingCase | null>(null)
  const [reviewSubmitting, setReviewSubmitting] = useState(false)
  const [reviewAction, setReviewAction] = useState<"approve" | "changes">(
    "approve"
  )
  const [reviewFeedback, setReviewFeedback] = useState("")
  const [selectedDelivererId, setSelectedDelivererId] = useState("")
  // Keyed by item_detail_id. Empty string = no override.
  const [quantityOverrides, setQuantityOverrides] = useState<
    Record<string, string>
  >({})
  const [deliverers, setDeliverers] = useState<DelivererOption[]>([])
  const [deliverersLoading, setDeliverersLoading] = useState(false)

  const loadCases = useCallback(async (opts?: { silent?: boolean }) => {
    if (opts?.silent) setRefreshing(true)
    else setLoading(true)
    setError(null)
    try {
      const data = await fetchAllPendingEquipmentRequests()
      setCases(data.cases)
    } catch (err) {
      setError(
        extractApiError(err, "Failed to load equipment dispatch requests.")
      )
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadCases()
  }, [loadCases])

  useEffect(() => {
    let cancelled = false
    const run = async () => {
      setDeliverersLoading(true)
      try {
        const data = await fetchDeliverers()
        if (!cancelled) setDeliverers(data)
      } catch (err) {
        if (!cancelled) {
          console.error("Failed to load deliverers:", err)
          setDeliverers([])
        }
      } finally {
        if (!cancelled) setDeliverersLoading(false)
      }
    }
    void run()
    return () => {
      cancelled = true
    }
  }, [])

  const filteredCases = useMemo(() => {
    const term = searchTerm.trim().toLowerCase()
    if (!term) return cases
    return cases.filter(
      (c) =>
        (c.case_number ?? "").toLowerCase().includes(term) ||
        (c.deceased_name ?? "").toLowerCase().includes(term) ||
        c.dispatches.some((d) =>
          `${d.item_name ?? ""} ${d.item_number ?? ""}`
            .toLowerCase()
            .includes(term)
        )
    )
  }, [cases, searchTerm])

  const openReview = (c: PendingCase) => {
    setSelectedCase(c)
    setShowReviewDialog(true)
    setReviewAction("approve")
    setReviewFeedback("")
    setSelectedDelivererId("")
    setQuantityOverrides({})
  }

  const closeReview = () => {
    if (reviewSubmitting) return
    setShowReviewDialog(false)
    setSelectedCase(null)
  }

  // Reset overrides when toggling to "approve" (quantity overrides only apply
  // to "changes"). Feedback is preserved so it isn't lost if the reviewer
  // toggles between actions or dispatches some items first.
  const changeAction = (action: "approve" | "changes") => {
    setReviewAction(action)
    if (action === "approve") {
      setQuantityOverrides({})
    } else {
      setSelectedDelivererId("")
    }
  }

  const overrides = useMemo(() => {
    if (!selectedCase) return []
    return Object.entries(quantityOverrides)
      .map(([itemDetailId, raw]) => ({ item_detail_id: itemDetailId, raw }))
      .filter(({ raw }) => raw !== "")
      .map(({ item_detail_id, raw }) => ({
        item_detail_id,
        quantity: Number(raw),
      }))
      .filter(({ quantity }) => Number.isFinite(quantity) && quantity >= 0)
  }, [quantityOverrides, selectedCase])

  const selectedDeliverer = useMemo(
    () => deliverers.find((d) => d.id === selectedDelivererId) ?? null,
    [deliverers, selectedDelivererId]
  )

  const handleReview = async () => {
    if (!selectedCase) return
    setReviewSubmitting(true)
    try {
      const payload: ReviewEquipmentPayload = {
        action: reviewAction,
        feedback: reviewAction === "changes" ? reviewFeedback.trim() : null,
        dispatched_by: reviewAction === "approve" ? selectedDelivererId : null,
        ...(reviewAction === "changes" && overrides.length > 0
          ? { items: overrides }
          : {}),
      }
      await reviewPendingCaseRequests(selectedCase.funeral_case_id, payload)

      if (reviewAction === "approve") {
        const outOfStockItems = selectedCase.dispatches.filter((d) => {
          const stock = d.stock ?? 0
          const overrideRaw = quantityOverrides[d.item_detail_id] ?? ""
          const overrideNum = overrideRaw === "" ? null : Number(overrideRaw)
          const effectiveQty =
            overrideNum !== null && Number.isFinite(overrideNum)
              ? overrideNum
              : d.quantity
          return stock > 0 && effectiveQty > stock
        })

        if (outOfStockItems.length > 0) {
          const itemNames = outOfStockItems
            .map((d) => d.item_name ?? d.item_detail_id)
            .join(", ")
          toast.warning(
            `Insufficient stock for: ${itemNames}. Dispatched quantity exceeds available stock.`
          )
        } else {
          toast.success("All dispatch requests approved.")
        }
      } else {
        toast.success("Changes requested for all items.")
      }
      closeReview()
      await loadCases({ silent: true })
    } catch (error) {
      toast.error(extractApiError(error, "Failed to review dispatch requests."))
    } finally {
      setReviewSubmitting(false)
    }
  }

  /* ---------- render ---------- */

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center gap-2">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        <span className="text-sm text-muted-foreground">Loading requests…</span>
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center gap-2 py-20 text-center">
        <AlertCircle className="h-8 w-8 text-destructive" />
        <h2 className="text-sm font-medium">{error}</h2>
        <Button variant="outline" size="sm" onClick={() => void loadCases()}>
          Try Again
        </Button>
      </div>
    )
  }

  return (
    <div className="container mx-auto p-6">
      {/* Hero */}
      <div className="relative mb-6 overflow-hidden rounded-2xl border bg-gradient-to-br from-muted/60 via-background to-background p-6 sm:p-8">
        <div
          aria-hidden
          className="pointer-events-none absolute -top-16 -right-16 h-48 w-48 rounded-full bg-primary opacity-20 blur-3xl"
        />

        <div className="relative flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-3">
            <div>
              <p className="text-xs font-medium tracking-[0.2em] text-muted-foreground uppercase">
                Equipment Dispatch Requests
              </p>
              <h1 className="mt-1 flex items-center gap-3 text-3xl font-semibold tracking-tight sm:text-4xl">
                <Truck className="h-7 w-7 text-primary sm:h-8 sm:w-8" />
                Dispatch Requests
              </h1>
            </div>
            <p className="max-w-xl text-sm text-muted-foreground">
              Review pending wake equipment dispatch requests grouped by funeral
              case. Approve or request changes for all items in a case at once,
              and assign a driver/rider to deliver them.
            </p>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => void loadCases({ silent: true })}
            disabled={refreshing}
            aria-label="Refresh requests"
          >
            <RefreshCw
              className={cn("h-4 w-4", refreshing && "animate-spin")}
            />
            Refresh
          </Button>
        </div>
      </div>

      <div className="mt-6 flex flex-col gap-4">
        {/* Search */}
        <div className="relative w-full sm:w-72">
          <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            id="search"
            placeholder="Search case no., deceased, or item…"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-9"
            aria-label="Search dispatch requests"
          />
          {searchTerm && (
            <button
              type="button"
              onClick={() => setSearchTerm("")}
              className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-1 text-muted-foreground hover:bg-muted"
              aria-label="Clear search"
            >
              <X className="h-3 w-3" />
            </button>
          )}
        </div>

        {/* Cases table */}
        <Card>
          <CardHeader>
            <CardTitle>
              {searchTerm ? "Matching Cases" : "Pending Cases"} (
              {filteredCases.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            {filteredCases.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-1 py-12 text-center">
                <Package className="h-8 w-8 text-muted-foreground" />
                <p className="text-sm font-medium">
                  {searchTerm
                    ? "No matches for your search"
                    : "No pending requests"}
                </p>
                <p className="text-xs text-muted-foreground">
                  {searchTerm
                    ? "Try a different case number, name, or item."
                    : "There are no equipment dispatch requests awaiting review."}
                </p>
                {searchTerm && (
                  <Button
                    variant="outline"
                    size="sm"
                    className="mt-2"
                    onClick={() => setSearchTerm("")}
                  >
                    Clear search
                  </Button>
                )}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Case / Deceased</TableHead>
                      <TableHead>Review state</TableHead>
                      <TableHead className="text-right">Items</TableHead>
                      <TableHead className="text-right">Changed</TableHead>
                      <TableHead>Requested</TableHead>
                      <TableHead className="text-right">Action</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredCases.map((c) => {
                      const changedCount = c.dispatches.filter(
                        (d) => d.quantity_changed
                      ).length
                      const hasFeedback = c.dispatches.some(
                        (d) => !!d.custodian_feedback
                      )
                      const totalUnits = c.dispatches.reduce(
                        (sum, d) => sum + (d.quantity || 0),
                        0
                      )
                      const requestedAt =
                        c.dispatches[0]?.created_at ?? c.created_at
                      return (
                        <TableRow
                          key={c.funeral_case_id}
                          className="group cursor-pointer transition-colors hover:bg-muted/50"
                          onClick={() => openReview(c)}
                          tabIndex={0}
                          role="button"
                          aria-label={`Review dispatch requests for case ${c.case_number ?? c.funeral_case_id}`}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault()
                              openReview(c)
                            }
                          }}
                        >
                          <TableCell className="min-w-[160px] whitespace-nowrap">
                            <p className="font-medium">
                              {c.case_number ?? "—"}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {c.deceased_name ?? "—"}
                            </p>
                          </TableCell>
                          <TableCell>
                            <ReviewStateBadge
                              sent={hasFeedback || changedCount > 0}
                            />
                          </TableCell>
                          <TableCell className="text-right whitespace-nowrap">
                            <span className="font-medium">
                              {c.dispatches.length}
                            </span>{" "}
                            <span className="text-xs text-muted-foreground">
                              items · {totalUnits} units
                            </span>
                          </TableCell>
                          <TableCell className="text-right whitespace-nowrap">
                            {changedCount > 0 ? (
                              <span className="font-medium text-amber-600 dark:text-amber-400">
                                {changedCount} of {c.dispatches.length}
                              </span>
                            ) : (
                              <span className="text-muted-foreground">—</span>
                            )}
                          </TableCell>
                          <TableCell className="whitespace-nowrap text-muted-foreground">
                            {formatDateTime(requestedAt)}
                          </TableCell>
                          <TableCell className="text-right">
                            <span className="inline-flex items-center gap-1 text-xs text-muted-foreground group-hover:text-foreground">
                              Review <ChevronRight className="h-3 w-3" />
                            </span>
                          </TableCell>
                        </TableRow>
                      )
                    })}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Review dialog */}
      <Dialog
        open={showReviewDialog}
        onOpenChange={(open) => {
          if (!open) closeReview()
        }}
      >
        <DialogContent className="sm:max-w-[720px]">
          <DialogHeader>
            <DialogTitle>Review Dispatch Requests</DialogTitle>
            <DialogDescription>
              Review all pending items for case{" "}
              <span className="font-medium">
                {selectedCase?.case_number ?? "—"}
              </span>
              . Choose an action and assign a driver/rider.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            {/* Items */}
            <div className="rounded-lg border bg-muted/50 p-4">
              <p className="mb-3 text-xs font-medium tracking-wider text-muted-foreground uppercase">
                Items ({selectedCase?.dispatches.length ?? 0})
              </p>
              <div className="max-h-64 space-y-2 overflow-y-auto pr-1">
                {selectedCase?.dispatches.map((d) => {
                  const stock = d.stock ?? 0
                  const overrideRaw = quantityOverrides[d.item_detail_id] ?? ""
                  const overrideNum =
                    overrideRaw === "" ? null : Number(overrideRaw)
                  const invalid =
                    overrideNum !== null &&
                    (!Number.isFinite(overrideNum) || overrideNum < 0)
                  return (
                    <div
                      key={d.id}
                      className="flex flex-col gap-2 border-b border-muted/20 py-2 last:border-0 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm leading-none font-medium">
                          {d.item_name ?? "—"}
                        </p>
                        {d.description && (
                          <p className="max-w-[200px] truncate text-[10px] text-muted-foreground">
                            {d.description}
                          </p>
                        )}
                        <p className="truncate text-xs text-muted-foreground">
                          {d.item_number ? `${d.item_number} · ` : ""}
                          {d.unit ?? "unit"} ×{" "}
                          {d.quantity_changed && d.previous_quantity != null ? (
                            <>
                              <span className="text-muted-foreground line-through">
                                {d.previous_quantity}
                              </span>{" "}
                              <ChevronRight className="h-3 w-3 text-muted-foreground" />
                              <span className="font-medium text-amber-600 dark:text-amber-400">
                                {d.quantity}
                              </span>
                            </>
                          ) : (
                            <span className="font-medium">{d.quantity}</span>
                          )}
                        </p>
                      </div>

                      {reviewAction === "changes" ? (
                        <div className="flex flex-wrap items-center justify-end gap-2">
                          <span className="shrink-0 text-xs text-muted-foreground">
                            Stock: {stock}
                          </span>
                          <Input
                            type="number"
                            min="0"
                            step="1"
                            aria-label={`New quantity for ${d.item_name ?? d.id}`}
                            placeholder={String(d.quantity)}
                            value={overrideRaw}
                            onChange={(e) => {
                              const value = e.target.value
                              setQuantityOverrides((prev) => {
                                const next = { ...prev }
                                if (value === "") delete next[d.item_detail_id]
                                else next[d.item_detail_id] = value
                                return next
                              })
                            }}
                            className={cn(
                              "h-8 w-20 shrink-0 text-right",
                              invalid &&
                                "border-destructive focus-visible:ring-destructive"
                            )}
                            disabled={reviewSubmitting}
                          />
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() =>
                              setQuantityOverrides((prev) => ({
                                ...prev,
                                [d.item_detail_id]: "0",
                              }))
                            }
                            disabled={reviewSubmitting}
                            className="h-8 shrink-0 text-xs text-destructive hover:text-destructive"
                          >
                            Remove
                          </Button>
                        </div>
                      ) : (
                        <div className="flex items-end gap-2">
                          <StatusBadge status={d.status} />
                          <span className="text-xs whitespace-nowrap text-muted-foreground">
                            Stock: {stock}
                          </span>
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            </div>

            {/* Custodian feedback (shown once) */}
            {(() => {
              const feedback = selectedCase?.dispatches
                .map((d) => d.custodian_feedback)
                .find((v) => !!v)
              if (!feedback) return null
              const reviewerName = selectedCase?.dispatches
                .map((d) => d.reviewer?.name)
                .find((v) => !!v)
              const reviewedAt = selectedCase?.dispatches
                .map((d) => d.reviewed_at)
                .find((v) => !!v)
              return (
                <div className="space-y-1 rounded border border-amber-200 bg-amber-50 p-3 dark:border-amber-900/30 dark:bg-amber-900/20">
                  <p className="text-xs font-medium tracking-wider text-amber-800 uppercase dark:text-amber-400">
                    Custodian Feedback
                  </p>
                  <p className="text-sm text-amber-700 dark:text-amber-300">
                    {feedback}
                  </p>
                  {(reviewerName || reviewedAt) && (
                    <p className="text-xs text-amber-600 dark:text-amber-400">
                      {reviewerName && <>Reviewed by {reviewerName}</>}
                      {reviewerName && reviewedAt && " · "}
                      {reviewedAt && formatDateTime(reviewedAt)}
                    </p>
                  )}
                </div>
              )
            })()}

            {/* Action */}
            <fieldset className="space-y-2">
              <legend className="text-sm font-medium">Review Action</legend>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <label
                  className={cn(
                    "flex cursor-pointer items-center gap-2 rounded-lg border p-3 transition-colors",
                    reviewAction === "approve"
                      ? "border-primary bg-primary/5"
                      : "hover:bg-muted/50"
                  )}
                >
                  <input
                    type="radio"
                    name="review-action"
                    value="approve"
                    checked={reviewAction === "approve"}
                    onChange={() => changeAction("approve")}
                    className="h-4 w-4 cursor-pointer text-primary"
                  />
                  <CheckCircle2 className="h-4 w-4" />
                  <span className="text-sm font-medium">Approve All Items</span>
                </label>
                <label
                  className={cn(
                    "flex cursor-pointer items-center gap-2 rounded-lg border p-3 transition-colors",
                    reviewAction === "changes"
                      ? "border-amber-500 bg-amber-50 dark:border-amber-500/50 dark:bg-amber-900/20"
                      : "hover:bg-muted/50"
                  )}
                >
                  <input
                    type="radio"
                    name="review-action"
                    value="changes"
                    checked={reviewAction === "changes"}
                    onChange={() => changeAction("changes")}
                    className="h-4 w-4 cursor-pointer text-amber-600"
                  />
                  <AlertCircle className="h-4 w-4" />
                  <span className="text-sm font-medium">Make Changes</span>
                </label>
              </div>
            </fieldset>

            {/* Deliverer (approve only) */}
            {reviewAction === "approve" && (
              <div className="space-y-2">
                <Label htmlFor="deliverer">Assign Driver / Rider</Label>
                <Select
                  value={selectedDelivererId}
                  onValueChange={(value) => setSelectedDelivererId(value ?? "")}
                  disabled={
                    reviewSubmitting ||
                    deliverersLoading ||
                    deliverers.length === 0
                  }
                >
                  <SelectTrigger id="deliverer" className="w-full">
                    <SelectValue>
                      {selectedDeliverer
                        ? formatDeliverer(selectedDeliverer)
                        : deliverersLoading
                          ? "Loading delivery staff…"
                          : deliverers.length === 0
                            ? "No delivery staff available"
                            : "Select a driver or rider"}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {deliverers.map((d) => (
                      <SelectItem
                        key={d.id}
                        value={d.id}
                        label={formatDeliverer(d)}
                      >
                        {formatDeliverer(d)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {!selectedDelivererId &&
                  !deliverersLoading &&
                  deliverers.length > 0 && (
                    <p className="text-xs text-muted-foreground">
                      A driver or rider is required before approving.
                    </p>
                  )}
                {!deliverersLoading && deliverers.length === 0 && (
                  <p className="text-xs text-destructive">
                    No delivery staff are configured. Add one before approving.
                  </p>
                )}
              </div>
            )}

            {/* Feedback (changes only) */}
            {reviewAction === "changes" && (
              <div className="space-y-1">
                <Label htmlFor="feedback">
                  Feedback / Comments{" "}
                  <span className="text-destructive">*</span>
                </Label>
                <Textarea
                  id="feedback"
                  value={reviewFeedback}
                  onChange={(e) => setReviewFeedback(e.target.value)}
                  placeholder="Explain what changes you need (e.g., adjust quantities, substitute items)…"
                  className="min-h-[80px]"
                  disabled={reviewSubmitting}
                />
                <p className="text-xs text-muted-foreground">
                  Feedback is required when requesting changes.
                  {overrides.length > 0 && (
                    <>
                      {" "}
                      {overrides.length} quantity override
                      {overrides.length === 1 ? "" : "s"} will be applied.
                    </>
                  )}
                </p>
              </div>
            )}
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              type="button"
              onClick={closeReview}
              disabled={reviewSubmitting}
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={handleReview}
              disabled={
                reviewSubmitting ||
                (reviewAction === "approve" &&
                  (deliverersLoading ||
                    !selectedDelivererId ||
                    deliverers.length === 0)) ||
                (reviewAction === "changes" &&
                  (!reviewFeedback.trim() ||
                    Object.values(quantityOverrides).some(
                      (v) =>
                        v !== "" &&
                        (!Number.isFinite(Number(v)) || Number(v) < 0)
                    )))
              }
              className={cn(
                reviewAction === "approve"
                  ? "bg-primary text-primary-foreground hover:bg-primary/90"
                  : "bg-amber-600 text-amber-50 hover:bg-amber-700"
              )}
            >
              {reviewSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
              {reviewAction === "approve"
                ? "Approve All Items"
                : "Request Changes"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

export default DispatchRequestsIndex
