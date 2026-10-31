import * as React from "react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Truck,
} from "lucide-react"
import EmptyState from "@/components/EmptyState"
import VehicleFormDialog from "@/components/vehicle/VehicleFormDialog"
import type { Vehicle, VehicleStatus } from "@/types/case.type"
import {
  fetchAllVehicles,
  updateVehicleStatus,
} from "@/services/case.service"
import { extractApiError } from "@/lib/apiError"
import { cn } from "@/lib/utils"
import { toast } from "sonner"

const STATUS_LABELS: Record<VehicleStatus, string> = {
  available: "Available",
  in_use: "In Use",
  maintenance: "Maintenance",
  inactive: "Inactive",
}

const STATUS_STYLES: Record<VehicleStatus, string> = {
  available: "border-emerald-200 bg-emerald-50 text-emerald-700",
  in_use: "border-blue-200 bg-blue-50 text-blue-700",
  maintenance: "border-amber-200 bg-amber-50 text-amber-700",
  inactive: "border-muted bg-muted/50 text-muted-foreground",
}

const STATUS_ORDER: VehicleStatus[] = [
  "available",
  "in_use",
  "maintenance",
  "inactive",
]

const nextStatus = (current: VehicleStatus): VehicleStatus => {
  const idx = STATUS_ORDER.indexOf(current)
  return STATUS_ORDER[(idx + 1) % STATUS_ORDER.length]
}

const labelForStatus = (status: VehicleStatus): string =>
  STATUS_LABELS[status] ?? status

const VehicleIndex = () => {
  const [vehicles, setVehicles] = React.useState<Vehicle[]>([])
  const [loading, setLoading] = React.useState(true)
  const [refreshing, setRefreshing] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)
  const [search, setSearch] = React.useState("")
  const [statusFilter, setStatusFilter] = React.useState<"all" | VehicleStatus>(
    "all"
  )

  const [showForm, setShowForm] = React.useState(false)
  const [editingVehicle, setEditingVehicle] = React.useState<Vehicle | null>(
    null
  )
  const [confirmStatus, setConfirmStatus] = React.useState<{
    vehicle: Vehicle
    status: VehicleStatus
  } | null>(null)

  const fetchVehicles = React.useCallback(async (background = false) => {
    if (background) {
      setRefreshing(true)
    } else {
      setLoading(true)
    }
    setError(null)

    try {
      const response = await fetchAllVehicles()
      setVehicles(response ?? [])
    } catch (err: unknown) {
      setError(extractApiError(err, "Failed to load vehicles."))
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [])

  React.useEffect(() => {
    void fetchVehicles()
  }, [fetchVehicles])

  const filtered = React.useMemo(() => {
    const term = search.trim().toLowerCase()

    return vehicles.filter((vehicle) => {
      if (statusFilter !== "all" && vehicle.status !== statusFilter)
        return false
      if (!term) return true

      return (
        (vehicle.name ?? "").toLowerCase().includes(term) ||
        (vehicle.plate_number ?? "").toLowerCase().includes(term) ||
        (vehicle.type ?? "").toLowerCase().includes(term) ||
        (vehicle.model ?? "").toLowerCase().includes(term)
      )
    })
  }, [vehicles, search, statusFilter])

  const counts = React.useMemo(
    () => ({
      total: vehicles.length,
      available: vehicles.filter((v) => v.status === "available").length,
      in_use: vehicles.filter((v) => v.status === "in_use").length,
    }),
    [vehicles]
  )

  const openCreate = () => {
    setEditingVehicle(null)
    setShowForm(true)
  }

  const openEdit = (vehicle: Vehicle) => {
    setEditingVehicle(vehicle)
    setShowForm(true)
  }

  const handleStatusChange = async (
    vehicle: Vehicle,
    status: VehicleStatus
  ) => {
    if (status === vehicle.status) return

    setConfirmStatus({ vehicle, status })
  }

  if (loading) {
    return (
      <div className="flex flex-1 items-center justify-center rounded-xl border border-dashed">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" />
          Loading vehicles…
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <EmptyState
        icon={Truck}
        title="Couldn't load vehicles"
        description={error}
        action={
          <Button variant="outline" onClick={() => void fetchVehicles()}>
            Try Again
          </Button>
        }
      />
    )
  }

  // Only fully-empty (no vehicles at all) replaces the page.
  // If vehicles exist but none match the current filter, we keep the header,
  // stats, and filter bar visible so the user can adjust them inline.
  const hasAnyVehicles = vehicles.length > 0

  return (
    <div className="flex h-full flex-col gap-4 p-6">
      {/* ---------- Page header ---------- */}
      <div className="relative overflow-hidden rounded-2xl border bg-gradient-to-br from-muted/60 via-background to-background p-6 sm:p-8">
        <div
          aria-hidden
          className="pointer-events-none absolute -top-16 -right-16 h-48 w-48 rounded-full bg-primary opacity-20 blur-3xl"
        />

        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-3">
            <div>
              <p className="text-xs font-medium tracking-[0.2em] text-muted-foreground uppercase">
                Fleet
              </p>
              <h1 className="mt-1 flex items-center gap-3 text-3xl font-semibold tracking-tight sm:text-4xl">
                <Truck className="h-7 w-7 text-primary sm:h-8 sm:w-8" />
                Vehicles
              </h1>
            </div>
            <p className="max-w-xl text-sm text-muted-foreground">
              Manage the vehicles available for interment delivery. Set a
              vehicle to "in use" while it is assigned to an active interment,
              and back to "available" when the trip is done.
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <Button
              variant="outline"
              size="icon"
              onClick={() => void fetchVehicles(true)}
              disabled={refreshing}
              aria-label="Refresh vehicles"
            >
              <RefreshCw
                className={cn("h-4 w-4", refreshing && "animate-spin")}
              />
            </Button>
            <Button onClick={openCreate}>
              <Plus className="h-4 w-4" />
              Add Vehicle
            </Button>
          </div>
        </div>
      </div>

      {/* ---------- Stats ---------- */}
      <div className="grid gap-3 sm:grid-cols-3">
        {[
          { label: "Total vehicles", value: counts.total },
          { label: "Available", value: counts.available },
          { label: "In use", value: counts.in_use },
        ].map((stat) => (
          <Card key={stat.label} className="gap-1 py-4">
            <CardContent className="flex items-baseline justify-between px-5">
              <span className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                {stat.label}
              </span>
              <span className="text-2xl font-semibold tabular-nums">
                {stat.value}
              </span>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* ---------- Filters ---------- */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-sm">
          <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search name, plate number, type…"
            className="pl-9"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              aria-label="Clear search"
              className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-0.5 text-muted-foreground transition hover:text-foreground"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(["all", ...STATUS_ORDER] as const).map((value) => (
            <Button
              key={value}
              size="sm"
              variant={statusFilter === value ? "default" : "outline"}
              className="capitalize"
              onClick={() => setStatusFilter(value)}
            >
              {value === "all" ? "All" : labelForStatus(value as VehicleStatus)}
            </Button>
          ))}
        </div>
      </div>

      {/* ---------- Content ---------- */}
      <Card className="gap-0 overflow-hidden border bg-card py-0 shadow-sm">
        <CardHeader className="flex flex-row items-center justify-between border-b bg-muted/30 py-3">
          <CardTitle className="text-base font-semibold">
            Vehicle Records
          </CardTitle>
          <Badge variant="secondary">
            {filtered.length} {filtered.length === 1 ? "vehicle" : "vehicles"}
          </Badge>
        </CardHeader>

        <CardContent className="p-0">
          {!hasAnyVehicles ? (
            <div className="flex flex-col items-center justify-center gap-3 px-6 py-16 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted">
                <Truck className="h-6 w-6 text-muted-foreground" />
              </div>
              <div className="space-y-1">
                <p className="text-sm font-semibold">No Vehicles Yet</p>
                <p className="text-sm text-muted-foreground">
                  Register the first vehicle so it can be assigned to an
                  interment.
                </p>
              </div>
              <Button onClick={openCreate}>
                <Plus className="h-4 w-4" />
                Add Vehicle
              </Button>
            </div>
          ) : filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-3 px-6 py-16 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted">
                <Search className="h-6 w-6 text-muted-foreground" />
              </div>
              <div className="space-y-1">
                <p className="text-sm font-semibold">No Vehicles Match</p>
                <p className="text-sm text-muted-foreground">
                  Try a different search term or status filter.
                </p>
              </div>
              <Button
                variant="outline"
                onClick={() => {
                  setSearch("")
                  setStatusFilter("all")
                }}
              >
                Clear Filters
              </Button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader className="bg-muted/40">
                  <TableRow className="hover:bg-muted/40">
                    <TableHead className="min-w-[200px]">Vehicle</TableHead>
                    <TableHead className="min-w-[160px]">
                      Plate Number
                    </TableHead>
                    <TableHead className="min-w-[140px]">Type</TableHead>
                    <TableHead className="w-[130px]">Status</TableHead>
                    <TableHead className="w-[200px] text-right">
                      Actions
                    </TableHead>
                  </TableRow>
                </TableHeader>

                <TableBody>
                  {filtered.map((vehicle) => (
                    <TableRow key={String(vehicle.id)}>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-muted">
                            <Truck className="h-4 w-4 text-muted-foreground" />
                          </div>
                          <div>
                            <p className="text-sm font-semibold">
                              {vehicle.name}
                            </p>
                            {vehicle.model && (
                              <p className="font-mono text-[11px] text-muted-foreground">
                                {vehicle.model}
                              </p>
                            )}
                          </div>
                        </div>
                      </TableCell>

                      <TableCell>
                        <span className="font-mono text-sm text-muted-foreground">
                          {vehicle.plate_number ?? "—"}
                        </span>
                      </TableCell>

                      <TableCell>
                        <span className="text-sm text-muted-foreground">
                          {vehicle.type ?? "—"}
                        </span>
                      </TableCell>

                      <TableCell>
                        <Badge
                          variant="outline"
                          className={cn(
                            "cursor-pointer capitalize hover:opacity-80",
                            STATUS_STYLES[vehicle.status]
                          )}
                          onClick={() =>
                            handleStatusChange(
                              vehicle,
                              nextStatus(vehicle.status)
                            )
                          }
                        >
                          {labelForStatus(vehicle.status)}
                        </Badge>
                      </TableCell>

                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            onClick={() => openEdit(vehicle)}
                            aria-label={`Edit ${vehicle.name}`}
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      <VehicleFormDialog
        open={showForm}
        onOpenChange={setShowForm}
        vehicle={editingVehicle ?? undefined}
        onSaved={() => {
          setShowForm(false)
          setEditingVehicle(null)
          void fetchVehicles(true)
        }}
      />

      <Dialog open={!!confirmStatus} onOpenChange={() => setConfirmStatus(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Change Vehicle Status</DialogTitle>
            <DialogDescription>
              Change <strong>{confirmStatus?.vehicle.name}</strong> from{" "}
              <strong>{labelForStatus(confirmStatus?.vehicle.status)}</strong>{" "}
              to{" "}
              <strong>{labelForStatus(confirmStatus?.status)}</strong>?
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setConfirmStatus(null)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={async () => {
                if (!confirmStatus) return
                try {
                  await updateVehicleStatus(
                    confirmStatus.vehicle.id,
                    confirmStatus.status
                  )
                  await fetchVehicles(true)
                  toast.success(
                    `Vehicle status updated to ${labelForStatus(confirmStatus.status)}.`
                  )
                } catch (err: unknown) {
                  toast.error(
                    extractApiError(
                      err,
                      "Failed to update vehicle status."
                    )
                  )
                } finally {
                  setConfirmStatus(null)
                }
              }}
            >
              Confirm
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

export default VehicleIndex
