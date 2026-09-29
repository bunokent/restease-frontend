import { useEffect, useState } from "react"
import { AlertCircle, Loader2, Truck } from "lucide-react"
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
import type { DispatchableRequest, RiderOption } from "@/types/transport.type"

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

  useEffect(() => {
    if (!open) {
      setForm(emptyForm)
      setErrors({})
      setSubmitting(false)
      setSubmitError(null)
    }
  }, [open])

  const update = <K extends keyof FormState>(field: K, value: FormState[K]) => {
    setForm((prev) => ({ ...prev, [field]: value }))
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: "" }))
    }
    if (submitError) setSubmitError(null)
  }

  const validate = () => {
    const next: Record<string, string> = {}
    if (!form.rider_id) next.rider_id = "Please select a rider."
    if (!form.scheduled_at) next.scheduled_at = "Please pick a date and time."
    setErrors(next)
    return Object.keys(next).length === 0
  }

  const handleSubmit = async () => {
    if (!request) return
    if (!validate()) return

    setSubmitting(true)
    setSubmitError(null)

    try {
      const scheduled_at = form.scheduled_at.replace("T", " ") + ":00"

      await dispatchRequest(request.id, {
        rider_id: form.rider_id,
        scheduled_at,
        notes: form.notes.trim() || null,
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

  // ✅ Partial detection for the header
  const hasPartial = request.stock_check?.some(
    (line) => !line.fully_covered && line.can_dispatch
  )

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Truck className="h-5 w-5 text-primary" />
            Assign Rider
          </DialogTitle>
          <DialogDescription>
            Assign a rider to deliver {request.request_number}.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-5 py-2">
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

            {/* Stock check with dispatchable quantities */}
            {request.stock_check.length > 0 && (
              <>
                <Separator className="my-3" />
                <ul className="space-y-2 text-xs">
                  {request.stock_check.map((line) => {
                    const isLinePartial =
                      !line.fully_covered && line.can_dispatch
                    const nothingInStock = line.dispatchable_qty <= 0

                    return (
                      <li key={line.request_item_id} className="space-y-0.5">
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={
                              nothingInStock
                                ? "text-muted-foreground/60 line-through"
                                : "text-muted-foreground"
                            }
                          >
                            {line.item_name}
                          </span>
                          <span
                            className={
                              "tabular-nums " +
                              (isLinePartial
                                ? "font-semibold text-amber-700 dark:text-amber-400"
                                : nothingInStock
                                  ? "text-muted-foreground/60"
                                  : "")
                            }
                          >
                            {line.dispatchable_qty} / {line.requested}
                          </span>
                        </div>

                        {isLinePartial && (
                          <p className="text-[10px] text-amber-600 dark:text-amber-400">
                            Only {line.dispatchable_qty} of {line.requested} in
                            stock — the rest will stay pending.
                          </p>
                        )}

                        {nothingInStock && (
                          <p className="text-[10px] text-muted-foreground/60">
                            Out of stock — will not be dispatched.
                          </p>
                        )}
                      </li>
                    )
                  })}
                </ul>
              </>
            )}
          </div>

          {submitError && (
            <div className="flex items-start gap-2 rounded-md border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive">
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>{submitError}</span>
            </div>
          )}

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
