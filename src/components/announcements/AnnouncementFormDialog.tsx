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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Checkbox } from "@/components/ui/checkbox"
import type {
  CreateAnnouncementRequest,
  UpdateAnnouncementRequest,
} from "@/types/announcement"
import type { Announcement } from "@/types/announcement"

const TYPE_OPTIONS: {
  value: CreateAnnouncementRequest["type"]
  label: string
}[] = [
  { value: "general", label: "General" },
  { value: "special_offer", label: "Special Offer" },
  { value: "update", label: "Update" },
  { value: "event", label: "Event" },
]

const STATUS_OPTIONS: {
  value: NonNullable<CreateAnnouncementRequest["status"]>
  label: string
}[] = [
  { value: "draft", label: "Draft" },
  { value: "active", label: "Active" },
  { value: "archived", label: "Archived" },
]

type FormState = {
  title: string
  content: string
  type: CreateAnnouncementRequest["type"]
  status: NonNullable<CreateAnnouncementRequest["status"]>
  publish_date: string
  expiry_date: string
  is_pinned: boolean
}

const emptyForm: FormState = {
  title: "",
  content: "",
  type: "general",
  status: "draft",
  publish_date: "",
  expiry_date: "",
  is_pinned: false,
}

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  announcement?: Announcement | null
  onSubmit: (
    data: CreateAnnouncementRequest | UpdateAnnouncementRequest
  ) => Promise<void> | void
  loading?: boolean
}

export default function AnnouncementFormDialog({
  open,
  onOpenChange,
  announcement = null,
  onSubmit,
  loading = false,
}: Props) {
  const isEdit = Boolean(announcement)
  const [form, setForm] = useState<FormState>(emptyForm)
  const [errors, setErrors] = useState<Record<string, string>>({})

  useEffect(() => {
    if (!open) return
    if (announcement) {
      setForm({
        title: announcement.title ?? "",
        content: announcement.content ?? "",
        type: announcement.type ?? "general",
        status: announcement.status ?? "draft",
        publish_date: announcement.publish_date ?? "publish_date",
        expiry_date: announcement.expiry_date ?? "expiry_date",
        is_pinned: announcement.is_pinned ?? false,
      })
    } else {
      setForm(emptyForm)
    }
    setErrors({})
  }, [open, announcement])

  const update = <K extends keyof FormState>(field: K, value: FormState[K]) => {
    setForm((prev) => ({ ...prev, [field]: value }))
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: "" }))
  }

  const validate = () => {
    const next: Record<string, string> = {}
    if (!form.title.trim()) next.title = "Title is required"
    if (!form.content.trim()) next.content = "Content is required"
    if (!form.publish_date) next.publish_date = "Publish date is required"
    setErrors(next)
    return Object.keys(next).length === 0
  }

  const handleSubmit = async () => {
    if (!validate()) return

    // Convert "YYYY-MM-DD" to "YYYY-MM-DD HH:mm:ss"
    const toBackendDate = (value: string) => {
      if (!value) return undefined
      const d = new Date(value)
      const pad = (n: number) => String(n).padStart(2, "0")
      return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(
        d.getHours()
      )}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`
    }

    const payload = {
      ...form,
      publish_date: toBackendDate(form.publish_date)!,
      expiry_date: toBackendDate(form.expiry_date),
    }

    await onSubmit(payload)
  }

  //helper
  const toInputDate = (value?: string | null) => {
    if (!value) return ""
    return value.slice(0, 10)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {isEdit ? "Edit Announcement" : "Create Announcement"}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="space-y-1">
            <Label htmlFor="title">Title</Label>
            <Input
              id="title"
              value={form.title}
              onChange={(e) => update("title", e.target.value)}
              placeholder="Enter title"
            />
            {errors.title && (
              <p className="text-sm text-destructive">{errors.title}</p>
            )}
          </div>

          <div className="space-y-1">
            <Label htmlFor="content">Content</Label>
            <Textarea
              id="content"
              value={form.content}
              onChange={(e) => update("content", e.target.value)}
              placeholder="Write your announcement..."
              rows={4}
            />
            {errors.content && (
              <p className="text-sm text-destructive">{errors.content}</p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <Label>Type</Label>
              <Select
                value={form.type}
                onValueChange={(v) => update("type", v as FormState["type"])}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {TYPE_OPTIONS.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1">
              <Label>Status</Label>
              <Select
                value={form.status}
                onValueChange={(v) =>
                  update("status", v as FormState["status"])
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {STATUS_OPTIONS.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <Label htmlFor="publish_date">Publish Date</Label>
              <Input
                id="publish_date"
                type="date"
                value={toInputDate(form.publish_date)}
                onChange={(e) => update("publish_date", e.target.value)}
              />
              {errors.publish_date && (
                <p className="text-sm text-destructive">
                  {errors.publish_date}
                </p>
              )}
            </div>

            <div className="space-y-1">
              <Label htmlFor="expiry_date">Expiry Date</Label>
              <Input
                id="expiry_date"
                type="date"
                value={toInputDate(form.expiry_date)}
                onChange={(e) => update("expiry_date", e.target.value)}
              />
            </div>
          </div>

          <div className="flex items-center space-x-2">
            <Checkbox
              id="is_pinned"
              checked={form.is_pinned}
              onCheckedChange={(v) => update("is_pinned", Boolean(v))}
            />
            <Label htmlFor="is_pinned" className="cursor-pointer">
              Pin this announcement
            </Label>
          </div>
        </div>

        <DialogFooter>
          <Button
            variant="ghost"
            onClick={() => onOpenChange(false)}
            disabled={loading}
          >
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={loading}>
            {loading ? "Saving..." : isEdit ? "Save Changes" : "Create"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
