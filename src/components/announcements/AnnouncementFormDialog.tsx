// components/announcements/AnnouncementFormDialog.tsx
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

import { api } from "@/lib/axios"
import type {
  CreateAnnouncementRequest,
  UpdateAnnouncementRequest,
  Announcement,
  AnnouncementRole,
} from "@/types/announcement"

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
  is_global: boolean
  is_pinned: boolean
  role_ids: (string | number)[]
}

const emptyForm: FormState = {
  title: "",
  content: "",
  type: "general",
  status: "draft",
  publish_date: "",
  expiry_date: "",
  is_global: true,
  is_pinned: false,
  role_ids: [],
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
  const [roles, setRoles] = useState<AnnouncementRole[]>([])
  const [rolesLoading, setRolesLoading] = useState(false)

  // Load roles from API
  useEffect(() => {
    const loadRoles = async () => {
      setRolesLoading(true)
      try {
        const response = await api.get("/api/meta/roles")

        // Handle different possible response shapes
        const rolesData =
          response.data?.data?.roles ??
          response.data?.roles ??
          response.data?.data ??
          response.data ??
          []

        setRoles(Array.isArray(rolesData) ? rolesData : [])
      } catch (error) {
        console.error("Failed to load roles:", error)
        setRoles([])
      } finally {
        setRolesLoading(false)
      }
    }

    if (open) {
      loadRoles()
    }
  }, [open])

  // Populate form when editing
  useEffect(() => {
    if (!open) return

    if (announcement) {
      setForm({
        title: announcement.title ?? "",
        content: announcement.content ?? "",
        type: announcement.type ?? "general",
        status: announcement.status ?? "draft",
        publish_date: announcement.publish_date
          ? announcement.publish_date.slice(0, 10)
          : "",
        expiry_date: announcement.expiry_date
          ? announcement.expiry_date.slice(0, 10)
          : "",
        is_global: announcement.is_global ?? true,
        is_pinned: announcement.is_pinned ?? false,
        role_ids: announcement.roles?.map((role) => role.id) ?? [],
      })
    } else {
      setForm({ ...emptyForm })
    }

    setErrors({})
  }, [open, announcement])

  const update = <K extends keyof FormState>(field: K, value: FormState[K]) => {
    setForm((prev) => ({
      ...prev,
      [field]: value,
    }))

    if (errors[field]) {
      setErrors((prev) => ({
        ...prev,
        [field]: "",
      }))
    }
  }

  const toggleRole = (roleId: string | number, checked: boolean) => {
    setForm((prev) => ({
      ...prev,
      role_ids: checked
        ? [...prev.role_ids, roleId]
        : prev.role_ids.filter((id) => id !== roleId),
    }))

    if (errors.role_ids) {
      setErrors((prev) => ({ ...prev, role_ids: "" }))
    }
  }

  const validate = () => {
    const next: Record<string, string> = {}

    if (!form.title.trim()) {
      next.title = "Title is required"
    }

    if (!form.content.trim()) {
      next.content = "Content is required"
    }

    if (!form.publish_date) {
      next.publish_date = "Publish date is required"
    }

    if (!form.expiry_date) {
      next.expiry_date = "Expiry date is required"
    }

    if (!form.is_global && form.role_ids.length === 0) {
      next.role_ids = "Select at least one role"
    }

    if (
      form.publish_date &&
      form.expiry_date &&
      form.expiry_date < form.publish_date
    ) {
      next.expiry_date = "Expiry date must be after publish date"
    }

    setErrors(next)

    return Object.keys(next).length === 0
  }

  const handleSubmit = async () => {
    if (!validate()) return

    const toBackendDate = (value: string) => {
      if (!value) return undefined
      return `${value} 00:00:00`
    }

    const payload: CreateAnnouncementRequest | UpdateAnnouncementRequest = {
      title: form.title,
      content: form.content,
      type: form.type,
      status: form.status,
      publish_date: toBackendDate(form.publish_date)!,
      expiry_date: toBackendDate(form.expiry_date)!,
      is_global: form.is_global,
      is_pinned: form.is_pinned,
      role_ids: form.is_global ? [] : form.role_ids,
    }

    await onSubmit(payload)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-lg overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {isEdit ? "Edit Announcement" : "Create Announcement"}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* Title */}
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

          {/* Content */}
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

          {/* Type + Status */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <Label>Type</Label>
              <Select
                value={form.type}
                onValueChange={(value) =>
                  update("type", value as FormState["type"])
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {TYPE_OPTIONS.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1">
              <Label>Status</Label>
              <Select
                value={form.status}
                onValueChange={(value) =>
                  update("status", value as FormState["status"])
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {STATUS_OPTIONS.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Publish + Expiry Date */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <Label htmlFor="publish_date">Publish Date</Label>
              <Input
                id="publish_date"
                type="date"
                value={form.publish_date}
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
                value={form.expiry_date}
                onChange={(e) => update("expiry_date", e.target.value)}
              />
              {errors.expiry_date && (
                <p className="text-sm text-destructive">{errors.expiry_date}</p>
              )}
            </div>
          </div>

          {/* Global Announcement */}
          <div className="space-y-3 rounded-lg border p-4">
            <div className="flex items-center space-x-2">
              <Checkbox
                id="is_global"
                checked={form.is_global}
                onCheckedChange={(value) => update("is_global", Boolean(value))}
              />
              <Label htmlFor="is_global" className="cursor-pointer">
                Show to everyone
              </Label>
            </div>

            {!form.is_global && (
              <div className="space-y-2">
                <Label>Target Roles</Label>

                <div className="max-h-48 space-y-3 overflow-y-auto rounded-md border p-3">
                  {rolesLoading ? (
                    <p className="text-sm text-muted-foreground">
                      Loading roles...
                    </p>
                  ) : roles.length > 0 ? (
                    roles.map((role) => (
                      <div
                        key={role.id}
                        className="flex items-center space-x-2"
                      >
                        <Checkbox
                          id={`role-${role.id}`}
                          checked={form.role_ids.includes(role.id)}
                          onCheckedChange={(checked) =>
                            toggleRole(role.id, Boolean(checked))
                          }
                        />
                        <Label
                          htmlFor={`role-${role.id}`}
                          className="cursor-pointer font-normal"
                        >
                          {role.name}
                        </Label>
                      </div>
                    ))
                  ) : (
                    <p className="text-sm text-muted-foreground">
                      No roles available. Please add roles first.
                    </p>
                  )}
                </div>

                {errors.role_ids && (
                  <p className="text-sm text-destructive">{errors.role_ids}</p>
                )}
              </div>
            )}
          </div>

          {/* Pinned */}
          <div className="flex items-center space-x-2">
            <Checkbox
              id="is_pinned"
              checked={form.is_pinned}
              onCheckedChange={(value) => update("is_pinned", Boolean(value))}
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
