import * as React from "react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  AlertCircle,
  AlertTriangle,
  ChevronDown,
  Loader2,
  PackageOpen,
  Plus,
  RefreshCw,
  RotateCcw,
} from "lucide-react"
import { cn } from "@/lib/utils"
import type { FuneralCaseEquipmentDispatch } from "@/types/case.type"
import { fetchFuneralCaseEquipment } from "@/services/case.service"
import { extractApiError } from "@/lib/apiError"
import DispatchEquipmentDialog from "./DispatchEquipmentDialog"
import ReturnEquipmentDialog from "./ReturnEquipmentDialog"

interface Props {
  funeralCaseId: string
  caseNumber?: string | null
  /**
   * Whether the signed-in role may record dispatches/returns. Admins view
   * only.
   */
  canRecord?: boolean
}

const formatDateTime = (value?: string | null) => {
  if (!value) return "—"

  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return "—"

  return `${date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  })}, ${date.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
  })}`
}

const statusStyles: Record<string, string> = {
  dispatched:
    "border-transparent bg-blue-500/10 text-blue-600 dark:text-blue-400",
  partially_returned:
    "border-transparent bg-amber-500/10 text-amber-600 dark:text-amber-400",
  returned:
    "border-transparent bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
}

/** Latest explanation recorded for a damaged/lost batch, if any. */
const conditionNote = (
  dispatch: FuneralCaseEquipmentDispatch
): string | null => {
  const withNote = [...(dispatch.returns ?? [])]
    .reverse()
    .find(
      (entry) =>
        (entry.quantity_damaged > 0 || entry.quantity_lost > 0) && entry.notes
    )

  return withNote?.notes ?? null
}

/**
 * Equipment dispatch / return tracking for a single funeral case.
 *
 * Self-contained: it owns its own fetching so the hosting page only has to
 * drop it in with a case id. Dispatches are only ever created for `Fixed`
 * (reusable) items — the backend enforces this and deducts stock through the
 * shared UpdateStock action.
 */
const FuneralCaseEquipment = ({
  funeralCaseId,
  caseNumber,
  canRecord = true,
}: Props) => {
  const [dispatches, setDispatches] = React.useState<
    FuneralCaseEquipmentDispatch[]
  >([])
  const [loading, setLoading] = React.useState(true)
  const [error, setError] = React.useState<string | null>(null)

  const [dispatchOpen, setDispatchOpen] = React.useState(false)
  const [returnTarget, setReturnTarget] =
    React.useState<FuneralCaseEquipmentDispatch | null>(null)

  /** Track which dispatches have their history expanded (per-dispatch). */
  const [expandedHistories, setExpandedHistories] = React.useState<Set<string>>(
    new Set()
  )

  /** Track which dispatches have their return history expanded (per-dispatch). */
  const [expandedReturns, setExpandedReturns] = React.useState<Set<string>>(
    new Set()
  )

  const load = React.useCallback(async () => {
    setLoading(true)
    setError(null)

    try {
      const data = await fetchFuneralCaseEquipment(funeralCaseId)
      setDispatches(data)
    } catch (error) {
      setError(extractApiError(error, "Failed to load dispatched equipment."))
    } finally {
      setLoading(false)
    }
  }, [funeralCaseId])

  React.useEffect(() => {
    void load()
  }, [load])

  const totalOutstanding = dispatches.reduce(
    (sum, dispatch) => sum + dispatch.outstanding_quantity,
    0
  )

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <span className="text-xs text-muted-foreground">
          {loading ? (
            "Loading…"
          ) : dispatches.length === 0 ? (
            "Nothing dispatched yet"
          ) : (
            <>
              <span className="font-medium text-foreground">
                {dispatches.length}
              </span>{" "}
              item{dispatches.length === 1 ? "" : "s"} ·{" "}
              <span className="font-medium text-foreground">
                {totalOutstanding}
              </span>{" "}
              outstanding
            </>
          )}
        </span>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => void load()}
            disabled={loading}
            aria-label="Refresh equipment"
          >
            <RefreshCw
              className={cn("h-3.5 w-3.5", loading && "animate-spin")}
            />
            Refresh
          </Button>

          {canRecord && (
            <Button
              type="button"
              size="sm"
              onClick={() => setDispatchOpen(true)}
            >
              <Plus className="h-3.5 w-3.5" />
              Dispatch Equipment
            </Button>
          )}
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center gap-2 rounded-lg border border-dashed py-8 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" />
          Loading equipment…
        </div>
      ) : error ? (
        <div
          role="alert"
          className="flex items-start justify-between gap-3 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-xs text-destructive"
        >
          <span className="flex items-start gap-2">
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            {error}
          </span>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-6 text-xs"
            onClick={() => void load()}
          >
            Retry
          </Button>
        </div>
      ) : dispatches.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-1 rounded-lg border border-dashed py-8 text-center">
          <PackageOpen className="h-5 w-5 text-muted-foreground" />
          <p className="text-sm font-medium">No equipment dispatched yet</p>
          <p className="max-w-sm text-xs text-muted-foreground">
            Reusable (Fixed) items lent to this wake will appear here.
          </p>
        </div>
      ) : (
        <ul className="divide-y rounded-lg border">
          {dispatches.map((dispatch) => {
            return (
              <li key={dispatch.id} className="space-y-2 p-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="truncate text-sm font-medium">
                        {dispatch.item_name ?? "Item"}
                      </p>
                      {dispatch.has_damage_or_loss && (
                        <Badge
                          variant="outline"
                          className="border-transparent bg-destructive/10 text-[10px] text-destructive"
                        >
                          <AlertTriangle className="h-3 w-3" />
                          Damage / loss
                        </Badge>
                      )}
                    </div>
                    {(dispatch.description || dispatch.item_number) && (
                      <p className="truncate text-xs text-muted-foreground">
                        {dispatch.description}
                        {dispatch.description && dispatch.item_number && " · "}
                        {dispatch.item_number}
                      </p>
                    )}
                  </div>

                  <Badge
                    variant="outline"
                    className={cn(
                      "shrink-0 capitalize",
                      statusStyles[dispatch.status]
                    )}
                  >
                    {dispatch.status_label}
                  </Badge>
                </div>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                  <span>
                    Dispatched{" "}
                    <span className="font-medium text-foreground">
                      {dispatch.quantity}
                    </span>
                  </span>
                  <span>
                    Returned{" "}
                    <span className="font-medium text-foreground">
                      {dispatch.quantity_returned}
                    </span>
                  </span>
                  {dispatch.quantity_damaged > 0 && (
                    <span className="text-destructive">
                      Damaged{" "}
                      <span className="font-medium">
                        {dispatch.quantity_damaged}
                      </span>
                    </span>
                  )}
                  {dispatch.quantity_lost > 0 && (
                    <span className="text-destructive">
                      Lost{" "}
                      <span className="font-medium">
                        {dispatch.quantity_lost}
                      </span>
                    </span>
                  )}
                  <span>
                    Outstanding{" "}
                    <span className="font-medium text-foreground">
                      {dispatch.outstanding_quantity}
                    </span>
                  </span>
                </div>

                {conditionNote(dispatch) && (
                  <p className="rounded-md bg-destructive/5 px-2.5 py-1.5 text-xs text-destructive">
                    {conditionNote(dispatch)}
                  </p>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                  <span>
                    Dispatched {formatDateTime(dispatch.dispatched_at)}
                    {dispatch.returned_at &&
                      ` · Returned ${formatDateTime(dispatch.returned_at)}`}
                  </span>
                  {dispatch.dispatcher && (
                    <span>Delivered by {dispatch.dispatcher.name}</span>
                  )}

                  {canRecord && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={dispatch.outstanding_quantity <= 0}
                      onClick={() => setReturnTarget(dispatch)}
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      {dispatch.outstanding_quantity > 0
                        ? "Record Return"
                        : "Fully Returned"}
                    </Button>
                  )}
                </div>

                {(dispatch.dispatch_histories ?? []).length > 0 && (
                  <div className="mt-2 border-t border-muted/20 pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        setExpandedHistories((prev) => {
                          const next = new Set(prev)
                          if (next.has(dispatch.id)) {
                            next.delete(dispatch.id)
                          } else {
                            next.add(dispatch.id)
                          }
                          return next
                        })
                      }}
                      className="flex w-full items-center justify-between rounded px-0 py-1.5 text-left transition-colors hover:bg-muted/50"
                    >
                      <p className="mb-0 flex items-center gap-1 text-[10px] font-medium tracking-wide text-muted-foreground uppercase">
                        <ChevronDown
                          className={cn(
                            "h-3 w-3 shrink-0",
                            expandedHistories.has(dispatch.id)
                              ? "rotate-180"
                              : ""
                          )}
                        />
                        Dispatch history
                        <span className="ml-auto text-[10px] font-normal opacity-70">
                          {(dispatch.dispatch_histories ?? []).length} event
                          {(dispatch.dispatch_histories ?? []).length === 1
                            ? ""
                            : "s"}
                        </span>
                      </p>
                    </button>

                    {expandedHistories.has(dispatch.id) && (
                      <ul className="mt-1 space-y-1 text-xs">
                        {(dispatch.dispatch_histories ?? []).map((h) => (
                          <li key={h.id} className="flex items-center gap-2">
                            <span className="text-muted-foreground">
                              {formatDateTime(h.dispatched_at)}
                            </span>
                            <span className="font-medium text-foreground">
                              {h.quantity}
                            </span>{" "}
                            <span className="text-muted-foreground">
                              unit(s)
                            </span>
                            {h.dispatched_by && (
                              <>
                                {" · "}
                                <span className="text-foreground">
                                  Delivered by {h.dispatched_by.name}
                                </span>
                              </>
                            )}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}

                {(dispatch.returns ?? []).length > 0 && (
                  <div className="mt-2 pt-2 border-t border-muted/20">
                    <button
                      type="button"
                      onClick={() => {
                        setExpandedReturns((prev) => {
                          const next = new Set(prev)
                          if (next.has(dispatch.id)) {
                            next.delete(dispatch.id)
                          } else {
                            next.add(dispatch.id)
                          }
                          return next
                        })
                      }}
                      className="flex items-center justify-between w-full text-left px-0 py-1.5 hover:bg-muted/50 rounded transition-colors"
                    >
                      <p className="text-[10px] font-medium tracking-wide text-muted-foreground uppercase mb-0 flex items-center gap-1">
                        <ChevronDown
                          className={cn(
                            "h-3 w-3 shrink-0",
                            expandedReturns.has(dispatch.id)
                              ? "rotate-180"
                              : "",
                          )}
                        />
                        Return history
                        <span className="ml-auto text-[10px] font-normal opacity-70">
                          {(dispatch.returns ?? []).length} event
                          {(dispatch.returns ?? []).length === 1 ? "" : "s"}
                        </span>
                      </p>
                    </button>

                    {expandedReturns.has(dispatch.id) && (
                      <ul className="mt-1 space-y-1 text-xs">
                        {(dispatch.returns ?? []).map((r) => (
                          <li key={r.id} className="flex items-center gap-2">
                            <span className="text-muted-foreground">
                              {formatDateTime(r.returned_at)}
                            </span>
                            <span className="font-medium text-foreground">
                              {r.quantity}
                            </span>{" "}
                            <span className="text-muted-foreground">
                              unit(s)
                            </span>
                            {r.quantity_damaged > 0 && (
                              <>
                                {" · "}
                                <span className="text-destructive">
                                  Damaged {r.quantity_damaged}
                                </span>
                              </>
                            )}
                            {r.quantity_lost > 0 && (
                              <>
                                {" · "}
                                <span className="text-destructive">
                                  Lost {r.quantity_lost}
                                </span>
                              </>
                            )}
                            {r.returned_by && (
                              <>
                                {" · "}
                                <span className="text-foreground">
                                  Returned by {r.returned_by.name}
                                </span>
                              </>
                            )}
                          </li>
                        ))}
                        {dispatch.returns?.some(
                          (r) => r.return_histories?.length ?? false,
                        ) && (
                          <li className="flex items-center gap-2">
                            <span className="text-muted-foreground text-[10px]">
                              View history per return below
                            </span>
                          </li>
                        )}
                      </ul>
                    )}
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      )}

      {canRecord && (
        <>
          <DispatchEquipmentDialog
            open={dispatchOpen}
            onOpenChange={setDispatchOpen}
            funeralCaseId={funeralCaseId}
            caseNumber={caseNumber}
            existingDispatches={dispatches}
            onDispatched={(next) => setDispatches(next)}
          />

          <ReturnEquipmentDialog
            open={returnTarget !== null}
            onOpenChange={(next) => {
              if (!next) setReturnTarget(null)
            }}
            funeralCaseId={funeralCaseId}
            dispatch={returnTarget}
            onReturned={(next) => setDispatches(next)}
          />
        </>
      )}
    </div>
  )
}

export default FuneralCaseEquipment
