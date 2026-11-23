import * as React from "react"
import { toast } from "sonner"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { AlertTriangle, Loader2 } from "lucide-react"
import type { FuneralCase, IntermentAssignment } from "@/types/case.type"
import {
  assignInterment,
  fetchDrivers,
  fetchVehicles,
} from "@/services/case.service"
import { extractApiError } from "@/lib/apiError"

interface DriverOption {
  id: string
  name: string
  contact_number: string | null
}

interface VehicleOption {
  id: string
  name: string
  type: string | null
  plate_number: string | null
  color: string | null
}

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  case: FuneralCase
  assignment?: IntermentAssignment | null
  onSuccess: () => void | Promise<void>
}

export function AssignIntermentDialog({
  open,
  onOpenChange,
  case: currentCase,
  assignment,
  onSuccess,
}: Props) {
  const isEdit = Boolean(assignment)

  const [driverId, setDriverId] = React.useState(assignment?.driver?.id ?? "")
  const [vehicleId, setVehicleId] = React.useState(
    assignment?.vehicle?.id?.toString() ?? ""
  )
  const [drivers, setDrivers] = React.useState<DriverOption[]>([])
  const [vehicles, setVehicles] = React.useState<VehicleOption[]>([])
  const [loading, setLoading] = React.useState(false)
  const [optionsLoading, setOptionsLoading] = React.useState(false)

  /* Buffer-override state — set when the backend returns a 409
   * interment_buffer_conflict. The user must supply a reason to force the
   * assignment. */
  const [overridePending, setOverridePending] = React.useState<{
    bufferMinutes: number
    conflicts: Array<{
      assignment_id: string
      case_number: string
      interment_datetime: string
      driver: string | null
      vehicle: string | null
      status: string
    }>
  } | null>(null)
  const [overrideReason, setOverrideReason] = React.useState("")

  const selectedDriver = drivers.find((d) => d.id === driverId)
  const selectedVehicle = vehicles.find((v) => v.id === vehicleId)

  // Reset the form each time the dialog opens, or when the assignment/case
  // changes while it is open (e.g. editing a different case).
  React.useEffect(() => {
    if (!open) return

    setDriverId(assignment?.driver?.id ?? "")
    setVehicleId(assignment?.vehicle?.id?.toString() ?? "")
  }, [open, assignment?.driver?.id, assignment?.vehicle?.id, currentCase.id])

  // Load driver and vehicle options whenever the dialog opens.
  React.useEffect(() => {
    if (!open) return

    let cancelled = false
    setOptionsLoading(true)

    Promise.allSettled([fetchDrivers(), fetchVehicles()]).then(
      ([driversResult, vehiclesResult]) => {
        if (cancelled) return

        if (driversResult.status === "fulfilled") {
          setDrivers(driversResult.value ?? [])
        } else {
          toast.error(
            extractApiError(driversResult.reason, "Failed to load drivers.")
          )
        }

        if (vehiclesResult.status === "fulfilled") {
          setVehicles(vehiclesResult.value ?? [])
        } else {
          toast.error(
            extractApiError(vehiclesResult.reason, "Failed to load vehicles.")
          )
        }

        setOptionsLoading(false)
      }
    )

    return () => {
      cancelled = true
    }
  }, [open])

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()

    // If we're already in an override flow, this submit includes the reason.
    const isOverride = Boolean(overridePending)
    const payload: {
      driver_id: string
      vehicle_id: string
      override_reason?: string
    } = {
      driver_id: driverId,
      vehicle_id: vehicleId,
    }
    if (isOverride) {
      payload.override_reason = overrideReason.trim() || undefined
    }

    setLoading(true)
    try {
      await assignInterment(currentCase.id, payload)
      toast.success(
        isOverride
          ? "Interment assignment overridden and saved."
          : isEdit
            ? "Interment assignment updated."
            : "Driver and vehicle assigned."
      )
      setOverridePending(null)
      setOverrideReason("")
      await onSuccess()
      onOpenChange(false)
    } catch (error: unknown) {
      const axiosError = error as {
        response?: {
          status?: number
          data?: { code?: string; message?: string; conflicts?: unknown }
        }
      }

      // Buffer conflict — ask the user to confirm with an override reason.
      if (
        !isOverride &&
        axiosError.response?.status === 409 &&
        axiosError.response?.data?.code === "interment_buffer_conflict"
      ) {
        setOverridePending({
          bufferMinutes: 60,
          conflicts:
            (axiosError.response?.data?.conflicts as Array<{
              assignment_id: string
              case_number: string
              interment_datetime: string
              driver: string | null
              vehicle: string | null
              status: string
            }>) ?? [],
        })
        return
      }

      toast.error(
        extractApiError(error, "Failed to update interment assignment.")
      )
    } finally {
      setLoading(false)
    }
  }

  if (!open || !currentCase) {
    return null
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[480px]">
        <DialogHeader>
          <DialogTitle>
            {isEdit ? "Edit Driver & Vehicle" : "Assign Driver & Vehicle"}
          </DialogTitle>
          <DialogDescription>
            Select the driver and vehicle that will deliver the deceased to{" "}
            <span className="font-medium">
              {currentCase.interment_place ?? "—"}
            </span>{" "}
            on{" "}
            <span className="font-medium">
              {currentCase.interment_date ?? "—"}
            </span>
            .
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="space-y-2">
            <Label htmlFor="assign-driver">Driver</Label>
            <Select
              value={driverId}
              onValueChange={(value) => setDriverId(value ?? "")}
              disabled={optionsLoading}
            >
              <SelectTrigger id="assign-driver" className="w-full">
                <SelectValue placeholder="Select a driver">
                  {selectedDriver ? selectedDriver.name : "Select a driver"}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                {optionsLoading ? (
                  <SelectItem
                    disabled
                    value="__loading"
                    className="animate-pulse text-xs text-muted-foreground"
                  >
                    Loading drivers…
                  </SelectItem>
                ) : drivers.length === 0 ? (
                  <SelectItem
                    disabled
                    value="__empty"
                    className="text-xs text-muted-foreground"
                  >
                    No available drivers
                  </SelectItem>
                ) : (
                  drivers.map((d) => (
                    <SelectItem key={d.id} value={d.id}>
                      <span className="font-medium">{d.name}</span>
                      <span className="mt-0.5 block text-xs text-muted-foreground">
                        {d.contact_number ?? "—"}
                      </span>
                    </SelectItem>
                  ))
                )}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="assign-vehicle">Vehicle</Label>
            <Select
              value={vehicleId}
              onValueChange={(value) => setVehicleId(value ?? "")}
              disabled={optionsLoading}
            >
              <SelectTrigger id="assign-vehicle" className="w-full">
                <SelectValue placeholder="Select a vehicle">
                  {selectedVehicle ? (
                    <>
                      <span className="font-medium">
                        {selectedVehicle.plate_number ?? "—"}
                      </span>
                      <span className="mt-0.5 block text-xs text-muted-foreground">
                        {selectedVehicle.name}
                        {selectedVehicle.type
                          ? ` · ${selectedVehicle.type}`
                          : ""}
                        {selectedVehicle.color
                          ? ` · ${selectedVehicle.color}`
                          : ""}
                      </span>
                    </>
                  ) : (
                    "Select a vehicle"
                  )}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                {optionsLoading ? (
                  <SelectItem
                    disabled
                    value="__loading"
                    className="animate-pulse text-xs text-muted-foreground"
                  >
                    Loading vehicles…
                  </SelectItem>
                ) : vehicles.length === 0 ? (
                  <SelectItem
                    disabled
                    value="__empty"
                    className="text-xs text-muted-foreground"
                  >
                    No available vehicles
                  </SelectItem>
                ) : (
                  vehicles.map((v) => (
                    <SelectItem key={v.id} value={v.id}>
                      <span className="font-medium">
                        {v.plate_number ?? "—"}
                      </span>
                      <span className="mt-0.5 block text-xs text-muted-foreground">
                        {v.name}
                        {v.type ? ` · ${v.type}` : ""}
                        {v.color ? ` · ${v.color}` : ""}
                      </span>
                    </SelectItem>
                  ))
                )}
              </SelectContent>
            </Select>
          </div>

          {/* ── Buffer-override confirmation ───────────────────────────── */}
          {overridePending && (
            <div className="space-y-3 rounded-lg border border-amber-200 bg-amber-50 p-4 dark:border-amber-900/60 dark:bg-amber-950/40">
              <div className="flex items-start gap-2">
                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" />
                <div className="space-y-1">
                  <h3 className="text-sm font-semibold text-amber-800 dark:text-amber-200">
                    Scheduling conflict
                  </h3>
                  <p className="text-xs text-amber-700 dark:text-amber-300">
                    The selected driver or vehicle already has an interment
                    within {overridePending.bufferMinutes} minutes of this time.
                  </p>
                </div>
              </div>

              <div className="space-y-1">
                <p className="text-xs font-medium text-amber-800 dark:text-amber-200">
                  Conflicting assignment(s):
                </p>
                <ul className="list-inside list-disc space-y-0.5 text-xs text-amber-700 dark:text-amber-300">
                  {overridePending.conflicts.map((c) => (
                    <li key={c.assignment_id}>
                      Case <strong>{c.case_number}</strong> at{" "}
                      <strong>{c.interment_datetime}</strong> ({c.driver ?? "—"}{" "}
                      / {c.vehicle ?? "—"} — {c.status})
                    </li>
                  ))}
                </ul>
              </div>

              <div className="space-y-2">
                <Label htmlFor="override-reason">Reason for override</Label>
                <Textarea
                  id="override-reason"
                  value={overrideReason}
                  onChange={(e) => setOverrideReason(e.target.value)}
                  placeholder="e.g. family requested this exact time, cemetery is ready early"
                  rows={2}
                  className="w-full"
                />
                <p className="text-xs text-amber-600 dark:text-amber-400">
                  Enter a reason to force this assignment despite the conflict.
                </p>
              </div>
            </div>
          )}
          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setOverridePending(null)
                setOverrideReason("")
                onOpenChange(false)
              }}
              disabled={loading}
            >
              Cancel
            </Button>
            {overridePending ? (
              <Button
                type="submit"
                variant="destructive"
                disabled={
                  loading ||
                  !overrideReason.trim() ||
                  overridePending.conflicts.length === 0
                }
              >
                {loading ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : null}
                Override &amp; Assign
              </Button>
            ) : (
              <Button
                type="submit"
                disabled={loading || !driverId || !vehicleId || optionsLoading}
              >
                {loading ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : null}
                {isEdit ? "Update Assignment" : "Assign Driver & Vehicle"}
              </Button>
            )}
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
