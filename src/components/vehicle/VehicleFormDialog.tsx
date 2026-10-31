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
import type {
  Vehicle,
  VehicleStatus,
  CreateVehiclePayload,
  UpdateVehiclePayload,
} from "@/types/case.type"
import { createVehicle, updateVehicle } from "@/services/case.service"
import { extractApiError } from "@/lib/apiError"

const STATUS_LABELS: Record<VehicleStatus, string> = {
  available: "Available",
  in_use: "In Use",
  maintenance: "Maintenance",
  inactive: "Inactive",
}

const STATUS_ORDER: VehicleStatus[] = [
  "available",
  "in_use",
  "maintenance",
  "inactive",
]

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  vehicle?: Vehicle | null
  onSaved: () => void
}

const emptyForm: CreateVehiclePayload = {
  name: "",
  type: "",
  plate_number: "",
  model: "",
  color: "",
  status: "available",
}

const VehicleFormDialog = ({ open, onOpenChange, vehicle, onSaved }: Props) => {
  const isEdit = Boolean(vehicle)
  const [form, setForm] = useState<CreateVehiclePayload>(emptyForm)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!open) return
    setForm(
      vehicle
        ? {
            name: vehicle.name,
            type: vehicle.type ?? "",
            plate_number: vehicle.plate_number ?? "",
            model: vehicle.model ?? "",
            color: vehicle.color ?? "",
            status: vehicle.status,
          }
        : emptyForm
    )
    setFieldErrors({})
    setError(null)
  }, [open, vehicle])

  const update = <K extends keyof CreateVehiclePayload>(
    key: K,
    value: CreateVehiclePayload[K]
  ) => setForm((prev) => ({ ...prev, [key]: value }))

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    setSaving(true)
    setError(null)
    setFieldErrors({})

    // Client-side validation for required fields
    const validationErrors: Record<string, string> = {}
    if (!form.name.trim()) validationErrors.name = "Vehicle name is required."
    if (!form.type.trim()) validationErrors.type = "Vehicle type is required."
    if (!form.plate_number.trim())
      validationErrors.plate_number = "Plate number is required."
    if (!form.status) validationErrors.status = "Vehicle status is required."

    if (Object.keys(validationErrors).length > 0) {
      setFieldErrors(validationErrors)
      setSaving(false)
      return
    }

    try {
      const payload: CreateVehiclePayload | UpdateVehiclePayload = {
        name: form.name.trim(),
        type: form.type.trim(),
        plate_number: form.plate_number.trim(),
        model: form.model?.trim() || null,
        color: form.color?.trim() || null,
        status: form.status,
      }

      if (isEdit && vehicle) {
        await updateVehicle(vehicle.id, payload)
      } else {
        await createVehicle(payload)
      }

      toast.success(
        isEdit
          ? "Vehicle updated successfully."
          : "Vehicle created successfully."
      )
      onSaved()
      onOpenChange(false)
    } catch (err: unknown) {
      const axiosError = err as AxiosError<{
        errors?: Record<string, string[]>
      }>
      const validation = axiosError.response?.data?.errors

      if (axiosError.response?.status === 422 && validation) {
        const flattened: Record<string, string> = {}
        for (const [field, messages] of Object.entries(validation)) {
          if (Array.isArray(messages) && messages.length > 0) {
            flattened[field] = messages[0]
          }
        }
        setFieldErrors(flattened)
      } else {
        setError(
          extractApiError(
            err,
            isEdit ? "Failed to update vehicle." : "Failed to create vehicle."
          )
        )
      }
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{isEdit ? "Edit Vehicle" : "Add Vehicle"}</DialogTitle>
          <DialogDescription>
            {isEdit
              ? "Update the vehicle's details below."
              : "Register a new vehicle that can be assigned to interments."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="vehicle-name">Vehicle Name</Label>
              <Input
                id="vehicle-name"
                value={form.name}
                onChange={(e) => update("name", e.target.value)}
                placeholder="e.g. Hearse 01"
                aria-invalid={Boolean(fieldErrors.name)}
              />
              {fieldErrors.name && (
                <p className="text-xs text-destructive">{fieldErrors.name}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="vehicle-type">Type</Label>
              <Input
                id="vehicle-type"
                value={form.type}
                onChange={(e) => update("type", e.target.value)}
                placeholder="e.g. Hearse, Van"
                aria-invalid={Boolean(fieldErrors.type)}
              />
              {fieldErrors.type && (
                <p className="text-xs text-destructive">{fieldErrors.type}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="plate-number">Plate Number</Label>
              <Input
                id="plate-number"
                value={form.plate_number}
                onChange={(e) =>
                  update("plate_number", e.target.value.toUpperCase())
                }
                placeholder="e.g. ABC-1234"
                className="font-mono"
                aria-invalid={Boolean(fieldErrors.plate_number)}
              />
              {fieldErrors.plate_number && (
                <p className="text-xs text-destructive">
                  {fieldErrors.plate_number}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="vehicle-model">Model</Label>
              <Input
                id="vehicle-model"
                value={form.model}
                onChange={(e) => update("model", e.target.value)}
                placeholder="Optional"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="vehicle-color">Color</Label>
              <Input
                id="vehicle-color"
                value={form.color}
                onChange={(e) => update("color", e.target.value)}
                placeholder="Optional"
              />
            </div>

            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="vehicle-status">Status</Label>
              <Select
                value={form.status}
                onValueChange={(value) =>
                  update("status", value as VehicleStatus)
                }
                disabled={saving}
              >
                <SelectTrigger id="vehicle-status" className="w-full">
                  <SelectValue placeholder="Select status">
                    {STATUS_LABELS[form.status]}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {STATUS_ORDER.map((status) => (
                    <SelectItem key={status} value={status}>
                      {STATUS_LABELS[status]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {error && (
            <div className="rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive">
              {error}
            </div>
          )}

          <DialogFooter className="gap-2 sm:gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={saving}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : null}
              {isEdit ? "Update Vehicle" : "Create Vehicle"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export default VehicleFormDialog
