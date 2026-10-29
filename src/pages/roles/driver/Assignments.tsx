import { useEffect, useState } from "react"
import { Inbox, LoaderPinwheel, MapPin, Truck, Clock, CheckCircle2 } from "lucide-react"
import { useAuth } from "@/contexts/AuthContext"
import { IntermentAssignmentCard } from "@/components/interment/IntermentAssignmentCard"
import { CompleteIntermentDialog } from "@/components/interment/CompleteIntermentDialog"
import { ReportIntermentDialog } from "@/components/interment/ReportIntermentDialog"
import {
  fetchDriverAssignments,
  pickUpInterment,
  startTransitInterment,
  completeInterment,
} from "@/services/case.service"
import type { IntermentAssignment } from "@/types/case.type"
import { toast } from "sonner"

type DialogType = "complete" | "fail" | null

export default function DriverAssignments() {
  const { user } = useAuth()

  const [assignments, setAssignments] = useState<IntermentAssignment[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [scope, setScope] = useState<"active" | "history">("active")

  const [activeAssignment, setActiveAssignment] = useState<IntermentAssignment | null>(null)
  const [activeDialog, setActiveDialog] = useState<DialogType>(null)

  const load = async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetchDriverAssignments(scope)
      setAssignments(res ?? [])
    } catch (err: any) {
      setError(err?.response?.data?.message ?? "Failed to load assignments.")
      setAssignments([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [scope])

  const handlePickUp = async (assignment: IntermentAssignment) => {
    try {
      await pickUpInterment(assignment.id)
      await load()
      toast.success("Pick-up confirmed.")
    } catch (err: any) {
      setError(err?.response?.data?.message ?? "Failed to confirm pick up.")
    }
  }

  const handleStartTransit = async (assignment: IntermentAssignment) => {
    try {
      await startTransitInterment(assignment.id)
      await load()
      toast.success("Transit started.")
    } catch (err: any) {
      setError(err?.response?.data?.message ?? "Failed to start transit.")
    }
  }

  const openComplete = (assignment: IntermentAssignment) => {
    setActiveAssignment(assignment)
    setActiveDialog("complete")
  }

  const openFail = (assignment: IntermentAssignment) => {
    setActiveAssignment(assignment)
    setActiveDialog("fail")
  }

  const closeDialog = () => {
    setActiveDialog(null)
    setActiveAssignment(null)
  }

  const handleComplete = async () => {
    if (!activeAssignment) return
    try {
      await completeInterment(activeAssignment.id, {
        completion_notes: undefined,
      })
      closeDialog()
      await load()
      toast.success("Interment completed.")
    } catch (err: any) {
      setError(err?.response?.data?.message ?? "Failed to complete interment.")
    }
  }

  const activeAssignments = assignments.filter(
    (a) => a.status === "assigned" || a.status === "picked_up" || a.status === "in_transit"
  )
  const historyAssignments = assignments.filter(
    (a) => a.status === "completed" || a.status === "failed"
  )
  const currentList = scope === "active" ? activeAssignments : historyAssignments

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
      <div className="flex gap-2 mb-4">
        <button
          onClick={() => setScope("active")}
          className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
            scope === "active"
              ? "bg-primary text-white"
              : "bg-muted text-muted-foreground hover:bg-muted/80"
          }`}
        >
          Active
        </button>
        <button
          onClick={() => setScope("history")}
          className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
            scope === "history"
              ? "bg-primary text-white"
              : "bg-muted text-muted-foreground hover:bg-muted/80"
          }`}
        >
          History
        </button>
      </div>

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
          await load()
          toast.success("Interment completed.")
        }}
      />

      <ReportIntermentDialog
        open={activeDialog === "fail"}
        onOpenChange={(o) => !o && closeDialog()}
        assignment={activeAssignment ?? null}
        onSuccess={async () => {
          closeDialog()
          await load()
          toast.error("Interment marked as failed.")
        }}
      />
    </div>
  )
}
