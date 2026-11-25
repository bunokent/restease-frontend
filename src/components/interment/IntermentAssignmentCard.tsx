import {
  Calendar,
  CalendarClock,
  CalendarDays,
  MapPin,
  Truck,
  Clock,
  CheckCircle2,
  ChevronRight,
  X,
  RefreshCw,
  Flame,
  Archive,
  AlertTriangle,
} from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import type { IntermentAssignment } from "@/types/case.type"

interface Props {
  assignment: IntermentAssignment
  onPickUp: (assignment: IntermentAssignment) => void
  onStartTransit: (assignment: IntermentAssignment) => void
  onComplete: (assignment: IntermentAssignment) => void
  onFail: (assignment: IntermentAssignment) => void
  onRefuse: (assignment: IntermentAssignment) => void
  onReassign: (assignment: IntermentAssignment) => void
  onViewDetails: (assignment: IntermentAssignment) => void
}

const STATUS_BADGE: Record<string, { label: string; className: string }> = {
  assigned: {
    label: "Assigned",
    className: "bg-blue-50 border-blue-200 text-blue-700 dark:bg-blue-950 dark:border-blue-900 dark:text-blue-300",
  },
  picked_up: {
    label: "Picked Up",
    className: "bg-amber-50 border-amber-200 text-amber-700 dark:bg-amber-950 dark:border-amber-900 dark:text-amber-300",
  },
  in_transit: {
    label: "In Transit",
    className: "bg-purple-50 border-purple-200 text-purple-700 dark:bg-purple-950 dark:border-purple-900 dark:text-purple-300",
  },
  completed: {
    label: "Completed",
    className: "bg-emerald-50 border-emerald-200 text-emerald-700 dark:bg-emerald-950 dark:border-emerald-900 dark:text-emerald-300",
  },
  failed: {
    label: "Failed",
    className: "bg-destructive/10 border-destructive/20 text-destructive",
  },
  refused: {
    label: "Refused",
    className: "bg-rose-50 border-rose-200 text-rose-700 dark:bg-rose-950 dark:border-rose-900 dark:text-rose-300",
  },
}

const INTERMENT_TYPE_ICON: Record<string, { icon: React.ElementType; label: string }> = {
  burial: { icon: Archive, label: "Burial" },
  cremation: { icon: Flame, label: "Cremation" },
}

const formatTime = (value: string | null) => {
  if (!value) return "—"
  return new Date(value).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  })
}

const formatDateOnly = (value: string | null) => {
  if (!value) return "—"
  return new Date(value).toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  })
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

// Steps in the interment workflow.
const WORKFLOW_STEPS = [
  { key: "assigned", label: "Assigned", icon: CalendarClock },
  { key: "picked_up", label: "Picked Up", icon: Truck },
  { key: "in_transit", label: "In Transit", icon: Clock },
  { key: "completed", label: "Completed", icon: CheckCircle2 },
] as const

const stepOrder: Record<string, number> = {
  assigned: 0,
  picked_up: 1,
  in_transit: 2,
  completed: 3,
}

export function IntermentAssignmentCard({
  assignment,
  onPickUp,
  onStartTransit,
  onComplete,
  onFail,
  onRefuse,
  onReassign,
  onViewDetails,
}: Props) {
  const badge = STATUS_BADGE[assignment.status] ?? STATUS_BADGE.assigned
  const today = isIntermentToday(assignment.interment_date)
  const overdue = isOverdue(assignment)
  const canUpdate = today && !overdue && !["completed", "failed", "refused"].includes(assignment.status)

  const currentStepIndex = stepOrder[assignment.status] ?? 0

  const typeInfo =
    assignment.interment_type && INTERMENT_TYPE_ICON[assignment.interment_type]
      ? INTERMENT_TYPE_ICON[assignment.interment_type]
      : { icon: Archive, label: "—" }

  return (
    <Card
      className={`cursor-pointer overflow-hidden transition-colors hover:border-primary/50 ${
        today ? "border-amber-200 dark:border-amber-900" : "border-border"
      } ${overdue ? "border-destructive/30 bg-destructive/5" : ""}`}
      onClick={() => onViewDetails(assignment)}
    >
      <CardContent className="space-y-3 p-4">
        {/* Header row: status + today/overdue flags */}
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2">
          <div className="flex items-center gap-2">
            <Badge variant="outline" className={badge.className}>
              {badge.label}
            </Badge>
            {today && (
              <Badge
                variant="outline"
                className="bg-amber-50 border-amber-200 text-amber-700 text-xs dark:bg-amber-950 dark:border-amber-900 dark:text-amber-300"
              >
                <Calendar className="mr-1.5 h-3 w-3 shrink-0" />
                Today
              </Badge>
            )}
            {overdue && (
              <Badge variant="outline" className="bg-destructive/10 border-destructive/20 text-destructive text-xs">
                <AlertTriangle className="mr-1.5 h-3 w-3 shrink-0" />
                Overdue
              </Badge>
            )}
          </div>
          <div className="flex items-center gap-2 text-xs">
            <span className="text-muted-foreground font-mono">#{String(assignment.id).slice(-6)}</span>
            <ChevronRight className="h-3 w-3 text-muted-foreground" />
          </div>
        </div>

        {/* Who: deceased name + case number */}
        <div className="space-y-1">
          <p className="text-lg font-semibold text-foreground truncate">
            {assignment.deceased_name ?? "Deceased name not available"}
          </p>
          <p className="text-xs font-mono text-muted-foreground truncate">
            Case {assignment.case_number ?? "—"}
          </p>
        </div>

        {/* Key details row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
          <DetailChip icon={CalendarDays} label="Date" value={formatDateOnly(assignment.interment_date)} />
          <DetailChip icon={Clock} label="Time" value={assignment.interment_time ?? "—"} />
          <DetailChip icon={MapPin} label="Place" value={assignment.interment_place ?? "—"} />
          <DetailChip
            icon={typeInfo.icon}
            label="Type"
            value={typeInfo.label}
          />
        </div>

        {/* Chapel + vehicle + driver */}
        <div className="space-y-2">
          {assignment.chapel && (
            <DetailRow label="Chapel" value={`${assignment.chapel.name} (${assignment.chapel.code})`} icon={MapPin} />
          )}
          <DetailRow
            label="Vehicle"
            value={assignment.vehicle?.name ?? "Not assigned"}
            sub={assignment.vehicle?.plate_number ? `Plate: ${assignment.vehicle.plate_number}` : null}
            icon={Truck}
          />
          <DetailRow
            label="Driver"
            value={assignment.driver?.name ?? "—"}
            sub={assignment.driver?.contact_number ? `Contact: ${assignment.driver.contact_number}` : null}
            icon={Truck}
          />
        </div>

        <Separator />

        {/* Progress timeline */}
        <div className="space-y-1">
          <p className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
            Progress
          </p>
          <div className="flex items-center gap-1">
            {WORKFLOW_STEPS.map((step, idx) => {
              const done = idx < currentStepIndex
              const current = idx === currentStepIndex
              const completedAt =
                step.key === "assigned" ? assignment.assigned_at :
                step.key === "picked_up" ? assignment.picked_up_at :
                step.key === "in_transit" ? assignment.in_transit_at :
                assignment.completed_at
              return (
                <div
                  key={step.key}
                  className="flex flex-col items-center gap-1 relative"
                >
                  <div
                    className={`w-7 h-7 rounded-full flex items-center justify-center border shrink-0 transition-colors ${
                      done
                        ? "bg-emerald-600 border-emerald-600"
                        : current
                          ? "bg-primary border-primary"
                          : "border-muted bg-background"
                    }`}
                  >
                    {done ? (
                      <CheckCircle2 className="h-3 w-3 text-white" />
                    ) : current ? (
                      <step.icon className="h-3 w-3 text-primary" />
                    ) : (
                      <step.icon className="h-3 w-3 text-muted-foreground" />
                    )}
                  </div>
                  {idx < WORKFLOW_STEPS.length - 1 && (
                    <div
                      className={`h-px w-2 shrink-0 ${
                        done ? "bg-emerald-600" : current ? "bg-primary" : "bg-muted/30"
                      }`}
                    />
                  )}
                  <span className={`text-[10px] leading-none ${
                    done
                      ? "text-emerald-600 font-medium"
                      : current
                        ? "text-primary font-medium"
                        : "text-muted-foreground"
                  }`}>
                    {step.label}
                  </span>
                  {completedAt && done && (
                    <span className="text-[10px] text-muted-foreground">
                      {formatTime(completedAt)}
                    </span>
                  )}
                </div>
              )
            })}
          </div>
        </div>

        {/* Actions per status */}
        <div className="flex flex-wrap gap-2 pt-1">
          {assignment.status === "assigned" && (
            <>
              <Button
                size="sm"
                className="flex-1"
                disabled={!canUpdate}
                onClick={(e) => {
                  e.stopPropagation()
                  onPickUp(assignment)
                }}
              >
                <Truck className="mr-1.5 h-4 w-4" />
                Confirm Pick Up
              </Button>
              <Button
                size="sm"
                variant="destructive"
                className="flex-1"
                onClick={(e) => {
                  e.stopPropagation()
                  onRefuse(assignment)
                }}
              >
                <X className="mr-1.5 h-4 w-4" />
                Refuse
              </Button>
              <Button
                size="sm"
                variant="outline"
                className="flex-1"
                onClick={(e) => {
                  e.stopPropagation()
                  onReassign(assignment)
                }}
              >
                <RefreshCw className="mr-1.5 h-4 w-4" />
                Re-assign
              </Button>
            </>
          )}
          {assignment.status === "picked_up" && (
            <Button
              size="sm"
              className="flex-1"
              disabled={!canUpdate}
              onClick={(e) => {
                e.stopPropagation()
                onStartTransit(assignment)
              }}
            >
              <Clock className="mr-1.5 h-4 w-4" />
              Start Transit
            </Button>
          )}
          {assignment.status === "in_transit" && (
            <>
              <Button
                size="sm"
                className="flex-1"
                disabled={!canUpdate}
                onClick={(e) => {
                  e.stopPropagation()
                  onComplete(assignment)
                }}
              >
                <CheckCircle2 className="mr-1.5 h-4 w-4" />
                Complete Interment
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={!canUpdate}
                onClick={(e) => {
                  e.stopPropagation()
                  onFail(assignment)
                }}
              >
                <AlertTriangle className="mr-1.5 h-4 w-4" />
                Report Failure
              </Button>
            </>
          )}
          {assignment.status === "completed" && (
            <p className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
              ✓ Interment completed
            </p>
          )}
          {assignment.status === "failed" && assignment.failure_reason && (
            <p className="text-xs text-destructive">
              {assignment.failure_reason}
            </p>
          )}
          {!canUpdate &&
            assignment.interment_date &&
            !["completed", "failed", "refused"].includes(assignment.status) && (
            <p className="text-xs text-muted-foreground">
              Updates only allowed on scheduled date:{" "}
              <span className="font-medium">{formatDateOnly(assignment.interment_date)}</span>
            </p>
          )}
        </div>
      </CardContent>
    </Card>
  )
}

interface DetailChipProps {
  icon: React.ElementType
  label: string
  value: string
}

function DetailChip({ icon: Icon, label, value }: DetailChipProps) {
  return (
    <div className="flex flex-col gap-0.5">
      <span className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
        {label}
      </span>
      <div className="flex items-center gap-1.5">
        <Icon className="h-3 w-3 shrink-0 text-muted-foreground" />
        <span className="text-sm text-foreground truncate">{value}</span>
      </div>
    </div>
  )
}

interface DetailRowProps {
  label: string
  value: string
  sub?: string | null
  icon?: React.ElementType
}

function DetailRow({ label, value, sub, icon: Icon }: DetailRowProps) {
  return (
    <div className="flex items-start gap-3">
      {Icon && <Icon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground" />}
      <div className="flex min-w-0 flex-col gap-0">
        <span className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
          {label}
        </span>
        <span className="text-sm text-foreground truncate">{value}</span>
        {sub && <span className="text-xs text-muted-foreground truncate">{sub}</span>}
      </div>
    </div>
  )
}
