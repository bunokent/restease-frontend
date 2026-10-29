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
import { Camera, Clock } from "lucide-react"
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

  const handlePhotoChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null
    setPhoto(file)
    if (file) {
      setPreview(URL.createObjectURL(file))
    } else {
      setPreview(null)
    }
  }

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    setSubmitting(true)
    try {
      await completeInterment(assignment!.id, {
        completion_notes: notes || null,
        completion_photo: photo ?? null,
      })
      await onSuccess()
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[420px]">
        <DialogHeader>
          <DialogTitle>Complete Interment</DialogTitle>
          <DialogDescription>
            Confirm that the interment for case{" "}
            <span className="font-mono">{assignment?.case_number}</span> is done.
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
            <Label htmlFor="completion-photo">Completion photo (optional)</Label>
            <Input
              id="completion-photo"
              type="file"
              accept="image/*"
              onChange={handlePhotoChange}
              className="block w-full text-sm text-muted-foreground file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-primary file:text-white hover:file:bg-primary/90"
            />
            {preview && (
              <div className="flex items-center gap-3 mt-2">
                <img
                  src={preview}
                  alt="Preview"
                  className="h-16 w-16 rounded-md object-cover border border-muted"
                />
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setPhoto(null)
                    setPreview(null)
                  }}
                >
                  <Camera className="h-4 w-4" /> Remove
                </Button>
              </div>
            )}
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={submitting}
              className="w-full"
            >
              {submitting ? "Completing…" : "Complete Interment"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
