// components/announcements/AnnouncementFormDialog.tsx
import { useEffect, useState } from "react"
import { toast } from "sonner"
import type { AxiosError } from "axios"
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
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Checkbox } from "@/components/ui/checkbox"
import { Separator } from "@/components/ui/separator"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { AlertCircle, Pin, Users } from "lucide-react"
import { getRoles } from "@/services/announcement.service"
import { cn } from "@/lib/utils"
import type {
  CreateAnnouncementRequest,
  UpdateAnnouncementRequest,
  Announcement,
  AnnouncementRole,
} from "@/types/announcement.type"

/* ─────────────────────────────────────────────
   Constants
   ───────────────────────────────────────────── */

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

/* ─────────────────────────────────────────────
   Form types
   ───────────────────────────────────────────── */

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
  status: "active",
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

/* ─────────────────────────────────────────────
   Component
   ───────────────────────────────────────────── */

/** Local (not UTC) YYYY-MM-DD, matching what <input type="date"> expects. */
const formatDateInput = (date: Date): string => {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, "0")
  const day = String(date.getDate()).padStart(2, "0")

  return `${year}-${month}-${day}`
}

/**
 * Sensible defaults for a brand-new announcement: publish now and expire three
 * weeks later. Computed on each open so the dates are never stale.
 */
const buildCreateDefaults = (): FormState => {
  const publishDate = new Date()
  const expiryDate = new Date(publishDate)
  expiryDate.setDate(expiryDate.getDate() + 21)

  return {
    ...emptyForm,
    publish_date: formatDateInput(publishDate),
    expiry_date: formatDateInput(expiryDate),
  }
}

const buildInitialForm = (announcement: Announcement | null): FormState =>
  announcement
    ? {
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
      }
    : buildCreateDefaults()

type BodyProps = {
  announcement: Announcement | null
  onSubmit: Props["onSubmit"]
  loading: boolean
  onClose: () => void
}

export default function AnnouncementFormDialog({
  open,
  onOpenChange,
  announcement = null,
  onSubmit,
  loading = false,
}: Props) {
  // The body owns all form state and is remounted by the parent through its
  // own `key` every time a create/edit session starts. We intentionally do NOT
  // re-key it here: swapping the popup's child while it animates out leaves
  // Base UI's overlay/scroll-lock cleanup un-run, which freezes the page behind
  // a stuck, empty modal until a hard refresh.
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <AnnouncementFormBody
        announcement={announcement}
        onSubmit={onSubmit}
        loading={loading}
        onClose={() => onOpenChange(false)}
      />
    </Dialog>
  )
}

function AnnouncementFormBody({
  announcement,
  onSubmit,
  loading,
  onClose,
}: BodyProps) {
  const isEdit = Boolean(announcement)

  const [form, setForm] = useState<FormState>(() =>
    buildInitialForm(announcement)
  )
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [roles, setRoles] = useState<AnnouncementRole[]>([])
  const [rolesLoading, setRolesLoading] = useState(false)

  /* ─────────── Load roles ─────────── */
  useEffect(() => {
    const loadRoles = async () => {
      setRolesLoading(true)
      try {
        const data = await getRoles()
        setRoles(data)
      } catch (error) {
        console.error("Failed to load roles:", error)
        setRoles([])
      } finally {
        setRolesLoading(false)
      }
    }

    loadRoles()
  }, [])

  /* ─────────── Field update ─────────── */
  const update = <K extends keyof FormState>(field: K, value: FormState[K]) => {
    setForm((prev) => ({ ...prev, [field]: value }))
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: "" }))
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

  /* ─────────── Validation ─────────── */
  const validate = () => {
    const next: Record<string, string> = {}

    if (!form.title.trim()) next.title = "Title is required"
    if (!form.content.trim()) next.content = "Content is required"
    if (!form.publish_date) next.publish_date = "Publish date is required"
    if (!form.expiry_date) next.expiry_date = "Expiry date is required"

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

  /* ─────────── Submit ─────────── */
  const handleSubmit = async () => {
    if (!validate()) return

    const toBackendDate = (value: string) =>
      value ? `${value} 00:00:00` : undefined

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

    try {
      await onSubmit(payload)
    } catch (error) {
      const axiosError = error as AxiosError<{
        message?: string
        errors?: Record<string, string[]>
      }>
      const fieldErrors = axiosError.response?.data?.errors
      if (fieldErrors) {
        const flat: Record<string, string> = {}
        for (const [key, messages] of Object.entries(fieldErrors)) {
          if (messages?.length) flat[key] = messages[0]
        }
        setErrors(flat)
        return
      }
      toast.error(
        axiosError.response?.data?.message ?? "Failed to save announcement"
      )
    }
  }

  const selectedRoleNames = roles
    .filter((r) => form.role_ids.includes(r.id))
    .map((r) => r.name)

  return (
      <DialogContent className="max-h-[92vh] w-full !max-w-3xl overflow-hidden p-0">
        {/* Header */}
        <DialogHeader className="border-b px-6 pt-6 pb-4">
          <DialogTitle className="text-lg">
            {isEdit ? "Edit Announcement" : "Create Announcement"}
          </DialogTitle>
          <DialogDescription className="text-sm">
            {isEdit
              ? "Update the announcement details below."
              : "Fill in the details to publish a new announcement."}
          </DialogDescription>
        </DialogHeader>

        {/* Body — scrollable */}
        <div className="max-h-[calc(92vh-180px)] space-y-5 overflow-y-auto px-6 py-5">
          {/* Title */}
          <div className="space-y-1.5">
            <Label htmlFor="title" className="text-sm font-medium">
              Title <span className="text-destructive">*</span>
            </Label>
            <Input
              id="title"
              value={form.title}
              onChange={(e) => update("title", e.target.value)}
              placeholder="e.g. Holiday Schedule Update"
              className={cn(errors.title && "border-destructive")}
            />
            {errors.title && (
              <p className="flex items-center gap-1 text-xs text-destructive">
                <AlertCircle className="h-3 w-3" />
                {errors.title}
              </p>
            )}
          </div>

          {/* Content */}
          <div className="space-y-1.5">
            <Label htmlFor="content" className="text-sm font-medium">
              Content <span className="text-destructive">*</span>
            </Label>
            <Textarea
              id="content"
              value={form.content}
              onChange={(e) => update("content", e.target.value)}
              placeholder="Write your announcement..."
              rows={6}
              className={cn(
                "resize-none",
                errors.content && "border-destructive"
              )}
            />
            {errors.content && (
              <p className="flex items-center gap-1 text-xs text-destructive">
                <AlertCircle className="h-3 w-3" />
                {errors.content}
              </p>
            )}
          </div>

          {/* Type + Status + Dates */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label className="text-sm font-medium">Type</Label>
              <Select
                value={form.type}
                onValueChange={(value) =>
                  update("type", value as FormState["type"])
                }
              >
                <SelectTrigger>
                  <SelectValue>
                    {TYPE_OPTIONS.find((option) => option.value === form.type)
                      ?.label ?? form.type}
                  </SelectValue>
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

            <div className="space-y-1.5">
              <Label className="text-sm font-medium">Status</Label>
              <Select
                value={form.status}
                onValueChange={(value) =>
                  update("status", value as FormState["status"])
                }
              >
                <SelectTrigger>
                  <SelectValue>
                    {STATUS_OPTIONS.find(
                      (option) => option.value === form.status
                    )?.label ?? form.status}
                  </SelectValue>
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

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="publish_date" className="text-sm font-medium">
                Publish Date <span className="text-destructive">*</span>
              </Label>
              <Input
                id="publish_date"
                type="date"
                value={form.publish_date}
                onChange={(e) => update("publish_date", e.target.value)}
                className={cn(errors.publish_date && "border-destructive")}
              />
              {errors.publish_date && (
                <p className="flex items-center gap-1 text-xs text-destructive">
                  <AlertCircle className="h-3 w-3" />
                  {errors.publish_date}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="expiry_date" className="text-sm font-medium">
                Expiry Date <span className="text-destructive">*</span>
              </Label>
              <Input
                id="expiry_date"
                type="date"
                value={form.expiry_date}
                onChange={(e) => update("expiry_date", e.target.value)}
                className={cn(errors.expiry_date && "border-destructive")}
              />
              {errors.expiry_date && (
                <p className="flex items-center gap-1 text-xs text-destructive">
                  <AlertCircle className="h-3 w-3" />
                  {errors.expiry_date}
                </p>
              )}
            </div>
          </div>

          <Separator />

          {/* Visibility */}
          <div className="space-y-3">
            <Label className="text-sm font-medium">Visibility</Label>

            <label
              className={cn(
                "flex cursor-pointer items-start gap-3 rounded-lg border p-3 transition-colors",
                form.is_global
                  ? "border-primary/40 bg-primary/5"
                  : "hover:bg-muted/50"
              )}
            >
              <Checkbox
                id="is_global"
                checked={form.is_global}
                onCheckedChange={(value) => update("is_global", Boolean(value))}
                className="mt-0.5"
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <span className="text-sm font-medium">Show to everyone</span>
                </div>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Uncheck to target specific roles
                </p>
              </div>
            </label>

            {!form.is_global && (
              <div className="space-y-2 rounded-lg border bg-muted/20 p-3">
                <div className="flex items-center gap-1.5">
                  <Users className="h-3.5 w-3.5 text-muted-foreground" />
                  <Label className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                    Target Roles <span className="text-destructive">*</span>
                  </Label>
                </div>

                {rolesLoading ? (
                  <p className="text-sm text-muted-foreground">
                    Loading roles...
                  </p>
                ) : roles.length > 0 ? (
                  <div className="grid gap-2 sm:grid-cols-3">
                    {roles.map((role) => {
                      const checked = form.role_ids.includes(role.id)
                      return (
                        <label
                          key={role.id}
                          className={cn(
                            "flex cursor-pointer items-center gap-2 rounded-md border bg-background p-2.5 transition-colors",
                            checked
                              ? "border-primary/40 bg-primary/5"
                              : "hover:bg-muted/50"
                          )}
                        >
                          <Checkbox
                            id={`role-${role.id}`}
                            checked={checked}
                            onCheckedChange={(c) =>
                              toggleRole(role.id, Boolean(c))
                            }
                          />
                          <span className="text-sm font-normal">
                            {role.name}
                          </span>
                        </label>
                      )
                    })}
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">
                    No roles available.
                  </p>
                )}

                {selectedRoleNames.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {selectedRoleNames.map((name) => (
                      <Badge
                        key={name}
                        variant="secondary"
                        className="text-[11px]"
                      >
                        {name}
                      </Badge>
                    ))}
                  </div>
                )}

                {errors.role_ids && (
                  <p className="flex items-center gap-1 text-xs text-destructive">
                    <AlertCircle className="h-3 w-3" />
                    {errors.role_ids}
                  </p>
                )}
              </div>
            )}
          </div>

          <Separator />

          {/* Pinned */}
          <label
            className={cn(
              "flex cursor-pointer items-start gap-3 rounded-lg border p-3 transition-colors",
              form.is_pinned
                ? "border-primary/40 bg-primary/5"
                : "hover:bg-muted/50"
            )}
          >
            <Checkbox
              id="is_pinned"
              checked={form.is_pinned}
              onCheckedChange={(value) => update("is_pinned", Boolean(value))}
              className="mt-0.5"
            />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <Pin className="h-3.5 w-3.5 text-muted-foreground" />
                <span className="text-sm font-medium">
                  Pin this announcement
                </span>
              </div>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Pinned announcements appear at the top of the list
              </p>
            </div>
          </label>
        </div>

        {/* Footer */}
        <DialogFooter className="border-t bg-muted/30 px-6 py-4">
          <Button variant="outline" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={loading}>
            {loading ? "Saving..." : isEdit ? "Save Changes" : "Create"}
          </Button>
        </DialogFooter>
      </DialogContent>
  )
}
