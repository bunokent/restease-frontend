import * as React from "react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { type IntermentAssignment } from "@/types/case.type"
import { CalendarDays, Clock, MapPin, Flame, Archive } from "lucide-react"

const formatDate = (value?: string | null) => {
  if (!value) return "—"
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  })
}

const formatTime = (value?: string | null) => {
  if (!value) return "—"
  const match = /^\s*(\d{1,2}):(\d{2})\s*(AM|PM)?\s*$/i.exec(value)
  if (!match) return value

  const meridiem = match[3]?.toUpperCase()
  let hours = Number(match[1])
  const minutes = match[2]

  if (meridiem === "PM" && hours < 12) hours += 12
  if (meridiem === "AM" && hours === 12) hours = 0

  const display = hours % 12 === 0 ? 12 : hours % 12
  const suffix = meridiem ?? (hours >= 12 ? "PM" : "AM")
  return `${display}:${minutes} ${suffix}`
}

const formatDateTime = (value?: string | null) => {
  if (!value) return "—"
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  })
}

const DetailRow = ({
  label,
  value,
  icon: Icon,
}: {
  label: string
  value: React.ReactNode
  icon?: React.ElementType
}) => (
  <div className="flex items-start gap-2 sm:gap-3">
    {Icon && <Icon className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />}
    <div className="flex min-w-0 flex-1 flex-col gap-0.5 sm:flex-row sm:items-center sm:gap-3">
      <span className="shrink-0 text-xs font-medium tracking-wider text-muted-foreground uppercase">
        {label}
      </span>
      <span className="min-w-0 text-sm break-words text-foreground">
        {value}
      </span>
    </div>
  </div>
)

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  assignment: IntermentAssignment | null
}

export function IntermentAssignmentDetailsModal({
  open,
  onOpenChange,
  assignment,
}: Props) {
  if (!assignment) return null

  const IntermentIcon =
    assignment.interment_type === "cremation" ? Flame : Archive

  const hasCompletionInfo = Boolean(
    assignment.completion_notes ||
    assignment.completion_photo_url ||
    assignment.failure_reason
  )

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] w-[calc(100vw-2rem)] overflow-y-auto p-4 sm:max-w-[720px] sm:p-6">
        <DialogHeader>
          <DialogTitle className="text-lg sm:text-xl">
            Interment Assignment Details
          </DialogTitle>
          <DialogDescription className="break-words">
            Case{" "}
            <span className="font-mono">{assignment.case_number ?? "—"}</span>
          </DialogDescription>
        </DialogHeader>

        <div className="grid grid-cols-1 gap-4 py-3 sm:grid-cols-2">
          {/* Case & Interment */}
          <Card>
            <CardContent className="space-y-3 p-3 sm:p-4">
              <DetailRow
                label="Case number"
                value={assignment.case_number ?? "—"}
              />
              <DetailRow
                label="Status"
                value={
                  <Badge variant="outline" className="capitalize">
                    {assignment.status.replace(/_/g, " ")}
                  </Badge>
                }
              />
              <DetailRow
                label="Interment type"
                icon={IntermentIcon}
                value={
                  assignment.interment_type
                    ? assignment.interment_type.charAt(0).toUpperCase() +
                      assignment.interment_type.slice(1)
                    : "—"
                }
              />
              <DetailRow
                label="Interment date"
                icon={CalendarDays}
                value={formatDate(assignment.interment_date)}
              />
              <DetailRow
                label="Interment time"
                icon={Clock}
                value={formatTime(assignment.interment_time)}
              />
              <DetailRow
                label="Interment place"
                icon={MapPin}
                value={assignment.interment_place ?? "—"}
              />
              {assignment.chapel && (
                <DetailRow
                  label="Chapel"
                  value={`${assignment.chapel.name} (${assignment.chapel.code})`}
                />
              )}
            </CardContent>
          </Card>

          {/* Timestamps */}
          <Card className="sm:col-span-2">
            <CardHeader className="p-3 sm:p-4">
              <CardTitle className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                Timeline
              </CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-1 gap-3 p-3 sm:grid-cols-2 sm:p-4">
              {assignment.assigned_at && (
                <DetailRow
                  label="Assigned at"
                  value={formatDateTime(assignment.assigned_at)}
                />
              )}
              {assignment.picked_up_at && (
                <DetailRow
                  label="Picked up at"
                  value={formatDateTime(assignment.picked_up_at)}
                />
              )}
              {assignment.in_transit_at && (
                <DetailRow
                  label="In transit at"
                  value={formatDateTime(assignment.in_transit_at)}
                />
              )}
              {assignment.completed_at && (
                <DetailRow
                  label="Completed at"
                  value={formatDateTime(assignment.completed_at)}
                />
              )}
            </CardContent>
          </Card>

          {/* Completion / Failure */}
          {hasCompletionInfo && (
            <Card className="sm:col-span-2">
              <CardHeader className="p-3 sm:p-4">
                <CardTitle className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                  {assignment.status === "completed" ? "Completion" : "Failure"}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 p-3 sm:p-4">
                {assignment.completion_notes && (
                  <DetailRow
                    label="Notes"
                    value={assignment.completion_notes}
                  />
                )}
                {assignment.completion_photo_url && (
                  <div className="space-y-2">
                    <span className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
                      Completion photo
                    </span>
                    <img
                      src={assignment.completion_photo_url}
                      alt="Completion photo"
                      className="max-h-[300px] w-full rounded-md border border-muted object-contain shadow-sm"
                    />
                  </div>
                )}
                {assignment.failure_reason && (
                  <div className="rounded-lg border border-destructive/30 bg-destructive/10 p-3">
                    <DetailRow
                      label="Failure reason"
                      value={assignment.failure_reason}
                    />
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </div>

        <DialogFooter className="flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button
            type="button"
            variant="outline"
            className="w-full sm:w-auto"
            onClick={() => onOpenChange(false)}
          >
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
