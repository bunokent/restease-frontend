import * as React from "react"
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
import { Camera, Image } from "lucide-react"
import type { IntermentAssignment } from "@/types/case.type"
import { completeInterment } from "@/services/case.service"

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  assignment?: IntermentAssignment
  onSuccess: () => void | Promise<void>
}

export function CompleteIntermentDialog({
  open,
  onOpenChange,
  assignment,
  onSuccess,
}: Props) {
  const [notes, setNotes] = React.useState("")
  const [photo, setPhoto] = React.useState<File | null>(null)
  const [submitting, setSubmitting] = React.useState(false)
  const [preview, setPreview] = React.useState<string | null>(null)
  const [error, setError] = React.useState<string | null>(null)
  const fileInputRef = React.useRef<HTMLInputElement>(null)

  React.useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview)
    }
  }, [preview])

  const resetForm = React.useCallback(() => {
    setNotes("")
    setPhoto(null)
    setPreview(null)
    setError(null)
    if (fileInputRef.current) {
      fileInputRef.current.value = ""
    }
  }, [])

  const handleOpenChange = React.useCallback(
    (nextOpen: boolean) => {
      if (!nextOpen) {
        resetForm()
      }
      onOpenChange(nextOpen)
    },
    [onOpenChange, resetForm]
  )

  const handlePhotoChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null
    setPhoto(file)
    if (file) {
      setPreview(URL.createObjectURL(file))
    } else {
      setPreview(null)
    }
  }

  const handleRemovePhoto = () => {
    setPhoto(null)
    setPreview(null)
    if (fileInputRef.current) {
      fileInputRef.current.value = ""
    }
  }

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()

    if (!assignment) {
      setError("No interment assignment selected.")
      return
    }

    setError(null)
    setSubmitting(true)
    try {
      await completeInterment(assignment.id, {
        completion_notes: notes || null,
        completion_photo: photo ?? null,
      })
      await onSuccess()
      handleOpenChange(false)
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to complete the interment. Please try again."
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-[420px]">
        <DialogHeader>
          <DialogTitle>Complete Interment</DialogTitle>
          <DialogDescription>
            Confirm that the interment for case{" "}
            <span className="font-mono">{assignment?.case_number}</span> is
            done.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="completion-notes">Notes (optional)</Label>
            <Textarea
              id="completion-notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Any notes about the interment..."
              className="h-32"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="completion-photo">
              Completion photo (optional)
            </Label>

            {/* Camera capture */}
            <input
              ref={fileInputRef}
              id="completion-photo-camera"
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handlePhotoChange}
              className="sr-only"
            />

            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => fileInputRef.current?.click()}
              >
                <Camera className="h-3.5 w-3.5" /> Take Photo
              </Button>

              {/* File picker */}
              <input
                id="completion-photo-file"
                type="file"
                accept="image/*"
                onChange={handlePhotoChange}
                className="sr-only"
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  const fileInput = document.getElementById(
                    "completion-photo-file"
                  ) as HTMLInputElement | null
                  fileInput?.click()
                }}
              >
                <Image className="h-3.5 w-3.5" /> Choose from Device
              </Button>
            </div>

            {preview && (
              <div className="mt-2 flex items-center gap-3">
                <img
                  src={preview}
                  alt="Preview"
                  className="h-16 w-16 rounded-md border border-muted object-cover"
                />
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={handleRemovePhoto}
                >
                  <Camera className="h-4 w-4" /> Remove
                </Button>
              </div>
            )}
          </div>

          {error && (
            <p
              role="alert"
              className="rounded-md border border-destructive/50 bg-destructive/10 px-3 py-2 text-sm text-destructive"
            >
              {error}
            </p>
          )}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => handleOpenChange(false)}
              disabled={submitting}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={submitting || !assignment}
              aria-busy={submitting}
            >
              {submitting ? "Completing…" : "Complete Interment"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
