import * as React from "react"
import { useNavigate, useParams } from "react-router-dom"
import { ArrowLeft, CalendarClock, Church, Loader2, MapPin } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import EmptyState from "@/components/EmptyState"
import { getChapelSchedules } from "@/services/chapel.service"
import type { Chapel, ChapelSchedule } from "@/types/chapel.type"
import { extractApiError } from "@/lib/apiError"
import { format } from "date-fns"

const formatDate = (value: string | null) => {
  if (!value) return "—"
  try {
    return format(new Date(value), "MMM dd, yyyy")
  } catch {
    return value
  }
}

const formatTime = (value: string | null) => {
  if (!value) return "—"
  try {
    const [hours, minutes] = value.split(":")
    const date = new Date()
    date.setHours(parseInt(hours), parseInt(minutes))
    return date.toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    })
  } catch {
    return value
  }
}

const getStatusBadge = (status: string) => {
  const styles: Record<string, string> = {
    ongoing: "bg-blue-50 text-blue-700 border-blue-200",
    completed: "bg-emerald-50 text-emerald-700 border-emerald-200",
    pending: "bg-amber-50 text-amber-700 border-amber-200",
  }
  return (
    <Badge
      variant="outline"
      className={styles[status] || "border-gray-200 bg-gray-50 text-gray-700"}
    >
      {status.charAt(0).toUpperCase() + status.slice(1)}
    </Badge>
  )
}

const ChapelSchedulesPage = () => {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [chapel, setChapel] = React.useState<Chapel | null>(null)
  const [schedules, setSchedules] = React.useState<ChapelSchedule[]>([])
  const [loading, setLoading] = React.useState(true)
  const [error, setError] = React.useState<string | null>(null)

  React.useEffect(() => {
    const fetchData = async () => {
      if (!id) return
      setLoading(true)
      setError(null)
      try {
        const response = await getChapelSchedules(id)
        setChapel(response.data.chapel)
        setSchedules(response.data.schedules ?? [])
      } catch (err) {
        setError(extractApiError(err, "Failed to load chapel schedules."))
      } finally {
        setLoading(false)
      }
    }
    void fetchData()
  }, [id])

  const goBack = () => {
    const basePath = window.location.pathname.startsWith("/frontdesk")
      ? "/frontdesk/chapels"
      : "/admin/chapels"
    navigate(basePath)
  }

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" />
          Loading schedules...
        </div>
      </div>
    )
  }

  if (error || !chapel) {
    return (
      <div className="p-6">
        <EmptyState
          icon={Church}
          title="Couldn't load chapel"
          description={error || "Chapel not found"}
          action={
            <Button variant="outline" onClick={goBack}>
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Chapels
            </Button>
          }
        />
      </div>
    )
  }

  return (
    <div className="flex h-full flex-col gap-6 p-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={goBack}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div className="flex-1">
          <div className="flex items-center gap-2">
            <Church className="h-6 w-6 text-primary" />
            <h1 className="text-2xl font-semibold tracking-tight">
              {chapel.name}
            </h1>
            <Badge
              variant="outline"
              className={
                chapel.status === "available"
                  ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                  : chapel.status === "maintenance"
                    ? "border-amber-200 bg-amber-50 text-amber-700"
                    : "border-red-200 bg-red-50 text-red-700"
              }
            >
              {chapel.status.charAt(0).toUpperCase() + chapel.status.slice(1)}
            </Badge>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">Chapel Schedules</p>
        </div>
      </div>

      {/* Chapel Details */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Chapel Details</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div className="flex items-start gap-2">
            <MapPin className="mt-0.5 h-4 w-4 text-muted-foreground" />
            <div>
              <p className="text-xs font-medium text-muted-foreground">
                Address
              </p>
              <p className="text-sm">{chapel.address}</p>
            </div>
          </div>
          <div>
            <p className="text-xs font-medium text-muted-foreground">Code</p>
            <p className="font-mono text-sm">{chapel.code}</p>
          </div>
          <div>
            <p className="text-xs font-medium text-muted-foreground">Price</p>
            <p className="text-sm font-medium">
              {new Intl.NumberFormat("en-PH", {
                style: "currency",
                currency: "PHP",
              }).format(Number(chapel.price) || 0)}
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Schedules */}
      <Card className="gap-0 overflow-hidden">
        <CardHeader className="flex flex-row items-center justify-between border-b bg-muted/30 py-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <CalendarClock className="h-4 w-4" />
            Schedules
          </CardTitle>
          <Badge variant="secondary">
            {schedules.length}{" "}
            {schedules.length === 1 ? "schedule" : "schedules"}
          </Badge>
        </CardHeader>
        <CardContent className="p-0">
          {schedules.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10 text-center">
              <CalendarClock className="mb-2 h-8 w-8 text-muted-foreground" />
              <p className="text-sm font-medium">No schedules yet</p>
              <p className="text-xs text-muted-foreground">
                This chapel has no wake schedules assigned.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader className="bg-muted/40">
                  <TableRow>
                    <TableHead>Case Number</TableHead>
                    <TableHead>Deceased</TableHead>
                    <TableHead>Wake Start</TableHead>
                    <TableHead>Interment Date</TableHead>
                    <TableHead>Interment Time</TableHead>
                    <TableHead>Interment Place</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {schedules.map((schedule) => (
                    <TableRow key={schedule.id}>
                      <TableCell className="font-medium">
                        {schedule.case_number}
                      </TableCell>
                      <TableCell>
                        {schedule.deceased
                          ? `${schedule.deceased.first_name || ""} ${
                              schedule.deceased.last_name || ""
                            }`.trim() || "—"
                          : "—"}
                      </TableCell>
                      <TableCell>
                        {formatDate(schedule.wake_start_date)}
                      </TableCell>
                      <TableCell>
                        {formatDate(schedule.interment_date)}
                      </TableCell>
                      <TableCell>
                        {formatTime(schedule.interment_time)}
                      </TableCell>
                      <TableCell className="max-w-[200px] truncate">
                        {schedule.interment_place || "—"}
                      </TableCell>
                      <TableCell>{getStatusBadge(schedule.status)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

export default ChapelSchedulesPage
