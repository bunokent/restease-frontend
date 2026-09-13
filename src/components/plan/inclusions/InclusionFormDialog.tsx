import { useEffect, useState } from "react"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { toast } from "sonner"
import { createInclusion, updateInclusion } from "@/services/inclusion.service"
import type { Inclusion } from "@/types/inclusion.types"

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  inclusion?: Inclusion | null
  onSuccess: () => void
}

const emptyForm = {
  name: "",
  description: "",
}

export default function InclusionFormDialog({
  open,
  onOpenChange,
  inclusion = null,
  onSuccess,
}: Props) {
  const isEdit = Boolean(inclusion)
  const [form, setForm] = useState(emptyForm)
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
      setForm(emptyForm)
    }
    setErrors({})
  }, [open, inclusion])

  const update = (field: keyof typeof form, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }))
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: "" }))
  }

  const validate = () => {
    const next: Record<string, string> = {}
    if (!form.name.trim()) next.name = "Name is required"
    if (!form.description.trim()) next.description = "Description is required"
    setErrors(next)
    return Object.keys(next).length === 0
  }

  const handleSubmit = async () => {
    if (!validate()) return
    setSaving(true)

    try {
      if (inclusion) {
        await updateInclusion(inclusion.id, form)
        toast.success("Inclusion updated")
      } else {
        await createInclusion(form)
        toast.success("Inclusion created")
      }
      onSuccess()
    } catch (error: any) {
      toast.error(error?.response?.data?.message ?? "Failed to save inclusion")
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>
            {isEdit ? "Edit Inclusion" : "Create Inclusion"}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="space-y-1">
            <Label htmlFor="name">Name</Label>
            <Input
              id="name"
              value={form.name}
              onChange={(e) => update("name", e.target.value)}
              placeholder="e.g. Embalming"
            />
            {errors.name && (
              <p className="text-sm text-destructive">{errors.name}</p>
            )}
          </div>

          <div className="space-y-1">
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              rows={3}
              value={form.description}
              onChange={(e) => update("description", e.target.value)}
              placeholder="Describe what this inclusion covers..."
            />
            {errors.description && (
              <p className="text-sm text-destructive">{errors.description}</p>
            )}
          </div>
        </div>

        <DialogFooter>
          <Button
            variant="ghost"
            onClick={() => onOpenChange(false)}
            disabled={saving}
          >
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={saving}>
            {saving ? "Saving..." : isEdit ? "Save Changes" : "Create"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
