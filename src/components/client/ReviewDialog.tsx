import { useEffect, useState } from "react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Loader2, Star } from "lucide-react"
import {
  clientService,
  type Review,
  type ReviewPayload,
} from "@/services/client.service"
import { cn } from "@/lib/utils"
import { toast } from "sonner"

const STARS = [1, 2, 3, 4, 5] as const
const MAX_COMMENT_LENGTH = 1000

interface ReviewDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

/**
 * Rate-our-service dialog: loads the client's existing review (if any) and
 * creates or updates it. Mirrors the mobile review screen.
 */
export function ReviewDialog({ open, onOpenChange }: ReviewDialogProps) {
  const [loading, setLoading] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [loadFailed, setLoadFailed] = useState(false)
  const [review, setReview] = useState<Review | null>(null)
  const [rating, setRating] = useState(0)
  const [comment, setComment] = useState("")

  const loadReview = async () => {
    try {
      setLoading(true)
      setLoadFailed(false)
      const existing = await clientService.getMyReview()
      setReview(existing)
      setRating(existing?.rating ?? 0)
      setComment(existing?.comment ?? "")
    } catch {
      setLoadFailed(true)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (open) loadReview()
  }, [open])

  const handleSubmit = async () => {
    if (rating < 1) {
      toast.error("Please tap a star to rate our service first.")
      return
    }

    setSubmitting(true)
    try {
      const payload: ReviewPayload = {
        rating,
        comment: comment.trim() ? comment.trim() : null,
      }
      const saved = review
        ? await clientService.updateReview(review.id, payload)
        : await clientService.createReview(payload)

      setReview(saved)
      setRating(saved.rating)
      setComment(saved.comment ?? "")
      toast.success("Thank you!", {
        description: "Your review has been saved. You can update it anytime.",
      })
      onOpenChange(false)
    } catch (error: unknown) {
      const message = (error as { message?: string })?.message
      toast.error(message || "Failed to submit your review. Please try again.")
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] w-[calc(100%-1.5rem)] max-w-md overflow-y-auto p-0 sm:max-w-md">
        <DialogHeader className="border-b border-border/60 p-5 pr-12 text-left">
          <DialogTitle className="text-lg font-bold tracking-tight">
            Rate our service
          </DialogTitle>
          <DialogDescription className="text-sm text-muted-foreground">
            Your feedback helps us improve
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-5 p-5">
          {loading ? (
            <div className="flex flex-col items-center gap-2 py-8">
              <Loader2 className="h-6 w-6 animate-spin text-primary" />
              <p className="text-sm text-muted-foreground">
                Loading your review…
              </p>
            </div>
          ) : loadFailed ? (
            <div className="rounded-xl border border-dashed border-border bg-muted/40 p-4 text-center">
              <p className="text-sm text-muted-foreground">
                We couldn't load your review.
              </p>
              <Button
                variant="outline"
                size="sm"
                onClick={loadReview}
                className="mt-3"
              >
                Try again
              </Button>
            </div>
          ) : (
            <>
              <div>
                <p className="mb-3 text-sm font-medium text-foreground">
                  How would you rate our service?
                </p>
                <div className="flex justify-center gap-2">
                  {STARS.map((star) => {
                    const active = star <= rating
                    return (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setRating(star)}
                        aria-label={`${star} star${star > 1 ? "s" : ""}`}
                        aria-pressed={active}
                        className="rounded-lg p-1 transition-transform hover:scale-105 focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none"
                      >
                        <Star
                          className={cn(
                            "h-8 w-8 transition-colors",
                            active
                              ? "fill-amber-400 text-amber-400"
                              : "text-muted-foreground/40"
                          )}
                        />
                      </button>
                    )
                  })}
                </div>
                <p className="mt-2 text-center text-xs text-muted-foreground">
                  {rating > 0
                    ? `${rating} of 5 star${rating > 1 ? "s" : ""}`
                    : "Tap a star to rate"}
                </p>
              </div>

              <div>
                <label
                  htmlFor="client-review-comment"
                  className="mb-2 block text-sm font-medium text-foreground"
                >
                  Your review{" "}
                  <span className="font-normal text-muted-foreground">
                    (optional)
                  </span>
                </label>
                <Textarea
                  id="client-review-comment"
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  maxLength={MAX_COMMENT_LENGTH}
                  placeholder="Share your experience with our service…"
                  className="min-h-28 resize-none"
                />
                <p className="mt-1 text-right text-xs text-muted-foreground">
                  {comment.length}/{MAX_COMMENT_LENGTH}
                </p>
              </div>

              <p className="text-center text-xs text-muted-foreground">
                Reviews are optional — you can submit or update yours anytime.
              </p>
            </>
          )}
        </div>

        <div className="border-t border-border/60 p-4 sm:p-5">
          <Button
            onClick={handleSubmit}
            disabled={submitting || loading || loadFailed}
            className="h-11 w-full rounded-xl"
          >
            {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {review ? "Update review" : "Submit review"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
