import { useEffect, useState } from "react"
import { useNavigate } from "react-router-dom"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  CheckCircle2,
  XCircle,
  ArrowLeft,
  Search,
  MapPin,
  Calendar,
  LoaderPinwheel,
  History as HistoryIcon,
} from "lucide-react"
import { fetchDriverAssignments } from "@/services/case.service"
import type { IntermentAssignment } from "@/types/case.type"
import { toast } from "sonner"
import { cn } from "@/lib/utils"

const History = () => {
  const navigate = useNavigate()
  const [history, setHistory] = useState<IntermentAssignment[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState("")

  useEffect(() => {
    async function loadHistory() {
      try {
        setLoading(true)
        const res = await fetchDriverAssignments("history")
        setHistory(res ?? [])
      } catch (err: any) {
        toast.error(err?.response?.data?.message ?? "Failed to load history.")
      } finally {
        setLoading(false)
      }
    }
    loadHistory()
  }, [])

  const filteredHistory = history.filter((item: IntermentAssignment) => {
    const term = search.toLowerCase()
    return (
      item.case_number?.toLowerCase().includes(term) ||
      item.interment_place?.toLowerCase().includes(term) ||
      item.id?.toString().includes(term) ||
      item.failure_reason?.toLowerCase().includes(term) ||
      item.vehicle?.plate_number?.toLowerCase().includes(term) ||
      item.vehicle?.name?.toLowerCase().includes(term)
    )
  })

  return (
    <div className="mx-auto max-w-5xl space-y-6 p-5">
      <div className="flex items-center gap-4">
        <Button
          variant="outline"
          size="icon"
          onClick={() => navigate("/driver")}
        >
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Trip History</h1>
          <p className="text-sm text-muted-foreground">
            View all your past completed and failed assignments.
          </p>
        </div>
      </div>

      <div className="relative w-full max-w-md">
        <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <input
          type="text"
          placeholder="Search by case number, location, ID, reason, or vehicle..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="h-10 w-full rounded-md border border-input bg-background pr-4 pl-9 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-teal-500 focus-visible:outline-none"
        />
      </div>

      {loading ? (
        <div className="flex h-64 items-center justify-center">
          <LoaderPinwheel className="h-8 w-8 animate-spin text-teal-500" />
        </div>
      ) : filteredHistory.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-20 text-center">
            <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-muted">
              <HistoryIcon className="h-8 w-8 text-muted-foreground/50" />
            </div>
            <p className="text-lg font-medium">No history found</p>
            <p className="text-sm text-muted-foreground">
              {search
                ? `No results match "${search}"`
                : "You haven't completed any trips yet."}
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {filteredHistory.map((item: IntermentAssignment) => {
            const isCompleted = item.status === "completed"
            const isFailed = item.status === "failed"
            const isRefused = item.status === "refused"
            const dateStr = item.completed_at || item.updated_at

            return (
              <Card
                key={item.id}
                className="group overflow-hidden transition-all hover:shadow-md"
              >
                <div
                  className={cn(
                    "h-1 w-full",
                    isCompleted
                      ? "bg-emerald-500"
                      : isFailed || isRefused
                        ? "bg-rose-500"
                        : "bg-muted"
                  )}
                />
                <CardContent className="space-y-4 p-5">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <div
                        className={cn(
                          "flex h-10 w-10 items-center justify-center rounded-full",
                          isCompleted
                            ? "bg-emerald-500/10 text-emerald-500"
                            : "bg-rose-500/10 text-rose-500"
                        )}
                      >
                        {isCompleted ? (
                          <CheckCircle2 className="h-5 w-5" />
                        ) : (
                          <XCircle className="h-5 w-5" />
                        )}
                      </div>
                      <div>
                        <p className="truncate text-sm font-semibold">
                          {item.case_number || "Interment Trip"}
                        </p>
                        <p className="font-mono text-xs text-muted-foreground">
                          ID: {item.id}
                        </p>
                      </div>
                    </div>
                    <Badge
                      variant="outline"
                      className={cn(
                        isCompleted
                          ? "border-emerald-500/30 bg-emerald-500/5 text-emerald-600"
                          : "border-rose-500/30 bg-rose-500/5 text-rose-600"
                      )}
                    >
                      {isCompleted
                        ? "Completed"
                        : isRefused
                          ? "Refused"
                          : "Failed"}
                    </Badge>
                  </div>

                  <div className="space-y-2 text-sm">
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <MapPin className="h-4 w-4 shrink-0" />
                      <span className="truncate">
                        {item.interment_place || "No destination recorded"}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <Calendar className="h-4 w-4 shrink-0" />
                      <span>
                        {dateStr
                          ? new Date(dateStr).toLocaleString()
                          : "Date unknown"}
                      </span>
                    </div>
                  </div>

                  {(isFailed || isRefused) && item.failure_reason && (
                    <div className="rounded-md bg-rose-500/10 p-3 text-xs text-rose-600">
                      <p className="mb-1 font-semibold">
                        {isRefused
                          ? "Reason for refusal:"
                          : "Reason for failure:"}
                      </p>
                      <p>{item.failure_reason}</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}

export default History
