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
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Separator } from "@/components/ui/separator"
import { handOverTransport } from "@/services/transport.service"
import type { Transport } from "@/types/transport.type"

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  trip: Transport | null
  onSuccess?: () => void
}

export function HandOverDialog({ open, onOpenChange, trip, onSuccess }: Props) {
  const [receivedBy, setReceivedBy] = useState("")
  const [notes, setNotes] = useState("")
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Reset when dialog opens/closes
  useEffect(() => {
    if (!open) {
      setReceivedBy("")
      setNotes("")
      setError(null)
      setSubmitting(false)
    }
  }, [open])

  const submit = async () => {
    if (!trip) return
    if (!receivedBy.trim()) {
      setError("Please enter the recipient's name.")
      return
    }

    setSubmitting(true)
    setError(null)

    try {
      await handOverTransport(trip.id, {
        received_by_name: receivedBy.trim(),
        rider_notes: notes.trim() || null,
      })

      onSuccess?.()
    } catch (err: any) {
      setError(err?.response?.data?.message ?? "Failed to complete delivery.")
    } finally {
      setSubmitting(false)
    }
  }

  if (!trip) return null

  const itemsCount = trip.items?.length ?? 0

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Mark as Delivered</DialogTitle>
          <DialogDescription>
            Confirm delivery of {trip.transport_number} to {trip.recipient_name}
            .
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2">
          {error && (
            <div className="flex items-start gap-2 rounded-md border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive">
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Items summary — read-only */}
          {itemsCount > 0 && (
            <div className="rounded-lg border bg-muted/30 p-3">
              <p className="mb-2 text-xs font-medium text-muted-foreground">
                Delivering {itemsCount} item{itemsCount !== 1 ? "s" : ""}
              </p>
              <ul className="space-y-1 text-xs">
                {trip.items!.map((line) => (
                  <li
                    key={line.id}
                    className="flex items-center justify-between"
                  >
                    <span className="truncate text-muted-foreground">
                      {line.item_name}
                    </span>
                    <span className="font-medium tabular-nums">
                      × {line.quantity}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <Separator />

          <div className="space-y-2">
            <Label htmlFor="received_by">
              Received by <span className="text-destructive">*</span>
            </Label>
            <Input
              id="received_by"
              value={receivedBy}
              onChange={(e) => {
                setReceivedBy(e.target.value)
                if (error) setError(null)
              }}
              placeholder="Full name of who received it"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="rider_notes">Notes (optional)</Label>
            <Textarea
              id="rider_notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Any additional remarks…"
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
          <Button onClick={submit} disabled={submitting}>
            {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {submitting ? "Saving…" : "Confirm Delivery"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
