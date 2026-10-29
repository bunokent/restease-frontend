import { CalendarClock, Clock, MapPin, Truck, CheckCircle2, XCircle } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import type { IntermentAssignment } from "@/types/case.type"

interface Props {
  assignment: IntermentAssignment
  onPickUp: (assignment: IntermentAssignment) => void
  onStartTransit: (assignment: IntermentAssignment) => void
  onComplete: (assignment: IntermentAssignment) => void
  onFail: (assignment: IntermentAssignment) => void
}

const STATUS_BADGE: Record<
  string,
  { label: string; className: string }
> = {
  assigned: {
    label: "Assigned",
    className: "bg-blue-500/10 text-blue-600 border-blue-500/20",
  },
  picked_up: {
    label: "Picked Up",
    className: "bg-amber-500/10 text-amber-600 border-amber-500/20",
  },
  in_transit: {
    label: "In Transit",
    className: "bg-purple-500/10 text-purple-600 border-purple-500/20",
  },
  completed: {
    label: "Completed",
    className: "bg-emerald-500/10 text-emerald-600 border-emerald-500/20",
  },
  failed: {
    label: "Failed",
    className: "bg-destructive/10 text-destructive border-destructive/20",
  },
}

const formatTime = (value: string | null) => {
  if (!value) return "—"
  return new Date(value).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  })
}

export function IntermentAssignmentCard({
  assignment,
  onPickUp,
  onStartTransit,
  onComplete,
  onFail,
}: Props) {
  const badge = STATUS_BADGE[assignment.status] ?? STATUS_BADGE.assigned

  return (
    <Card className="overflow-hidden">
      <CardContent className="space-y-3 p-4">
        {/* Header row */}
        <div className="flex items-center justify-between">
          <Badge variant="outline" className={badge.className}>
            {badge.label}
          </Badge>
          <span className="text-xs text-muted-foreground">
            #{assignment.id}
          </span>
        </div>

        {/* Case + driver + vehicle */}
        <div className="space-y-2">
          <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
            <MapPin className="h-3.5 w-3.5 shrink-0" />
            <span>
              {assignment.case_number ?? "—"}
            </span>
          </div>
          {assignment.driver && (
            <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
              <Truck className="h-3.5 w-3.5 shrink-0" />
              <span className="font-medium">{assignment.driver.name}</span>
            </div>
          )}
          {assignment.vehicle && (
            <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
              <Clock className="h-3.5 w-3.5 shrink-0" />
              <span>{assignment.vehicle.name}</span>
              <span className="text-xs text-muted-foreground">
                {assignment.vehicle.plate_number}
              </span>
            </div>
          )}
        </div>

        {/* Timeline */}
        <div className="space-y-1 text-xs text-muted-foreground">
          {assignment.assigned_at && (
            <div className="flex items-center gap-1.5">
              <CalendarClock className="h-3 w-3 shrink-0" />
              <span>Assigned {formatTime(assignment.assigned_at)}</span>
            </div>
          )}
          {assignment.picked_up_at && (
            <div className="flex items-center gap-1.5">
              <Truck className="h-3 w-3 shrink-0" />
              <span>Picked up {formatTime(assignment.picked_up_at)}</span>
            </div>
          )}
          {assignment.in_transit_at && (
            <div className="flex items-center gap-1.5">
              <Clock className="h-3 w-3 shrink-0" />
              <span>In transit {formatTime(assignment.in_transit_at)}</span>
            </div>
          )}
          {assignment.completed_at && (
            <div className="flex items-center gap-1.5">
              <CheckCircle2 className="h-3 w-3 shrink-0 text-emerald-600" />
              <span className="text-emerald-600">
                Completed {formatTime(assignment.completed_at)}
              </span>
            </div>
          )}
        </div>

        {/* Actions per status */}
        <div className="flex flex-wrap gap-2 pt-1">
          {assignment.status === "assigned" && (
            <Button size="sm" className="flex-1" onClick={() => onPickUp(assignment)}>
              <Truck className="mr-1.5 h-4 w-4" />
              Confirm Pick Up
            </Button>
          )}
          {assignment.status === "picked_up" && (
            <Button size="sm" className="flex-1" onClick={() => onStartTransit(assignment)}>
              Start Transit
            </Button>
          )}
          {assignment.status === "in_transit" && (
            <>
              <Button
                size="sm"
                className="flex-1"
                onClick={() => onComplete(assignment)}
              >
                Complete Interment
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => onFail(assignment)}
              >
                Report Failure
              </Button>
            </>
          )}
          {assignment.status === "completed" && (
            <p className="text-xs text-emerald-600 dark:text-emerald-400 font-medium">
              ✓ Interment completed
            </p>
          )}
          {assignment.status === "failed" && assignment.failure_reason && (
            <p className="text-xs text-destructive">{assignment.failure_reason}</p>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
