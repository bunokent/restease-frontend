import { useEffect, useState } from "react"
import { Inbox, LoaderPinwheel, Truck } from "lucide-react"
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

type DialogType = "hand-over" | "fail" | null

export default function RiderHome() {
  const { user } = useAuth()
  const riderId = user?.employee?.id

  const [trips, setTrips] = useState<Transport[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [activeTrip, setActiveTrip] = useState<Transport | null>(null)
  const [activeDialog, setActiveDialog] = useState<DialogType>(null)

  const load = async () => {
    if (!riderId) {
      setLoading(false)
      setError("No rider profile linked to your account.")
      return
    }

    setLoading(true)
    setError(null)
    try {
      const res = await fetchMyTrips(riderId)
      setTrips(res?.data ?? [])
    } catch (err: any) {
      setError(err?.response?.data?.message ?? "Failed to load trips.")
      setTrips([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [riderId])

  /* ─── Actions ─── */

  const handlePickUp = async (trip: Transport) => {
    try {
      await pickUpTransport(trip.id)
      await load()
    } catch (err: any) {
      setError(err?.response?.data?.message ?? "Failed to confirm pick up.")
    }
  }

  const handleStartTransit = async (trip: Transport) => {
    try {
      await startTransit(trip.id)
      await load()
    } catch (err: any) {
      setError(err?.response?.data?.message ?? "Failed to start transit.")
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

  /* ─── Group trips ─── */

  const activeTrips = trips.filter((t) =>
    ["assigned", "picked_up", "in_transit"].includes(t.status)
  )
  const completedTrips = trips.filter((t) =>
    ["delivered", "completed", "failed", "cancelled"].includes(t.status)
  )

  /* ─── Render ─── */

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
          <h1 className="text-lg font-semibold">My Trips</h1>
          <p className="text-xs text-muted-foreground">
            {activeTrips.length} active
            {completedTrips.length > 0 && ` · ${completedTrips.length} recent`}
          </p>
        </div>
      </div>

      {/* Error banner */}
      {error && (
        <div className="mb-4 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive">
          {error}
        </div>
      )}

      {/* Empty */}
      {trips.length === 0 && (
        <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed py-16 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-muted">
            <Inbox
              className="h-6 w-6 text-muted-foreground"
              strokeWidth={1.5}
            />
          </div>
          <div>
            <p className="text-sm font-medium">No trips assigned</p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Deliveries assigned by the property custodian will appear here.
            </p>
          </div>
        </div>
      )}

      {/* Active trips */}
      {activeTrips.length > 0 && (
        <section className="mb-6">
          <h2 className="mb-3 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
            Active
          </h2>
          <div className="space-y-3">
            {activeTrips.map((trip) => (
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
        </section>
      )}

      {/* Recent trips */}
      {completedTrips.length > 0 && (
        <section>
          <h2 className="mb-3 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
            Recent
          </h2>
          <div className="space-y-3">
            {completedTrips.map((trip) => (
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
        </section>
      )}

      {/* Modals */}
      <HandOverDialog
        open={activeDialog === "hand-over"}
        onOpenChange={(o) => !o && closeDialog()}
        trip={activeTrip}
        onSuccess={async () => {
          closeDialog()
          await load()
        }}
      />

      <ReportFailureDialog
        open={activeDialog === "fail"}
        onOpenChange={(o) => !o && closeDialog()}
        trip={activeTrip}
        onSuccess={async () => {
          closeDialog()
          await load()
        }}
      />
    </div>
  )
}
