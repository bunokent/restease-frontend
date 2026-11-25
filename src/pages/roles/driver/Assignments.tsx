import { useEffect, useMemo, useState } from "react"
import { Search, RefreshCw, Truck, CalendarDays, Flame, Archive, Inbox } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent } from "@/components/ui/card"
import { toast } from "sonner"
import { cn } from "@/lib/utils"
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

type DialogType = "complete" | "fail" | "refuse" | "reassign" | null
type Scope = "active" | "history"

const ACTIVE_STATUSES = ["assigned", "picked_up", "in_transit"] as const
const HISTORY_STATUSES = ["completed", "failed", "refused"] as const

const getErrorMessage = (err: unknown, fallback: string) => {
  if (typeof err === "object" && err !== null && "response" in err) {
    const response = (err as { response?: { data?: { message?: string } } }).response
    if (response?.data?.message) return response.data.message
  }
  return fallback
}

/** True when the interment date falls on today's calendar date. */
const isIntermentToday = (intermentDate?: string | null) => {
  if (!intermentDate) return false
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const target = new Date(intermentDate)
  target.setHours(0, 0, 0, 0)
  return today.getTime() === target.getTime()
}

/** True when the scheduled date has passed and the interment is not closed out. */
const isOverdue = (assignment: IntermentAssignment) => {
  if (!assignment.interment_date) return false
  if (["completed", "failed", "refused"].includes(assignment.status)) return false
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const target = new Date(assignment.interment_date)
  target.setHours(0, 0, 0, 0)
  return target.getTime() < today.getTime()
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

  const load = async (currentScope: Scope) => {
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
  }

  useEffect(() => {
    const run = async () => {
      setLoading(true)
      setError(null)
      try {
        const res = await fetchDriverAssignments(scope)
        setAssignments(res ?? [])
      } catch (err) {
        setError(getErrorMessage(err, "Failed to load assignments."))
        setAssignments([])
      } finally {
        setLoading(false)
      }
    }
    run()
  }, [scope])

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase()
    return assignments.filter((a) => {
      if (!term) return true
      const haystack = [
        a.case_number,
        a.deceased_name,
        a.interment_place,
        a.vehicle?.name,
        a.vehicle?.plate_number,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
      return haystack.includes(term)
    })
  }, [assignments, search])

  const activeList = filtered.filter((a) =>
    ACTIVE_STATUSES.includes(a.status as (typeof ACTIVE_STATUSES)[number])
  )
  const historyList = filtered.filter((a) =>
    HISTORY_STATUSES.includes(a.status as (typeof HISTORY_STATUSES)[number])
  )
  const currentList = scope === "active" ? activeList : historyList

  const stats = useMemo(() => {
    const activeCount = activeList.length
    const dueToday = activeList.filter(
      (a) => isIntermentToday(a.interment_date) || isOverdue(a)
    ).length
    const completedToday = historyList.filter(
      (a) => a.status === "completed" && isIntermentToday(a.completed_at ?? undefined)
    ).length
    return { activeCount, dueToday, completedToday }
  }, [activeList, historyList])

  const handlePickUp = async (assignment: IntermentAssignment) => {
    try {
      await pickUpInterment(assignment.id)
      await load(scope)
      toast.success("Pick-up confirmed.")
    } catch (err) {
      setError(getErrorMessage(err, "Failed to confirm pick up."))
    }
  }

  const handleStartTransit = async (assignment: IntermentAssignment) => {
    try {
      await startTransitInterment(assignment.id)
      await load(scope)
      toast.success("Transit started.")
    } catch (err) {
      setError(getErrorMessage(err, "Failed to start transit."))
    }
  }

  const handleRefuse = (assignment: IntermentAssignment) => {
    setActiveAssignment(assignment)
    setActiveDialog("refuse")
  }

  const handleReassign = (assignment: IntermentAssignment) => {
    setActiveAssignment(assignment)
    setActiveDialog("reassign")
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

  const openViewDetails = (assignment: IntermentAssignment) => {
    setViewAssignment(assignment)
  }

  if (loading) {
    return (
      <div className="flex h-[calc(100vh-4rem)] items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <Truck className="h-8 w-8 animate-spin text-primary" />
          <p className="text-sm text-muted-foreground">Loading assignments…</p>
        </div>
      </div>
    )
  }

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-6">
      {/* Header */}
      <div className="mb-6 flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10">
            <Truck className="h-5 w-5 text-primary" />
          </div>
          <div>
            <h1 className="text-xl font-semibold">Interment Assignments</h1>
            <p className="text-xs text-muted-foreground">
              Cases assigned to you for interment delivery.
            </p>
          </div>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => void load(scope)}
          className="shrink-0"
        >
          <RefreshCw className="mr-2 h-4 w-4" /> Refresh
        </Button>
      </div>

      {/* Stats strip */}
      <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <StatCard
          label="Active assignments"
          value={stats.activeCount}
          description={
            stats.activeCount > 0 ? "Needs your attention" : "All caught up"
          }
          accent="primary"
        />
        <StatCard
          label="Due today"
          value={stats.dueToday}
          description={
            stats.dueToday > 0
              ? "Interments scheduled for today"
              : "None scheduled"
          }
          accent={stats.dueToday > 0 ? "amber" : "secondary"}
        />
        <StatCard
          label="Completed today"
          value={stats.completedToday}
          description="Finished interments"
          accent="emerald"
        />
      </div>

      {/* Error */}
      {error && (
        <div className="mb-4 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive">
          {error}
        </div>
      )}

      {/* Controls: search + segmented scope toggle */}
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-xs">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            placeholder="Search case, deceased, place…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9"
          />
        </div>
        <div className="inline-flex w-full rounded-lg border bg-muted p-1 sm:w-auto">
          <button
            type="button"
            onClick={() => setScope("active")}
            className={cn(
              "flex-1 rounded-md px-4 py-1.5 text-sm font-medium whitespace-nowrap transition-colors sm:flex-none",
              scope === "active"
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            Active ({activeList.length})
          </button>
          <button
            type="button"
            onClick={() => setScope("history")}
            className={cn(
              "flex-1 rounded-md px-4 py-1.5 text-sm font-medium whitespace-nowrap transition-colors sm:flex-none",
              scope === "history"
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            History ({historyList.length})
          </button>
        </div>
      </div>

      {/* Content */}
      {currentList.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed py-16 text-center sm:py-20">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-muted">
            {scope === "active" ? (
              <Truck className="h-6 w-6 text-muted-foreground" strokeWidth={1.5} />
            ) : (
              <Inbox className="h-6 w-6 text-muted-foreground" strokeWidth={1.5} />
            )}
          </div>
          <div>
            <p className="text-sm font-medium">
              {scope === "active"
                ? search
                  ? "No active assignments match"
                  : "No active assignments"
                : search
                  ? "No history matches"
                  : "No history"}
            </p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {scope === "active"
                ? search
                  ? "Try adjusting your search."
                  : "Interment assignments assigned to you will appear here."
                : search
                  ? "Try adjusting your search."
                  : "Completed, failed, and refused interments will appear here."}
            </p>
          </div>
        </div>
      ) : (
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

interface StatCardProps {
  label: string
  value: number
  description: string
  accent: "primary" | "amber" | "emerald" | "secondary"
}

function StatCard({ label, value, description, accent }: StatCardProps) {
  const accentClasses = {
    primary: "bg-blue-50 border-blue-200 text-blue-700 dark:bg-blue-950 dark:border-blue-900 dark:text-blue-300",
    amber: "bg-amber-50 border-amber-200 text-amber-700 dark:bg-amber-950 dark:border-amber-900 dark:text-amber-300",
    emerald: "bg-emerald-50 border-emerald-200 text-emerald-700 dark:bg-emerald-950 dark:border-emerald-900 dark:text-emerald-300",
    secondary: "bg-muted border-muted text-muted-foreground",
  }[accent]

  const iconMap = {
    primary: <Truck className="h-5 w-5" />,
    amber: <CalendarDays className="h-5 w-5" />,
    emerald: <Flame className="h-5 w-5" />,
    secondary: <Archive className="h-5 w-5" />,
  }[accent]

  return (
    <Card className="border bg-background">
      <CardContent className="p-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
              {label}
            </p>
            <p className="text-2xl font-bold">{value}</p>
          </div>
          <div className={cn("rounded-lg p-2", accentClasses)}>{iconMap}</div>
        </div>
        <p className="mt-2 text-xs text-muted-foreground">{description}</p>
      </CardContent>
    </Card>
  )
}
