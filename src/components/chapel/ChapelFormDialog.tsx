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
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Loader2 } from "lucide-react"
import type { Chapel, ChapelStatus } from "@/types/chapel.type"
import { createChapel, updateChapel } from "@/services/chapel.service"
import { extractApiError } from "@/lib/apiError"

const STATUS_LABELS: Record<ChapelStatus, string> = {
  available: "Available",
  unavailable: "Unavailable",
  maintenance: "Maintenance",
}

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  chapel?: Chapel | null
  onSaved: () => void
}

const emptyForm = {
  name: "",
  code: "",
  address: "",
  price: "",
  status: "available" as ChapelStatus,
}

const ChapelFormDialog = ({ open, onOpenChange, chapel, onSaved }: Props) => {
  const isEdit = Boolean(chapel)
  const [form, setForm] = useState(emptyForm)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!open) return
    setForm(
      chapel
        ? {
            name: chapel.name,
            code: chapel.code,
            address: chapel.address,
            price: String(chapel.price ?? ""),
            status: chapel.status,
          }
        : emptyForm
    )
    setFieldErrors({})
    setError(null)
    setSaving(false)
  }, [open, chapel])

  const update = (field: keyof typeof form, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }))
    if (fieldErrors[field]) {
      setFieldErrors((prev) => {
        const next = { ...prev }
        delete next[field]
        return next
      })
    }
  }

  const validate = () => {
    const next: Record<string, string> = {}
    if (!form.name.trim()) next.name = "Name is required."
    if (!form.code.trim()) next.code = "Code is required."
    if (!form.address.trim()) next.address = "Address is required."
    if (!form.price.trim() || Number.isNaN(Number(form.price))) {
      next.price = "Enter a valid price."
    } else if (Number(form.price) < 0) {
      next.price = "Price cannot be negative."
    }
    setFieldErrors(next)
    return Object.keys(next).length === 0
  }

  const handleSubmit = async () => {
    if (saving || !validate()) return

    setSaving(true)
    setError(null)

    const payload = {
      name: form.name.trim(),
      code: form.code.trim(),
      address: form.address.trim(),
      price: Number(form.price),
      status: form.status,
    }

    try {
      if (chapel) {
        await updateChapel(chapel.id, payload)
        toast.success("Chapel updated.")
      } else {
        await createChapel(payload)
        toast.success("Chapel created.")
      }
      onSaved()
      onOpenChange(false)
    } catch (err) {
      const backendErrors = (
        err as AxiosError<{ errors?: Record<string, string[]> }>
      ).response?.data?.errors

      if (backendErrors) {
        const flat: Record<string, string> = {}
        for (const [key, messages] of Object.entries(backendErrors)) {
          flat[key] = messages[0] ?? "Invalid value"
        }
        setFieldErrors(flat)
        toast.error(Object.values(flat)[0] ?? "Validation failed")
      } else {
        const message = extractApiError(err, "Failed to save chapel.")
        setError(message)
        toast.error(message)
      }
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={(next) => !saving && onOpenChange(next)}>
      <DialogContent className="max-w-lg! gap-0 overflow-hidden p-0">
        <DialogHeader className="space-y-1 border-b bg-muted/30 px-6 py-5">
          <DialogTitle className="text-base font-semibold">
            {isEdit ? "Edit Chapel" : "Add Chapel"}
          </DialogTitle>
          <DialogDescription>
            {isEdit
              ? "Update the chapel details and operational status."
              : "Register a chapel that can host wakes."}
          </DialogDescription>
        </DialogHeader>

        <div className="max-h-[65vh] space-y-4 overflow-y-auto px-6 py-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="chapel-name">
                Name <span className="text-red-500">*</span>
              </Label>
              <Input
                id="chapel-name"
                value={form.name}
                disabled={saving}
                onChange={(event) => update("name", event.target.value)}
                placeholder="e.g. St. William's Chapel"
              />
              {fieldErrors.name && (
                <p className="text-xs text-destructive">{fieldErrors.name}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="chapel-code">
                Code <span className="text-red-500">*</span>
              </Label>
              <Input
                id="chapel-code"
                value={form.code}
                disabled={saving}
                onChange={(event) => update("code", event.target.value)}
                placeholder="e.g. SWC"
              />
              {fieldErrors.code && (
                <p className="text-xs text-destructive">{fieldErrors.code}</p>
              )}
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="chapel-address">
              Address <span className="text-red-500">*</span>
            </Label>
            <Input
              id="chapel-address"
              value={form.address}
              disabled={saving}
              onChange={(event) => update("address", event.target.value)}
              placeholder="e.g. 123 Rizal St., Quezon City"
            />
            {fieldErrors.address && (
              <p className="text-xs text-destructive">{fieldErrors.address}</p>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="chapel-price">
                Price <span className="text-red-500">*</span>
              </Label>
              <Input
                id="chapel-price"
                type="number"
                min="0"
                step="0.01"
                value={form.price}
                disabled={saving}
                onChange={(event) => update("price", event.target.value)}
                placeholder="0.00"
              />
              {fieldErrors.price && (
                <p className="text-xs text-destructive">{fieldErrors.price}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label>Status</Label>
              <Select
                value={form.status}
                onValueChange={(value) => {
                  if (value) update("status", value)
                }}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select status">
                    {STATUS_LABELS[form.status]}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {(Object.keys(STATUS_LABELS) as ChapelStatus[]).map(
                    (status) => (
                      <SelectItem key={status} value={status}>
                        {STATUS_LABELS[status]}
                      </SelectItem>
                    )
                  )}
                </SelectContent>
              </Select>
              {fieldErrors.status && (
                <p className="text-xs text-destructive">{fieldErrors.status}</p>
              )}
            </div>
          </div>

          <p className="rounded-lg border bg-muted/30 p-3 text-xs text-muted-foreground">
            Only chapels marked <span className="font-medium">available</span>{" "}
            can be booked for a wake. Unavailable and maintenance chapels stay
            visible here but are blocked on the wake schedule.
          </p>

          {error && <p className="text-sm text-destructive">{error}</p>}
        </div>

        <DialogFooter className="gap-2 border-t bg-muted/30 px-6 py-4">
          <Button
            variant="ghost"
            onClick={() => onOpenChange(false)}
            disabled={saving}
          >
            Cancel
          </Button>
          <Button onClick={() => void handleSubmit()} disabled={saving}>
            {saving ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Saving…
              </>
            ) : isEdit ? (
              "Save Changes"
            ) : (
              "Add Chapel"
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export default ChapelFormDialog
