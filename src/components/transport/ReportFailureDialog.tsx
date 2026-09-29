import { useEffect, useState } from "react"
import { AlertCircle, Loader2 } from "lucide-react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { failTransport } from "@/services/transport.service"
import type { Transport } from "@/types/transport.type"

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  trip: Transport | null
  onSuccess?: () => void
}

const QUICK_REASONS = [
  "Recipient not at the delivery address",
  "Wrong address",
  "Recipient refused to accept",
  "Item damaged in transit",
  "Other",
]

export function ReportFailureDialog({
  open,
  onOpenChange,
  trip,
  onSuccess,
}: Props) {
  const [reason, setReason] = useState("")
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!open) {
      setReason("")
      setError(null)
      setSubmitting(false)
    }
  }, [open])

  const submit = async () => {
    if (!trip) return
    if (!reason.trim()) {
      setError("Please provide a reason.")
      return
    }

    setSubmitting(true)
    setError(null)

    try {
      await failTransport(trip.id, { failure_reason: reason.trim() })
      onSuccess?.()
    } catch (err: any) {
      setError(err?.response?.data?.message ?? "Failed to report the issue.")
    } finally {
      setSubmitting(false)
    }
  }

  if (!trip) return null

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Report Delivery Issue</DialogTitle>
          <DialogDescription>
            Let the custodian know what happened with {trip.transport_number}.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2">
          {error && (
            <div className="flex items-start gap-2 rounded-md border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive">
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Quick picks */}
          <div className="space-y-2">
            <Label>Quick reasons</Label>
            <div className="flex flex-wrap gap-2">
              {QUICK_REASONS.map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setReason(r)}
                  className="rounded-full border bg-background px-3 py-1 text-xs transition-colors hover:bg-muted"
                >
                  {r}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="failure_reason">
              Reason <span className="text-destructive">*</span>
            </Label>
            <Textarea
              id="failure_reason"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Describe what happened…"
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
          <Button variant="destructive" onClick={submit} disabled={submitting}>
            {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {submitting ? "Reporting…" : "Report Issue"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
