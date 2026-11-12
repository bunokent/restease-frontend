import { useState } from "react"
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
import { reassignInterment } from "@/services/case.service"
import type { IntermentAssignment } from "@/types/case.type"
import { toast } from "sonner"

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  assignment: IntermentAssignment | null
  onSuccess?: () => void
}

const QUICK_REASONS = [
  "Vehicle not available",
  "Scheduling conflict",
  "Personal emergency",
  "Health reasons",
  "Other",
]

export function ReassignIntermentDialog({
  open,
  onOpenChange,
  assignment,
  onSuccess,
}: Props) {
  const [reason, setReason] = useState("")
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const submit = async () => {
    if (!assignment) return

    setSubmitting(true)
    setError(null)

    try {
      await reassignInterment(assignment.id, {
        reassign_reason: reason.trim() || null,
      })
      toast.success("Re-assignment requested.")
      onSuccess?.()
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { message?: string } } }
      setError(axiosErr.response?.data?.message ?? "Failed to request re-assignment.")
    } finally {
      setSubmitting(false)
    }
  }

  if (!assignment) return null

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Request Re-assignment</DialogTitle>
          <DialogDescription>
            Request to re-assign interment for case{" "}
            <span className="font-mono">{assignment.case_number}</span>
            to another driver.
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
            <Label htmlFor="reassign_reason">Reason (optional)</Label>
            <Textarea
              id="reassign_reason"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Why do you need to be re-assigned…"
              rows={3}
              className="resize-none"
            />
          </div>
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={submitting}
          >
            Cancel
          </Button>
          <Button
            variant="default"
            onClick={submit}
            disabled={submitting}
          >
            {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {submitting ? "Requesting…" : "Request Re-assignment"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
