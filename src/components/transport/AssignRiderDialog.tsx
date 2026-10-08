import { useEffect, useMemo, useState } from "react"
import { AlertCircle, Loader2, Minus, Plus, Truck } from "lucide-react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { dispatchRequest, fetchRiders } from "@/services/transport.service"
import type {
  DispatchableRequest,
  DispatchItemOverride,
  RiderOption,
  StockCheckLine,
} from "@/types/transport.type"

interface AssignRiderDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  request: DispatchableRequest | null
  onSuccess?: () => void
}

interface FormState {
  rider_id: string
  scheduled_at: string
  notes: string
}

const emptyForm: FormState = {
  rider_id: "",
  scheduled_at: "",
  notes: "",
}
function getDefaultScheduledAt(offsetMinutes = 5): string {
  const d = new Date()
  d.setMinutes(d.getMinutes() + offsetMinutes)

  const pad = (n: number) => String(n).padStart(2, "0")
  const yyyy = d.getFullYear()
  const mm = pad(d.getMonth() + 1)
  const dd = pad(d.getDate())
  const hh = pad(d.getHours())
  const min = pad(d.getMinutes())

  return `${yyyy}-${mm}-${dd}T${hh}:${min}`
}
export function AssignRiderDialog({
  open,
  onOpenChange,
  request,
  onSuccess,
}: AssignRiderDialogProps) {
  const [riders, setRiders] = useState<RiderOption[]>([])
  const [loadingRiders, setLoadingRiders] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [form, setForm] = useState<FormState>(emptyForm)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [submitError, setSubmitError] = useState<string | null>(null)

  //  Per-line dispatch quantity — keyed by request_item_id
  const [quantities, setQuantities] = useState<Record<number, number>>({})

  /* ─────────── Load riders ─────────── */
  useEffect(() => {
    if (!open) return

    let cancelled = false
    setLoadingRiders(true)

    fetchRiders()
      .then((res) => {
        if (cancelled) return
        setRiders(res?.data ?? [])
      })
      .catch(() => {
        if (cancelled) return
        setRiders([])
      })
      .finally(() => {
        if (!cancelled) setLoadingRiders(false)
      })

    return () => {
      cancelled = true
    }
  }, [open])

  /* ─────────── Seed quantities when request changes ─────────── */
  useEffect(() => {
    if (!open || !request) return

    const defaults: Record<number, number> = {}
    request.stock_check.forEach((line) => {
      if (line.is_completed) return
      // default to the max dispatchable
      defaults[line.request_item_id] = line.dispatchable_qty
    })
    setQuantities(defaults)
  }, [open, request])

  /* ─────────── Reset when closed ─────────── */
  useEffect(() => {
    if (open) {
      setForm((prev) => ({
        ...prev,
        scheduled_at: prev.scheduled_at || getDefaultScheduledAt(5),
      }))
    } else {
      setForm(emptyForm)
      setErrors({})
      setSubmitting(false)
      setSubmitError(null)
      setQuantities({})
    }
  }, [open])

  const update = <K extends keyof FormState>(field: K, value: FormState[K]) => {
    setForm((prev) => ({ ...prev, [field]: value }))
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: "" }))
    }
    if (submitError) setSubmitError(null)
  }

  /* ─────────── Quantity helpers ─────────── */
  const setQty = (line: StockCheckLine, value: number) => {
    const clamped = Math.max(0, Math.min(value, line.dispatchable_qty))
    setQuantities((prev) => ({ ...prev, [line.request_item_id]: clamped }))
    if (submitError) setSubmitError(null)
  }

  const bumpQty = (line: StockCheckLine, delta: number) => {
    const current = quantities[line.request_item_id] ?? 0
    setQty(line, current + delta)
  }

  /* ─────────── Derived totals ─────────── */
  const pendingLines = useMemo(
    () => request?.stock_check.filter((l) => !l.is_completed) ?? [],
    [request]
  )

  const totalDispatchQty = useMemo(
    () =>
      pendingLines.reduce(
        (sum, line) => sum + (quantities[line.request_item_id] ?? 0),
        0
      ),
    [pendingLines, quantities]
  )

  const totalAvailable = useMemo(
    () => pendingLines.reduce((sum, line) => sum + line.dispatchable_qty, 0),
    [pendingLines]
  )

  const anyQtySelected = totalDispatchQty > 0

  /* ─────────── Validation ─────────── */
  const validate = () => {
    const next: Record<string, string> = {}
    if (!form.rider_id) next.rider_id = "Please select a rider."
    if (!form.scheduled_at) next.scheduled_at = "Please pick a date and time."
    if (!anyQtySelected) {
      next.quantities = "Set at least one item quantity above zero."
    }
    setErrors(next)
    return Object.keys(next).length === 0
  }

  /* ─────────── Submit ─────────── */
  const handleSubmit = async () => {
    if (!request) return
    if (!validate()) return

    setSubmitting(true)
    setSubmitError(null)

    try {
      const scheduled_at = form.scheduled_at.replace("T", " ") + ":00"

      // Only send lines the PC actually wants to dispatch
      const items: DispatchItemOverride[] = pendingLines
        .filter((line) => (quantities[line.request_item_id] ?? 0) > 0)
        .map((line) => ({
          request_item_id: line.request_item_id,
          quantity: quantities[line.request_item_id] ?? 0,
        }))

      await dispatchRequest(request.id, {
        rider_id: form.rider_id,
        scheduled_at,
        notes: form.notes.trim() || null,
        items,
      })

      onSuccess?.()
    } catch (err: any) {
      setSubmitError(
        err?.response?.data?.message ??
          err?.message ??
          "Failed to dispatch. Please try again."
      )
    } finally {
      setSubmitting(false)
    }
  }

  if (!request) return null

  const hasPartial = pendingLines.some(
    (l) => !l.fully_covered && l.can_dispatch
  )

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Truck className="h-5 w-5 text-primary" />
            Assign Rider
          </DialogTitle>
          <DialogDescription>
            Assign a rider to deliver {request.request_number}.
          </DialogDescription>
        </DialogHeader>

        <div className="max-h-[65vh] space-y-5 overflow-y-auto py-2 pr-1">
          {/* Request summary */}
          <div className="rounded-lg border bg-muted/30 p-4">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold">
                {request.request_number}
              </span>
              <div className="flex items-center gap-1.5">
                {hasPartial && (
                  <Badge
                    variant="outline"
                    className="border-amber-500/30 bg-amber-500/10 text-[10px] text-amber-700 dark:text-amber-300"
                  >
                    Partial
                  </Badge>
                )}
                <Badge variant="outline" className="text-[10px]">
                  {request.total_request_items ?? 0} item
                  {(request.total_request_items ?? 0) !== 1 ? "s" : ""}
                </Badge>
              </div>
            </div>

            {request.employee && (
              <p className="mt-1 text-xs text-muted-foreground">
                Requested by {request.employee.f_name} {request.employee.l_name}
              </p>
            )}

            {/* Items — with editable quantities */}
            {request.stock_check.length > 0 && (
              <>
                <Separator className="my-3" />
                <ul className="space-y-3 text-xs">
                  {request.stock_check.map((line) => {
                    const isCompleted = line.is_completed
                    const nothingInStock =
                      !isCompleted && line.dispatchable_qty <= 0
                    const isLinePartial =
                      !isCompleted && !line.fully_covered && line.can_dispatch

                    // ── Completed line — read-only ──
                    if (isCompleted) {
                      return (
                        <li
                          key={line.request_item_id}
                          className="flex items-center justify-between gap-2 rounded-md bg-emerald-500/5 px-2 py-1.5"
                        >
                          <div className="flex items-center gap-2">
                            <span className="text-emerald-600 dark:text-emerald-400">
                              ✓
                            </span>
                            <span className="text-muted-foreground line-through">
                              {line.item_name}
                            </span>
                          </div>
                          <span className="text-[10px] font-medium text-emerald-600 dark:text-emerald-400">
                            Already delivered
                          </span>
                        </li>
                      )
                    }

                    // ── Out of stock — read-only ──
                    if (nothingInStock) {
                      return (
                        <li
                          key={line.request_item_id}
                          className="flex items-center justify-between gap-2 rounded-md bg-muted/40 px-2 py-1.5"
                        >
                          <div className="flex items-center gap-2">
                            <span className="text-muted-foreground">
                              {line.item_name}
                            </span>
                          </div>
                          <span className="text-[10px] text-muted-foreground">
                            Out of stock — skipped
                          </span>
                        </li>
                      )
                    }

                    // ── Pending line — editable ──
                    const qty = quantities[line.request_item_id] ?? 0
                    const unit = line.item_unit ?? ""
                    const hasPartialHistory = line.quantity_received > 0
                    const isPartialStock =
                      line.dispatchable_qty < line.requested

                    return (
                      <li
                        key={line.request_item_id}
                        className="space-y-2 rounded-md border bg-card p-2.5"
                      >
                        {/* Header row: name + requested context */}
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="truncate text-xs font-medium text-foreground">
                            {line.item_name}
                          </span>
                          <span className="shrink-0 text-[10px] text-muted-foreground tabular-nums">
                            {line.requested} {unit} requested
                            {hasPartialHistory && (
                              <span className="ml-1 text-muted-foreground/60">
                                ({line.quantity_received} already delivered)
                              </span>
                            )}
                          </span>
                        </div>

                        {/* Controls row */}
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5">
                            {/* Decrement */}
                            <Button
                              type="button"
                              variant="outline"
                              size="icon"
                              className="h-7 w-7 shrink-0"
                              disabled={qty <= 0}
                              onClick={() => bumpQty(line, -Math.min(1, qty))}
                            >
                              <Minus className="h-3 w-3" />
                            </Button>

                            {/* Number input */}
                            <Input
                              type="number"
                              min={0}
                              max={line.dispatchable_qty}
                              step="0.01"
                              value={qty}
                              onChange={(e) =>
                                setQty(line, Number(e.target.value))
                              }
                              className="h-7 w-20 text-center text-xs tabular-nums"
                            />

                            {/* Increment */}
                            <Button
                              type="button"
                              variant="outline"
                              size="icon"
                              className="h-7 w-7 shrink-0"
                              disabled={qty >= line.dispatchable_qty}
                              onClick={() =>
                                bumpQty(
                                  line,
                                  Math.min(1, line.dispatchable_qty - qty)
                                )
                              }
                            >
                              <Plus className="h-3 w-3" />
                            </Button>

                            {/* Max button */}
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              className="h-7 px-2 text-[10px]"
                              onClick={() =>
                                setQty(line, line.dispatchable_qty)
                              }
                            >
                              Max ({line.dispatchable_qty})
                            </Button>
                          </div>
                        </div>

                        {/* Context notes */}
                        {isPartialStock && (
                          <p className="text-[10px] text-amber-600 dark:text-amber-400">
                            Only {line.dispatchable_qty} of {line.requested}{" "}
                            {unit} in stock — the rest will stay pending.
                          </p>
                        )}

                        {hasPartialHistory && !isPartialStock && (
                          <p className="text-[10px] text-muted-foreground">
                            {line.quantity_received} {unit} already delivered;{" "}
                            {line.requested} {unit} still needed.
                          </p>
                        )}
                      </li>
                    )
                  })}
                </ul>

                {/* Totals */}
                <div className="mt-4 flex items-center justify-between border-t pt-3 text-xs">
                  <span className="text-muted-foreground">
                    Total to dispatch
                  </span>
                  <span className="font-medium tabular-nums">
                    {totalDispatchQty} / {totalAvailable}
                  </span>
                </div>
              </>
            )}
          </div>

          {errors.quantities && (
            <div className="flex items-start gap-2 rounded-md border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive">
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>{errors.quantities}</span>
            </div>
          )}

          {submitError && (
            <div className="flex items-start gap-2 rounded-md border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive">
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>{submitError}</span>
            </div>
          )}

          {/* Rider */}
          <div className="space-y-2">
            <Label htmlFor="rider_id">
              Rider <span className="text-destructive">*</span>
            </Label>

            {loadingRiders ? (
              <div className="flex h-9 items-center gap-2 rounded-md border px-3 text-sm text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" />
                Loading riders…
              </div>
            ) : riders.length === 0 ? (
              <div className="rounded-md border border-dashed p-3 text-xs text-muted-foreground">
                No riders available.
              </div>
            ) : (
              <select
                id="rider_id"
                value={form.rider_id}
                onChange={(e) => update("rider_id", e.target.value)}
                className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm focus:ring-1 focus:ring-ring focus:outline-none"
              >
                <option value="">Select a rider…</option>
                {riders.map((rider) => (
                  <option key={rider.id} value={rider.id}>
                    {rider.name}
                    {rider.active_trips_count > 0
                      ? ` (${rider.active_trips_count} active)`
                      : ""}
                  </option>
                ))}
              </select>
            )}

            {errors.rider_id && (
              <p className="text-xs text-destructive">{errors.rider_id}</p>
            )}
          </div>

          {/* Scheduled */}
          <div className="space-y-2">
            <Label htmlFor="scheduled_at">
              Scheduled date & time <span className="text-destructive">*</span>
            </Label>
            <Input
              id="scheduled_at"
              type="datetime-local"
              value={form.scheduled_at}
              onChange={(e) => update("scheduled_at", e.target.value)}
            />
            {errors.scheduled_at && (
              <p className="text-xs text-destructive">{errors.scheduled_at}</p>
            )}
          </div>

          {/* Notes */}
          <div className="space-y-2">
            <Label htmlFor="notes">Notes (optional)</Label>
            <Textarea
              id="notes"
              value={form.notes}
              onChange={(e) => update("notes", e.target.value)}
              placeholder="Any instructions for the rider…"
              rows={3}
              className="resize-none"
            />
          </div>
        </div>

        <DialogFooter>
          <Button
            variant="ghost"
            onClick={() => onOpenChange(false)}
            disabled={submitting}
          >
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={submitting}>
            {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {submitting ? "Dispatching…" : "Confirm Dispatch"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
