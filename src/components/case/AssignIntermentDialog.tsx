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
import type { WakeScheduleEntry } from "@/types/case.type"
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
}

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  case: WakeScheduleEntry
  onSuccess: () => void | Promise<void>
}

export function AssignIntermentDialog({
  open,
  onOpenChange,
  case: currentCase,
  onSuccess,
}: Props) {
  // Guard against the dialog rendering before the case is set.
  if (!open || !currentCase) {
    return null
  }

  const [driverId, setDriverId] = React.useState("")
  const [vehicleId, setVehicleId] = React.useState("")
  const [drivers, setDrivers] = React.useState<DriverOption[]>([])
  const [vehicles, setVehicles] = React.useState<VehicleOption[]>([])
  const [loading, setLoading] = React.useState(false)
  const [driversLoading, setDriversLoading] = React.useState(false)
  const [vehiclesLoading, setVehiclesLoading] = React.useState(false)

  React.useEffect(() => {
    setDriversLoading(true)
    setVehiclesLoading(true)

    Promise.allSettled([
      fetchDrivers().then((d) => { setDrivers(d ?? []); setDriversLoading(false) }),
      fetchVehicles().then((v) => { setVehicles(v ?? []); setVehiclesLoading(false) }),
    ]).finally(() => {
      setDriversLoading(false)
      setVehiclesLoading(false)
    })
  }, [open, currentCase.id])

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    setLoading(true)
    try {
      await assignInterment(currentCase.id, {
        driver_id: driverId,
        vehicle_id: vehicleId,
      })
      toast.success("Driver and vehicle assigned.")
      await onSuccess()
      onOpenChange(false)
    } catch (error: any) {
      toast.error(extractApiError(error, "Failed to assign driver and vehicle."))
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[420px]">
        <DialogHeader>
          <DialogTitle>Assign Driver & Vehicle</DialogTitle>
          <DialogDescription>
            Select the driver and vehicle that will deliver the deceased to{" "}
            <span className="font-medium">{currentCase.internment_place ?? "—"}</span>
            on{" "}
            <span className="font-medium">{currentCase.internment_date ?? "—"}</span>.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label>Driver</Label>
            <Select
              onValueChange={(value) => setDriverId(value ?? "")}
              defaultValue={driverId || undefined}
              disabled={driversLoading}
            >
              <SelectTrigger className="w-[260px]">
                <SelectValue placeholder="Select a driver" />
              </SelectTrigger>
              <SelectContent>
                {driversLoading ? (
                  <SelectItem disabled className="text-xs text-muted-foreground animate-pulse">
                    Loading drivers…
                  </SelectItem>
                ) : drivers.length === 0 ? (
                  <SelectItem disabled className="text-xs text-muted-foreground">
                    No available drivers
                  </SelectItem>
                ) : (
                  drivers.map((d) => (
                    <SelectItem key={d.id} value={d.id}>
                      {d.name}
                      <span className="text-xs text-muted-foreground block">
                        {d.contact_number ?? "—"}
                      </span>
                    </SelectItem>
                  ))
                )}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>Vehicle</Label>
            <Select
              onValueChange={(value) => setVehicleId(value ?? "")}
              defaultValue={vehicleId || undefined}
              disabled={vehiclesLoading}
            >
              <SelectTrigger className="w-[260px]">
                <SelectValue placeholder="Select a vehicle" />
              </SelectTrigger>
              <SelectContent>
                {vehiclesLoading ? (
                  <SelectItem disabled className="text-xs text-muted-foreground animate-pulse">
                    Loading vehicles…
                  </SelectItem>
                ) : vehicles.length === 0 ? (
                  <SelectItem disabled className="text-xs text-muted-foreground">
                    No available vehicles
                  </SelectItem>
                ) : (
                  vehicles.map((v) => (
                    <SelectItem key={v.id} value={v.id}>
                      {v.name} — {v.plate_number ?? "—"}
                      <span className="text-xs text-muted-foreground block">
                        {v.type ?? "—"}
                      </span>
                    </SelectItem>
                  ))
                )}
              </SelectContent>
            </Select>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={
                loading ||
                !driverId ||
                !vehicleId ||
                driversLoading ||
                vehiclesLoading
              }
              className="w-full"
            >
              {loading ? (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              ) : null}
              Assign
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
