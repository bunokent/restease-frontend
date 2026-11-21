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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Loader2 } from "lucide-react"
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
    setLoading(true)
    try {
      await assignInterment(currentCase.id, {
        driver_id: driverId,
        vehicle_id: vehicleId,
      })
      toast.success(
        isEdit
          ? "Interment assignment updated."
          : "Driver and vehicle assigned."
      )
      await onSuccess()
      onOpenChange(false)
    } catch (error: unknown) {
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

          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={loading || !driverId || !vehicleId || optionsLoading}
            >
              {loading ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : null}
              {isEdit ? "Update Assignment" : "Assign Driver & Vehicle"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
