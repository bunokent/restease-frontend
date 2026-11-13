import { useCallback, useEffect, useState } from "react"
import {
  Inbox,
  LoaderPinwheel,
  Truck,
  CheckCircle2,
  Search,
} from "lucide-react"
import { IntermentAssignmentCard } from "@/components/interment/IntermentAssignmentCard"
import { CompleteIntermentDialog } from "@/components/interment/CompleteIntermentDialog"
import { RefuseIntermentDialog } from "@/components/interment/RefuseIntermentDialog"
import { ReassignIntermentDialog } from "@/components/interment/ReassignIntermentDialog"
import { ReportIntermentDialog } from "@/components/interment/ReportIntermentDialog"
import {
  fetchDriverAssignments,
  pickUpInterment,
  startTransitInterment,
} from "@/services/case.service"
import type { IntermentAssignment } from "@/types/case.type"
import { IntermentAssignmentDetailsModal } from "@/components/interment/IntermentAssignmentDetailsModal"
import { toast } from "sonner"

type DialogType = "complete" | "fail" | "refuse" | "reassign" | null
type Scope = "active" | "history"

const ACTIVE_STATUSES = ["assigned", "picked_up", "in_transit"] as const
const HISTORY_STATUSES = ["completed", "failed", "refused"] as const

const getErrorMessage = (err: unknown, fallback: string) => {
  if (typeof err === "object" && err !== null && "response" in err) {
    const response = (err as { response?: { data?: { message?: string } } })
      .response
    if (response?.data?.message) return response.data.message
  }
  return fallback
}

export default function DriverAssignments() {
  const [assignments, setAssignments] = useState<IntermentAssignment[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [scope, setScope] = useState<Scope>("active")
  const [search, setSearch] = useState("")

  const [activeAssignment, setActiveAssignment] =
    useState<IntermentAssignment | null>(null)
  const [activeDialog, setActiveDialog] = useState<DialogType>(null)
  const [viewAssignment, setViewAssignment] =
    useState<IntermentAssignment | null>(null)

  const load = useCallback(async (currentScope: Scope) => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetchDriverAssignments(currentScope)
      setAssignments(res ?? [])
    } catch (err) {
      setError(getErrorMessage(err, "Failed to load assignments."))
      setAssignments([])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load(scope)
  }, [load, scope])

  const isIntermentToday = (intermentDate?: string | null) => {
    if (!intermentDate) return false
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const target = new Date(intermentDate)
    target.setHours(0, 0, 0, 0)
    return today.getTime() === target.getTime()
  }

  const guardToday = (assignment: IntermentAssignment) => {
    if (!isIntermentToday(assignment.interment_date)) {
      toast.error("Interment updates are only allowed on the scheduled date.")
      return false
    }
    return true
  }

  const handlePickUp = async (assignment: IntermentAssignment) => {
    if (!guardToday(assignment)) return
    try {
      await pickUpInterment(assignment.id)
      await load(scope)
      toast.success("Pick-up confirmed.")
    } catch (err) {
      setError(getErrorMessage(err, "Failed to confirm pick up."))
    }
  }

  const handleStartTransit = async (assignment: IntermentAssignment) => {
    if (!guardToday(assignment)) return
    try {
      await startTransitInterment(assignment.id)
      await load(scope)
      toast.success("Transit started.")
    } catch (err) {
      setError(getErrorMessage(err, "Failed to start transit."))
    }
  }

  const handleRefuse = async (assignment: IntermentAssignment) => {
    setActiveAssignment(assignment)
    setActiveDialog("refuse")
  }

  const handleReassign = async (assignment: IntermentAssignment) => {
    setActiveAssignment(assignment)
    setActiveDialog("reassign")
  }

  const openComplete = (assignment: IntermentAssignment) => {
    if (!guardToday(assignment)) return
    setActiveAssignment(assignment)
    setActiveDialog("complete")
  }

  const openFail = (assignment: IntermentAssignment) => {
    if (!guardToday(assignment)) return
    setActiveAssignment(assignment)
    setActiveDialog("fail")
  }

  const closeDialog = () => {
    setActiveDialog(null)
    setActiveAssignment(null)
  }

  const openViewDetails = (assignment: IntermentAssignment) => {
    setViewAssignment(assignment)
  }

  const activeAssignments = assignments.filter((a) =>
    ACTIVE_STATUSES.includes(a.status as (typeof ACTIVE_STATUSES)[number])
  )
  const historyAssignments = assignments.filter((a) =>
    HISTORY_STATUSES.includes(a.status as (typeof HISTORY_STATUSES)[number])
  )
  const filteredHistory = historyAssignments.filter((a) => {
    const term = search.toLowerCase()
    return (
      ("deceased_name" in a &&
        typeof a.deceased_name === "string" &&
        a.deceased_name.toLowerCase().includes(term)) ||
      ("destination" in a &&
        typeof a.destination === "string" &&
        a.destination.toLowerCase().includes(term)) ||
      a.id?.toString().includes(term)
    )
  })
  const currentList = scope === "active" ? activeAssignments : filteredHistory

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
          <h1 className="text-lg font-semibold">Interment Assignments</h1>
          <p className="text-xs text-muted-foreground">
            Cases assigned to you for interment delivery.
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
        <div className="mb-4 flex w-full max-w-sm flex-col gap-2 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search by name, destination, or ID..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-10 w-full rounded-md border border-input bg-background pr-3 pl-9 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-teal-500 focus-visible:outline-none"
            />
          </div>
          <button
            type="button"
            className="h-10 rounded-md border border-input bg-secondary px-4 font-medium text-secondary-foreground hover:bg-secondary/80"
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
              {scope === "active" ? "No active assignments" : "No history"}
            </p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {scope === "active"
                ? "Interment assignments assigned to you will appear here."
                : "Completed and failed interments will appear here."}
            </p>
          </div>
        </div>
      )}

      {/* List */}
      {currentList.length > 0 && (
        <div className="space-y-3">
          {currentList.map((assignment) => (
            <IntermentAssignmentCard
              key={assignment.id}
              assignment={assignment}
              onPickUp={handlePickUp}
              onStartTransit={handleStartTransit}
              onComplete={openComplete}
              onFail={openFail}
              onRefuse={handleRefuse}
              onReassign={handleReassign}
              onViewDetails={openViewDetails}
            />
          ))}
        </div>
      )}

      {/* Modals */}
      <CompleteIntermentDialog
        open={activeDialog === "complete"}
        onOpenChange={(o) => !o && closeDialog()}
        assignment={activeAssignment ?? undefined}
        onSuccess={async () => {
          closeDialog()
          await load(scope)
          toast.success("Interment completed.")
        }}
      />

      <ReportIntermentDialog
        open={activeDialog === "fail"}
        onOpenChange={(o) => !o && closeDialog()}
        assignment={activeAssignment ?? null}
        onSuccess={async () => {
          closeDialog()
          await load(scope)
          toast.error("Interment marked as failed.")
        }}
      />

      <RefuseIntermentDialog
        open={activeDialog === "refuse"}
        onOpenChange={(o) => !o && closeDialog()}
        assignment={activeAssignment ?? null}
        onSuccess={async () => {
          closeDialog()
          await load(scope)
          toast.success("Assignment refused.")
        }}
      />

      <ReassignIntermentDialog
        open={activeDialog === "reassign"}
        onOpenChange={(o) => !o && closeDialog()}
        assignment={activeAssignment ?? null}
        onSuccess={async () => {
          closeDialog()
          await load(scope)
          toast.success("Re-assignment requested.")
        }}
      />

      <IntermentAssignmentDetailsModal
        open={!!viewAssignment}
        onOpenChange={(open) => {
          if (!open) setViewAssignment(null)
        }}
        assignment={viewAssignment}
      />
    </div>
  )
}
