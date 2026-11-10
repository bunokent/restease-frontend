// src/pages/roles/rider/History.tsx
import { useEffect, useState } from "react"
import { History as HistoryIcon, LoaderPinwheel, Search, X } from "lucide-react"
import { useAuth } from "@/contexts/AuthContext"
import { RiderTripCard } from "@/components/transport/RiderTripCard"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { fetchMyTrips } from "@/services/transport.service"
import type { Transport } from "@/types/transport.type"

type Filter = "all" | "completed" | "failed" | "cancelled"

const FILTERS: { value: Filter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "completed", label: "Completed" },
  { value: "failed", label: "Failed" },
  { value: "cancelled", label: "Cancelled" },
]

export default function RiderHistory() {
  const { user } = useAuth()
  const riderId = user?.employee?.id

  const [trips, setTrips] = useState<Transport[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [filter, setFilter] = useState<Filter>("all")
  const [searchInput, setSearchInput] = useState("")
  const [search, setSearch] = useState("")

  useEffect(() => {
    const t = setTimeout(() => setSearch(searchInput), 350)
    return () => clearTimeout(t)
  }, [searchInput])

  const load = async () => {
    if (!riderId) {
      setLoading(false)
      setError("No rider profile linked to your account.")
      return
    }

    setLoading(true)
    setError(null)
    try {
      const res = await fetchMyTrips(riderId, "history")
      const data = res?.data
      setTrips(
        res?.data?.transports ??
          (Array.isArray(data) ? data : []) ??
          (Array.isArray(res) ? res : [])
      )
    } catch (err: any) {
      setError(err?.response?.data?.message ?? "Failed to load history.")
      setTrips([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [riderId])

  /* ─── Improved Filter Logic ─── */
  const filtered = trips.filter((t) => {
    if (filter !== "all") {
      // Treat 'delivered' and 'completed' as the same for the filter
      if (filter === "completed") {
        if (t.status !== "completed" && t.status !== "delivered") return false
      } else if (t.status !== filter) {
        return false
      }
    }
    
    if (search.trim()) {
      const q = search.toLowerCase()
      const matchNumber = t.transport_number.toLowerCase().includes(q)
      const matchRecipient = t.recipient_name.toLowerCase().includes(q)
      if (!matchNumber && !matchRecipient) return false
    }
    return true
  })

  if (loading) {
    return (
      <div className="flex h-[calc(100vh-4rem)] items-center justify-center">
        <LoaderPinwheel className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    )
  }

  return (
    <div className="px-4 py-5">
      <div className="mb-5 flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
          <HistoryIcon className="h-5 w-5 text-primary" />
        </div>
        <div>
          <h1 className="text-lg font-semibold">Transport History</h1>
          <p className="text-xs text-muted-foreground">
            {trips.length} {trips.length === 1 ? "transport" : "transports"} completed
          </p>
        </div>
      </div>

      {error && (
        <div className="mb-4 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive">
          {error}
        </div>
      )}

      {trips.length > 0 && (
        <div className="relative mb-3">
          <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search by transport number or recipient..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            className="h-10 pr-9 pl-9"
          />
          {searchInput && (
            <button
              onClick={() => setSearchInput("")}
              className="absolute top-1/2 right-2 -translate-y-1/2 rounded-full p-1 text-muted-foreground hover:bg-muted"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      )}

      {trips.length > 0 && (
        <div className="mb-4 flex flex-wrap gap-2">
          {FILTERS.map((f) => {
            // Calculate count based on the improved logic
            const count = trips.filter((t) => {
              if (f.value === "all") return true;
              if (f.value === "completed") return t.status === "completed" || t.status === "delivered";
              return t.status === f.value;
            }).length;

            return (
              <Button
                key={f.value}
                variant={filter === f.value ? "default" : "outline"}
                size="sm"
                className={cn(
                  "h-8 rounded-full px-3 text-xs",
                  filter !== f.value && "text-muted-foreground"
                )}
                onClick={() => setFilter(f.value)}
              >
                {f.label}
                {count > 0 && (
                  <span className="ml-1.5 rounded-full bg-background/20 px-1.5 text-[10px] font-semibold">
                    {count}
                  </span>
                )}
              </Button>
            );
          })}
        </div>
      )}

      {trips.length === 0 && (
        <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed py-16 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-muted">
            <HistoryIcon className="h-6 w-6 text-muted-foreground" strokeWidth={1.5} />
          </div>
          <div>
            <p className="text-sm font-medium">No transport history</p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Completed, failed, and cancelled transports will show up here.
            </p>
          </div>
        </div>
      )}

      {trips.length > 0 && filtered.length === 0 && (
        <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed py-12 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted">
            <Search className="h-5 w-5 text-muted-foreground" />
          </div>
          <div>
            <p className="text-sm font-medium">No matching transports</p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Try a different search or filter.
            </p>
          </div>
        </div>
      )}

      {filtered.length > 0 && (
        <div className="space-y-3">
          {filtered.map((trip) => (
            <RiderTripCard key={trip.id} trip={trip} />
          ))}
        </div>
      )}
    </div>
  )
}