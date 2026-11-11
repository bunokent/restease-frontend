// src/pages/roles/rider/Trip.tsx
import { useCallback, useEffect, useState } from "react"
import { Inbox, LoaderPinwheel, Truck, CheckCircle2, Search } from "lucide-react"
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
const HISTORY_STATUSES = ["completed", "delivered", "failed", "cancelled"] as const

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
  const [search, setSearch] = useState("")

  const [activeTrip, setActiveTrip] = useState<Transport | null>(null)
  const [activeDialog, setActiveDialog] = useState<DialogType>(null)

  const load = useCallback(async (currentScope: Scope) => {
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
  }, [riderId])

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
    const term = search.toLowerCase()
    return (
      t.transport_number.toLowerCase().includes(term) ||
      t.recipient_name.toLowerCase().includes(term) ||
      t.delivery_address.toLowerCase().includes(term) ||
      t.id?.toString().includes(term)
    )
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
            {currentList.length} {currentList.length === 1 ? "transport" : "transports"}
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

      {/* Search (history scope only) */}
      {scope === "history" && (
        <div className="mb-4 flex w-full max-w-sm flex-col sm:flex-row sm:items-center gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search by transport number, recipient, or address..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-10 w-full rounded-md border border-input bg-background pl-9 pr-3 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500"
            />
          </div>
          <button
            type="button"
            className="h-10 px-4 rounded-md border border-input bg-secondary text-secondary-foreground font-medium hover:bg-secondary/80"
          >
            Search
          </button>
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
              <Inbox className="h-6 w-6 text-muted-foreground" strokeWidth={1.5} />
            ) : (
              <CheckCircle2 className="h-6 w-6 text-muted-foreground" strokeWidth={1.5} />
            )}
          </div>
          <div>
            <p className="text-sm font-medium">
              {scope === "active" ? "No active transports" : "No transport history"}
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
