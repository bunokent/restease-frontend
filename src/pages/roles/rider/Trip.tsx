// src/pages/roles/rider/Trip.tsx
import { useCallback, useEffect, useState } from "react"
import {
  Inbox,
  LoaderPinwheel,
  Truck,
  CheckCircle2,
} from "lucide-react"
import { useAuth } from "@/contexts/AuthContext"
import { RiderTripCard } from "@/components/transport/RiderTripCard"
import { HandOverDialog } from "@/components/transport/HandOverDialog"
import { ReportFailureDialog } from "@/components/transport/ReportFailureDialog"
import {
  fetchMyTrips,
  pickUpTransport,
  startTransit,
} from "@/services/transport.service"
import type { Transport } from "@/types/transport.type"
import { toast } from "sonner"

type DialogType = "hand-over" | "fail" | null
type Scope = "active" | "history"

const ACTIVE_STATUSES = ["assigned", "picked_up", "in_transit"] as const
const HISTORY_STATUSES = [
  "completed",
  "delivered",
  "failed",
  "cancelled",
] as const

type Filter = "all" | (typeof HISTORY_STATUSES)[number]

const HISTORY_FILTERS: Filter[] = ["all", "completed", "delivered", "failed", "cancelled"]

const getErrorMessage = (err: unknown, fallback: string) => {
  if (typeof err === "object" && err !== null && "response" in err) {
    const response = (err as { response?: { data?: { message?: string } } })
      .response
    if (response?.data?.message) return response.data.message
  }
  return fallback
}

export default function RiderTrip() {
  const { user } = useAuth()
  const riderId = user?.employee?.id

  const [trips, setTrips] = useState<Transport[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [scope, setScope] = useState<Scope>("active")
  const [filter, setFilter] = useState<Filter>("all")

  const [activeTrip, setActiveTrip] = useState<Transport | null>(null)
  const [activeDialog, setActiveDialog] = useState<DialogType>(null)

  const load = useCallback(
    async (currentScope: Scope) => {
      if (!riderId) {
        setLoading(false)
        setError("No rider profile linked to your account.")
        return
      }

      setLoading(true)
      setError(null)
      try {
        const res = await fetchMyTrips(riderId, currentScope)
        const data = res?.data
        setTrips(
          res?.data?.transports ??
            (Array.isArray(data) ? data : []) ??
            (Array.isArray(res) ? res : [])
        )
      } catch (err: any) {
        setError(getErrorMessage(err, "Failed to load trips."))
        setTrips([])
      } finally {
        setLoading(false)
      }
    },
    [riderId]
  )

  useEffect(() => {
    void load(scope)
  }, [load, scope])

  const handlePickUp = async (trip: Transport) => {
    try {
      await pickUpTransport(trip.id)
      await load(scope)
      toast.success("Pick-up confirmed.")
    } catch (err: any) {
      setError(getErrorMessage(err, "Failed to confirm pick up."))
    }
  }

  const handleStartTransit = async (trip: Transport) => {
    try {
      await startTransit(trip.id)
      await load(scope)
      toast.success("Transit started.")
    } catch (err: any) {
      setError(getErrorMessage(err, "Failed to start transit."))
    }
  }

  const openHandOver = (trip: Transport) => {
    setActiveTrip(trip)
    setActiveDialog("hand-over")
  }

  const openFail = (trip: Transport) => {
    setActiveTrip(trip)
    setActiveDialog("fail")
  }

  const closeDialog = () => {
    setActiveDialog(null)
    setActiveTrip(null)
  }

  const activeTrips = trips.filter((t) =>
    ACTIVE_STATUSES.includes(t.status as (typeof ACTIVE_STATUSES)[number])
  )
  const historyTrips = trips.filter((t) =>
    HISTORY_STATUSES.includes(t.status as (typeof HISTORY_STATUSES)[number])
  )
  const filteredHistory = historyTrips.filter((t) => {
    if (filter !== "all") {
      if (filter === "completed") {
        if (t.status !== "completed" && t.status !== "delivered") return false
      } else if (t.status !== filter) {
        return false
      }
    }
    return true
  })
  const currentList = scope === "active" ? activeTrips : filteredHistory

  if (loading) {
    return (
      <div className="flex h-[calc(100vh-4rem)] items-center justify-center">
        <LoaderPinwheel className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    )
  }

  return (
    <div className="px-4 py-5">
      {/* Header */}
      <div className="mb-5 flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
          <Truck className="h-5 w-5 text-primary" />
        </div>
        <div>
          <h1 className="text-lg font-semibold">
            {scope === "active" ? "Active Transports" : "Transport History"}
          </h1>
          <p className="text-xs text-muted-foreground">
            {currentList.length}{" "}
            {currentList.length === 1 ? "transport" : "transports"}
          </p>
        </div>
      </div>
      {/* Scope toggle */}
      <div className="mb-4 flex gap-2">
        <button
          type="button"
          onClick={() => setScope("active")}
          className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
            scope === "active"
              ? "bg-primary text-white"
              : "bg-muted text-muted-foreground hover:bg-muted/80"
          }`}
        >
          Active
        </button>
        <button
          type="button"
          onClick={() => setScope("history")}
          className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
            scope === "history"
              ? "bg-primary text-white"
              : "bg-muted text-muted-foreground hover:bg-muted/80"
          }`}
        >
          History
        </button>
      </div>
      {/* History filter */}
      {scope === "history" && (
        <div className="mb-4 flex flex-wrap gap-2">
          {HISTORY_FILTERS.map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => setFilter(value)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors border ${
                filter === value
                  ? "bg-primary text-white border-primary"
                  : "bg-muted text-muted-foreground border-transparent hover:bg-muted/80"
              }`}
            >
              {value.charAt(0).toUpperCase() + value.slice(1).replace("_", " ")}
            </button>
          ))}
        </div>
      )}
      {/* Error */}
      {error && (
        <div className="mb-4 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive">
          {error}
        </div>
      )}
      {/* Empty */}
      {currentList.length === 0 && (
        <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed py-16 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-muted">
            {scope === "active" ? (
              <Inbox
                className="h-6 w-6 text-muted-foreground"
                strokeWidth={1.5}
              />
            ) : (
              <CheckCircle2
                className="h-6 w-6 text-muted-foreground"
                strokeWidth={1.5}
              />
            )}
          </div>
          <div>
            <p className="text-sm font-medium">
              {scope === "active"
                ? "No active transports"
                : "No transport history"}
            </p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {scope === "active"
                ? "Deliveries assigned by the property custodian will appear here."
                : "Completed, delivered, failed, and cancelled transports will appear here."}
            </p>
          </div>
        </div>
      )}
      {/* List */}
      {currentList.length > 0 && (
        <div className="space-y-3">
          {currentList.map((trip) => (
            <RiderTripCard
              key={trip.id}
              trip={trip}
              onPickUp={handlePickUp}
              onStartTransit={handleStartTransit}
              onHandOver={openHandOver}
              onReportFailure={openFail}
            />
          ))}
        </div>
      )}
      {/* Dialogs */}
      <HandOverDialog
        open={activeDialog === "hand-over"}
        onOpenChange={(o) => !o && closeDialog()}
        trip={activeTrip}
        onSuccess={async () => {
          closeDialog()
          await load(scope)
        }}
      />
      <ReportFailureDialog
        open={activeDialog === "fail"}
        onOpenChange={(o) => !o && closeDialog()}
        trip={activeTrip}
        onSuccess={async () => {
          closeDialog()
          await load(scope)
        }}
      />
    </div>
  )
}
