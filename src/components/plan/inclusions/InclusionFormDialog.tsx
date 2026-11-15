import { useEffect, useState } from "react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { toast } from "sonner"
import type { AxiosError } from "axios"
import { createInclusion, updateInclusion } from "@/services/inclusion.service"
import type { Inclusion } from "@/types/service-package.type"

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  inclusion?: Inclusion | null
  onSuccess: () => void
}

interface FormData {
  name: string
  description: string
}

const createEmptyForm = (): FormData => ({
  name: "",
  description: "",
})

export default function InclusionFormDialog({
  open,
  onOpenChange,
  inclusion = null,
  onSuccess,
}: Props) {
  const isEdit = Boolean(inclusion)
  const [form, setForm] = useState<FormData>(createEmptyForm)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!open) return
    if (inclusion) {
      setForm({
        name: inclusion.name ?? "",
        description: inclusion.description ?? "",
      })
    } else {
      setForm(createEmptyForm())
    }
    setErrors({})
  }, [open, inclusion])

  const update = (field: keyof FormData, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }))
    setErrors((prev) => {
      if (!prev[field]) return prev
      const next = { ...prev }
      delete next[field]
      return next
    })
  }

  const validate = () => {
    const next: Record<string, string> = {}
    if (!form.name.trim()) next.name = "Name is required"
    if (!form.description.trim()) next.description = "Description is required"
    setErrors(next)
    return Object.keys(next).length === 0
  }

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault()
    if (saving) return
    if (!validate()) return
    setSaving(true)

    try {
      const payload = {
        name: form.name.trim(),
        description: form.description.trim(),
      }
      if (inclusion) {
        await updateInclusion(inclusion.id, payload)
        toast.success("Inclusion updated")
      } else {
        await createInclusion(payload)
        toast.success("Inclusion created")
      }
      onOpenChange(false)
      onSuccess()
    } catch (error: any) {
      const axiosError = error as AxiosError<{
        message?: string
        errors?: Record<string, string[]>
      }>
      const backendErrors = axiosError.response?.data?.errors
      if (backendErrors) {
        const fieldErrors: Record<string, string> = {}
        for (const [key, msgs] of Object.entries(backendErrors)) {
          if (msgs?.[0]) fieldErrors[key] = msgs[0]
        }
        setErrors(fieldErrors)
        toast.error("Please fix the highlighted fields.")
      } else {
        toast.error(
          axiosError.response?.data?.message ?? "Failed to save inclusion"
        )
      }
    } finally {
      setSaving(false)
    }
  }

  const handleOpenChange = (next: boolean) => {
    if (saving) return
    onOpenChange(next)
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-md gap-0 overflow-hidden p-0">
        <form onSubmit={handleSubmit} className="flex min-w-0 flex-col">
          <DialogHeader className="border-b px-6 py-4 text-left">
            <DialogTitle>
              {isEdit ? "Edit Inclusion" : "Create Inclusion"}
            </DialogTitle>
            <DialogDescription className="text-sm text-muted-foreground">
              {isEdit
                ? "Update the details of this inclusion."
                : "Add a new inclusion that can be attached to service packages."}
            </DialogDescription>
          </DialogHeader>

          <div className="min-w-0 space-y-4 px-6 py-5">
            <div className="min-w-0 space-y-1.5">
              <Label htmlFor="inclusion-name">
                Name <span className="text-destructive">*</span>
              </Label>
              <Input
                id="inclusion-name"
                value={form.name}
                onChange={(e) => update("name", e.target.value)}
                placeholder="e.g. Embalming"
                disabled={saving}
                aria-invalid={Boolean(errors.name)}
                aria-describedby={
                  errors.name ? "inclusion-name-error" : undefined
                }
                autoFocus
                className="w-full min-w-0"
              />
              {errors.name && (
                <p
                  id="inclusion-name-error"
                  className="text-sm break-words text-destructive"
                >
                  {errors.name}
                </p>
              )}
            </div>

            <div className="min-w-0 space-y-1.5">
              <Label htmlFor="inclusion-description">
                Description <span className="text-destructive">*</span>
              </Label>
              <Textarea
                id="inclusion-description"
                rows={4}
                value={form.description}
                onChange={(e) => update("description", e.target.value)}
                placeholder="Describe what this inclusion covers..."
                disabled={saving}
                aria-invalid={Boolean(errors.description)}
                aria-describedby={
                  errors.description ? "inclusion-description-error" : undefined
                }
                className="w-full min-w-0 resize-none [overflow-wrap:anywhere] [word-break:break-word]"
              />
              {errors.description && (
                <p
                  id="inclusion-description-error"
                  className="text-sm break-words text-destructive"
                >
                  {errors.description}
                </p>
              )}
            </div>
          </div>

          <DialogFooter className="border-t bg-muted/30 px-6 py-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={saving}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving
                ? isEdit
                  ? "Saving..."
                  : "Creating..."
                : isEdit
                  ? "Save Changes"
                  : "Create"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
