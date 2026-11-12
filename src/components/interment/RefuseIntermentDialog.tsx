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
import { refuseInterment } from "@/services/case.service"
import type { IntermentAssignment } from "@/types/case.type"
import { toast } from "sonner"

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  assignment: IntermentAssignment | null
  onSuccess?: () => void
}

const QUICK_REASONS = [
  "Not available on the scheduled date",
  "Vehicle not suitable",
  "Personal emergency",
  "Location too far",
  "Other",
]

export function RefuseIntermentDialog({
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
    if (!reason.trim()) {
      setError("Please provide a reason.")
      return
    }

    setSubmitting(true)
    setError(null)

    try {
      await refuseInterment(assignment.id, { refusal_reason: reason.trim() })
      toast.success("Assignment refused.")
      onSuccess?.()
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { message?: string } } }
      setError(axiosErr.response?.data?.message ?? "Failed to refuse assignment.")
    } finally {
      setSubmitting(false)
    }
  }

  if (!assignment) return null

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Refuse Interment Assignment</DialogTitle>
          <DialogDescription>
            You are about to refuse assignment for case{" "}
            <span className="font-mono">{assignment.case_number}</span>.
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
            <Label htmlFor="refusal_reason">
              Reason <span className="text-destructive">*</span>
            </Label>
            <Textarea
              id="refusal_reason"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Why are you refusing this assignment…"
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
            variant="destructive"
            onClick={submit}
            disabled={submitting}
          >
            {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {submitting ? "Refusing…" : "Refuse Assignment"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
