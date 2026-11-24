import * as React from "react"
import { useNavigate, useParams, Link } from "react-router-dom"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Separator } from "@/components/ui/separator"
import {
  Archive,
  ArrowLeft,
  Box,
  CalendarDays,
  ChevronDown,
  ChevronUp,
  Church,
  Clock,
  Flame,
  HeartHandshake,
  Image,
  Inbox,
  Loader2,
  Mail,
  MapPin,
  Package,
  Pencil,
  Phone,
  RefreshCw,
  User,
  Users,
  Wrench,
} from "lucide-react"
import EmptyState from "@/components/EmptyState"
import EditDeceasedProfileDialog from "@/components/case/EditDeceasedProfileDialog"
import EditInternmentDialog from "@/components/case/EditInternmentDialog"
import FuneralCaseEquipment from "@/components/case/FuneralCaseEquipment"
import { AssignIntermentDialog } from "@/components/case/AssignIntermentDialog"
import {
  useCanAssignInterment,
  useCanEditCase,
  useCanRecordEquipment,
  useWakeBasePath,
} from "@/lib/wakeRoutes"
import type { FuneralCase } from "@/types/case.type"
import { fetchFuneralCase } from "@/services/case.service"
import { extractApiError } from "@/lib/apiError"
import { cn } from "@/lib/utils"
import { formatPersonName } from "@/lib/name_formatter"
import { Truck } from "lucide-react"
import { toast } from "sonner"

/* ============================================================
 * HELPERS
 * ============================================================ */

const capitalize = (value?: string | null) =>
  value ? value.charAt(0).toUpperCase() + value.slice(1) : "—"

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

  // The API returns `02:30 PM`; without an explicit suffix assume 24-hour.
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

const formatCurrency = (v?: number | string | null) => {
  if (v === null || v === undefined || v === "") return "—"
  const n = typeof v === "string" ? Number(v.replace(/,/g, "")) : v
  if (isNaN(n)) return String(v)
  return new Intl.NumberFormat("en-PH", {
    style: "currency",
    currency: "PHP",
    minimumFractionDigits: 2,
  }).format(n)
}

/** Parse an API price (e.g. "20,000.00") into a number. */
const toMoney = (v?: number | string | null): number => {
  if (v === null || v === undefined || v === "") return 0
  const n = typeof v === "string" ? Number(String(v).replace(/,/g, "")) : v
  return isNaN(n) ? 0 : n
}

const getInitials = (first?: string | null, last?: string | null) =>
  `${(first || "").trim().charAt(0)}${(last || "").trim().charAt(0)}`.toUpperCase() ||
  "?"

const statusVariant = (
  status?: string
): "default" | "secondary" | "destructive" | "outline" => {
  switch ((status || "").toLowerCase()) {
    case "completed":
      return "default"
    case "ongoing":
      return "secondary"
    case "pending":
      return "outline"
    default:
      return "destructive"
  }
}

const statusDot = (status?: string) => {
  switch ((status || "").toLowerCase()) {
    case "completed":
      return "bg-emerald-500"
    case "ongoing":
      return "bg-blue-500"
    case "pending":
      return "bg-amber-500"
    default:
      return "bg-muted-foreground"
  }
}

/* ============================================================
 * PRESENTATIONAL BITS
 * ============================================================ */

const Field = ({
  label,
  value,
  icon: Icon,
}: {
  label: string
  value?: React.ReactNode
  icon?: React.ElementType
}) => (
  <div className="space-y-1">
    <p className="flex items-center gap-1.5 text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
      {Icon && <Icon className="h-3 w-3" />}
      {label}
    </p>
    <p className="text-sm break-words text-foreground">
      {value === null || value === undefined || value === "" ? "—" : value}
    </p>
  </div>
)

const SectionTitle = ({
  icon: Icon,
  title,
  action,
}: {
  icon: React.ElementType
  title: string
  action?: React.ReactNode
}) => (
  <div className="flex items-center justify-between gap-3">
    <div className="flex items-center gap-2">
      <span className="flex h-7 w-7 items-center justify-center rounded-md bg-primary/10 text-primary">
        <Icon className="h-3.5 w-3.5" />
      </span>
      <h2 className="text-sm font-semibold tracking-tight">{title}</h2>
    </div>
    {action}
  </div>
)

/* ============================================================
 * PAGE
 * ============================================================ */

const WakeScheduleDetail = () => {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const basePath = useWakeBasePath()
  const canRecord = useCanRecordEquipment()
  const canEdit = useCanEditCase()
  const canAssign = useCanAssignInterment()

  const [funeralCase, setFuneralCase] = React.useState<FuneralCase | null>(null)
  const [loading, setLoading] = React.useState(true)
  const [error, setError] = React.useState<string | null>(null)
  const [showEditProfile, setShowEditProfile] = React.useState(false)
  const [showEditInternment, setShowEditInternment] = React.useState(false)
  const [showAssignInterment, setShowAssignInterment] = React.useState(false)
  const [showCompletionPhoto, setShowCompletionPhoto] = React.useState(false)
  const [showAssignmentHistory, setShowAssignmentHistory] = React.useState(false)

  const load = React.useCallback(async () => {
    if (!id) return
    setLoading(true)
    setError(null)
    try {
      const data = await fetchFuneralCase(id)
      setFuneralCase(data)
    } catch (error) {
      setError(extractApiError(error, "Failed to load this wake schedule."))
    } finally {
      setLoading(false)
    }
  }, [id])


  React.useEffect(() => {
    void load()
  }, [load])

  /* ---------- Loading ---------- */
  if (loading) {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" />
          Loading wake details…
        </div>
      </div>
    )
  }

  /* ---------- Error / not found ---------- */
  if (error || !funeralCase) {
    return (
      <div className="flex h-full items-center justify-center p-6">
        <EmptyState
          icon={Inbox}
          title="Couldn't load this wake schedule"
          description={
            error ??
            "That wake schedule may have been removed, or you may not have access to it."
          }
          action={
            <div className="flex items-center gap-2">
              <Button variant="outline" onClick={() => void load()}>
                <RefreshCw className="h-4 w-4" />
                Try Again
              </Button>
              <Button variant="ghost" onClick={() => navigate(basePath)}>
                <ArrowLeft className="h-4 w-4" />
                Back to Board
              </Button>
            </div>
          }
        />
      </div>
    )
  }

  const profile = funeralCase.deceased_profile
  const client = profile?.client
  const fullName =
    `${profile?.f_name || ""} ${profile?.l_name || ""}`.trim() || "Unnamed"

  const clientPackage = funeralCase.client_package
  const servicePackage = clientPackage?.service_package
  const inclusions = servicePackage?.inclusions ?? []
  const casket = clientPackage?.casket ?? servicePackage?.casket

  // Casket upgrade visibility: included casket vs. upgraded casket.
  const originalCasket = servicePackage?.casket ?? null
  const upgradedCasket = clientPackage?.casket ?? null
  const isCasketUpgraded = Boolean(
    upgradedCasket && originalCasket && upgradedCasket.id !== originalCasket.id
  )

  const newPackageTotal = isCasketUpgraded
    ? toMoney(servicePackage?.price) -
      toMoney(originalCasket?.price) +
      toMoney(upgradedCasket?.price)
    : null

  const IntermentIcon =
    funeralCase.interment_type === "cremation" ? Flame : Archive

  const clientName = client ? formatPersonName(client) || "—" : "—"

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-5 p-6">
      {/* ---------- Back + refresh ---------- */}
      <div className="flex items-center justify-between gap-3">
        <Button
          variant="ghost"
          size="sm"
          className="-ml-2 gap-1.5 text-muted-foreground"
          onClick={() => navigate(basePath)}
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Wake Schedule
        </Button>

        <Button
          variant="outline"
          size="sm"
          onClick={() => void load()}
          disabled={loading}
        >
          <RefreshCw className={cn("h-3.5 w-3.5", loading && "animate-spin")} />
          Refresh
        </Button>
      </div>

      {/* ---------- Hero ---------- */}
      <div className="relative overflow-hidden rounded-2xl border bg-gradient-to-br from-muted/60 via-background to-background p-6 sm:p-7">
        <div
          aria-hidden
          className="pointer-events-none absolute -top-16 -right-16 h-48 w-48 rounded-full bg-primary opacity-20 blur-3xl"
        />

        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-primary/10 text-lg font-semibold text-primary">
              {getInitials(profile?.f_name, profile?.l_name)}
            </div>

            <div className="min-w-0 space-y-1.5">
              <h1 className="truncate text-2xl font-semibold tracking-tight sm:text-3xl">
                {fullName}
              </h1>
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-xs text-muted-foreground">
                  {funeralCase.case_number}
                </span>
              </div>
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <Badge
              variant={statusVariant(funeralCase.status)}
              className="gap-1.5 capitalize"
            >
              <span
                className={cn(
                  "h-1.5 w-1.5 rounded-full",
                  statusDot(funeralCase.status)
                )}
              />
              {funeralCase.status}
            </Badge>
          </div>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        {/* ---------- Main column ---------- */}
        <div className="space-y-5 lg:col-span-2">
          {/* Case & Interment */}
          <Card className="gap-4">
            <CardHeader className="px-5">
              <SectionTitle
                icon={CalendarDays}
                title="Wake & Interment"
                action={
                  <div className="flex items-center gap-2">
                    {/* Interment type pill */}
                    <Badge variant="outline" className="gap-1.5 capitalize">
                      <IntermentIcon className="h-3 w-3" />
                      {funeralCase.interment_type ?? "—"}
                    </Badge>

                    {canEdit && (
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-8 gap-1.5"
                        onClick={() => setShowEditInternment(true)}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Edit
                      </Button>
                    )}
                  </div>
                }
              />
            </CardHeader>
            <CardContent className="px-5">
              <div className="grid grid-cols-2 gap-4 rounded-lg border bg-card p-4 sm:grid-cols-3">
                <Field
                  label="Wake Start Date"
                  value={formatDate(funeralCase.wake_start_date)}
                  icon={CalendarDays}
                />
                <Field
                  label="Address"
                  value={funeralCase.address}
                  icon={MapPin}
                />
                <Field
                  label="Chapel"
                  value={
                    funeralCase.chapel
                      ? `${funeralCase.chapel.name} (${funeralCase.chapel.code})`
                      : "No chapel booked"
                  }
                  icon={Church}
                />
                <Field
                  label="Interment Date"
                  value={formatDate(funeralCase.interment_date)}
                  icon={CalendarDays}
                />
                <Field
                  label="Interment Time"
                  value={formatTime(funeralCase.interment_time)}
                  icon={Clock}
                />
                <Field
                  label="Interment Place"
                  value={funeralCase.interment_place}
                  icon={MapPin}
                />
              </div>
            </CardContent>
          </Card>

          {/* Interment Assignment */}
          <Card>
            <CardHeader>
              <SectionTitle
                icon={Truck}
                title="Interment Assignment"
                action={
                  canAssign ? (
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-8 gap-1.5"
                      onClick={() => setShowAssignInterment(true)}
                      disabled={
                        !!funeralCase.interment_assignment &&
                        ![
                          "assigned",
                          "refused",
                          "failed",
                        ].includes(
                          funeralCase.interment_assignment.status
                        )
                      }
                    >
                      <Truck className="h-3.5 w-3.5" />
                      {funeralCase.interment_assignment &&
                      funeralCase.interment_assignment.status === "assigned"
                        ? "Edit Assignment"
                        : "Assign Driver & Vehicle"}
                    </Button>
                  ) : undefined
                }
              />
            </CardHeader>
            <CardContent className="px-5">
              {funeralCase.interment_assignment &&
              ["assigned", "picked_up", "in_transit", "completed"].includes(
                funeralCase.interment_assignment.status
              ) ? (
                <div className="space-y-3">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="flex items-center gap-2 rounded-lg border bg-muted/40 px-3 py-2">
                      <Truck className="h-4 w-4 shrink-0 text-blue-600" />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">
                          {funeralCase.interment_assignment.driver?.name ??
                            "Driver"}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          Assigned driver
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 rounded-lg border bg-muted/40 px-3 py-2">
                      <MapPin className="h-4 w-4 shrink-0 text-blue-600" />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">
                          {funeralCase.interment_assignment.vehicle?.name ??
                            "Vehicle"}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          Assigned vehicle
                        </p>
                      </div>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4 text-xs">
                    <div className="flex items-center gap-2">
                      <Clock className="h-3 w-3 shrink-0 text-muted-foreground" />
                      <span className="font-medium">
                        Picked up{" "}
                        {funeralCase.interment_assignment.picked_up_at
                          ? formatDateTime(
                              funeralCase.interment_assignment.picked_up_at
                            )
                          : "—"}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Clock className="h-3 w-3 shrink-0 text-muted-foreground" />
                      <span className="font-medium">
                        Completed{" "}
                        {funeralCase.interment_assignment.completed_at
                          ? formatDateTime(
                              funeralCase.interment_assignment.completed_at
                            )
                          : "—"}
                      </span>
                    </div>
                  </div>
                  {funeralCase.interment_assignment.failure_reason && (
                    <div className="rounded-lg border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive">
                      <p className="font-semibold">Failure reason:</p>
                      <p className="mt-1">
                        {funeralCase.interment_assignment.failure_reason}
                      </p>
                    </div>
                  )}
                  {funeralCase.interment_assignment.completion_photo_url && (
                    <Button
                      variant="outline"
                      size="sm"
                      className="mt-2 h-8 gap-1.5"
                      onClick={() => setShowCompletionPhoto(true)}
                    >
                      <Image className="h-3.5 w-3.5" /> View Completion Photo
                    </Button>
                  )}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">
                  No driver or vehicle assigned yet. {canAssign ? "Click " : ""}
                  {canAssign && (
                    <span className="font-medium">Assign Driver & Vehicle</span>
                  )}
                  {canAssign ? " to set up the interment delivery." : ""}
                </p>
              )}
            </CardContent>
          </Card>

          {/* Assignment History */}
          <Card>
            <CardHeader
              className="cursor-pointer select-none"
              onClick={() => setShowAssignmentHistory((prev) => !prev)}
            >
              <div className="flex items-center justify-between w-full">
                <SectionTitle icon={Clock} title="Assignment History" />
                {showAssignmentHistory ? (
                  <ChevronUp className="h-4 w-4 text-muted-foreground" />
                ) : (
                  <ChevronDown className="h-4 w-4 text-muted-foreground" />
                )}
              </div>
            </CardHeader>
            {showAssignmentHistory && funeralCase.interment_assignments && (
              <CardContent className="px-5 py-4">
                {funeralCase.interment_assignments.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    No assignment history yet.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {funeralCase.interment_assignments.map((a) => (
                      <div
                        key={a.id}
                        className="rounded-lg border bg-muted/40 p-3"
                      >
                        <div className="flex items-center justify-between mb-1">
                          <div className="flex items-center gap-2">
                            <Truck
                              className="h-3.5 w-3.5 shrink-0 text-blue-600"
                            />
                            <span className="text-sm font-medium">
                              {a.driver?.name ?? "—"}
                            </span>
                          </div>
                          <Badge
                            variant={
                              a.status === "completed"
                                ? "default"
                                : a.status === "failed" ||
                                  a.status === "refused"
                                ? "destructive"
                                : "outline"
                            }
                            className="text-xs"
                          >
                            {a.status.charAt(0).toUpperCase() +
                              a.status.slice(1).replace(/_/g, " ")}
                          </Badge>
                        </div>
                        {a.failure_reason && (
                          <div className="text-xs text-muted-foreground">
                            {a.failure_reason}
                          </div>
                        )}
                        <div className="flex items-center gap-2 text-xs text-muted-foreground mt-1">
                          <Clock className="h-3 w-3 shrink-0" />
                          <span>
                            {formatDateTime(a.assigned_at)}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            )}
          </Card>

          {/* Deceased */}
          <Card>
            <CardHeader>
              <SectionTitle
                icon={User}
                title="Deceased Profile"
                action={
                  canEdit ? (
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-8 gap-1.5"
                      onClick={() => setShowEditProfile(true)}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      Edit
                    </Button>
                  ) : undefined
                }
              />
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                <Field label="First Name" value={profile?.f_name} />
                <Field label="Last Name" value={profile?.l_name} />
                <Field label="Middle Name" value={profile?.m_name} />
                <Field label="Sex" value={capitalize(profile?.sex)} />
                <Field label="Date of Birth" value={formatDate(profile?.dob)} />
                <Field
                  label="Civil Status"
                  value={capitalize(profile?.civil_status)}
                />
                <Field label="Nationality" value={profile?.nationality} />
                <Field label="Religion" value={profile?.religion} />
                <Field label="Occupation" value={profile?.occupation} />
                <Field label="Place of Death" value={profile?.place_of_death} />
                <Field label="Father's Name" value={profile?.name_of_father} />
                <Field
                  label="Mother's Maiden Name"
                  value={profile?.mother_maid_name}
                />
              </div>
            </CardContent>
          </Card>

          {/* Informant */}
          <Card>
            <CardHeader>
              <SectionTitle icon={Users} title="Informant" />
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                <Field label="Name" value={profile?.informant_name} />
                <Field
                  label="Relationship"
                  value={capitalize(profile?.relationship)}
                />
                <Field
                  label="Phone"
                  value={profile?.phone_number}
                  icon={Phone}
                />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* ---------- Sidebar ---------- */}
        <div className="space-y-5">
          {/* Service package (payment intentionally omitted) */}
          <Card>
            <CardHeader>
              <SectionTitle
                icon={Box}
                title="Service Package"
                action={
                  clientPackage ? (
                    <Badge variant="secondary" className="capitalize">
                      {clientPackage.status.replace(/_/g, " ")}
                    </Badge>
                  ) : undefined
                }
              />
            </CardHeader>
            <CardContent className="space-y-4">
              {servicePackage ? (
                <>
                  <div className="space-y-1">
                    <p className="text-base font-semibold">
                      {servicePackage.name}
                    </p>
                    {servicePackage.description && (
                      <p className="text-xs leading-relaxed text-muted-foreground">
                        {servicePackage.description}
                      </p>
                    )}
                    {typeof clientPackage?.quantity === "number" && (
                      <p className="text-xs text-muted-foreground">
                        Quantity:{" "}
                        <span className="font-medium text-foreground">
                          {clientPackage.quantity}
                        </span>
                      </p>
                    )}
                  </div>

                  {isCasketUpgraded ? (
                    <>
                      <p className="mb-1 text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
                        Original / Included Casket
                      </p>
                      {originalCasket && (
                        <div className="flex items-center gap-2 rounded-lg border bg-muted/30 p-3">
                          <Package className="h-4 w-4 shrink-0 text-muted-foreground" />
                          <div className="min-w-0 text-xs">
                            <p className="font-medium">{originalCasket.type}</p>
                            <p className="text-muted-foreground capitalize">
                              {originalCasket.size} · {originalCasket.color}
                            </p>
                          </div>
                        </div>
                      )}
                      <p className="mt-3 mb-1 text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
                        Upgraded Casket
                      </p>
                      {upgradedCasket && (
                        <div className="flex items-center gap-2 rounded-lg border bg-muted/30 p-3">
                          <Package className="h-4 w-4 shrink-0 text-muted-foreground" />
                          <div className="min-w-0 text-xs">
                            <p className="font-medium">{upgradedCasket.type}</p>
                            <p className="text-muted-foreground capitalize">
                              {upgradedCasket.size} · {upgradedCasket.color}
                            </p>
                          </div>
                        </div>
                      )}
                    </>
                  ) : (
                    casket && (
                      <>
                        <div className="flex items-center gap-2 rounded-lg border bg-muted/30 p-3">
                          <Package className="h-4 w-4 shrink-0 text-muted-foreground" />
                          <div className="min-w-0 text-xs">
                            <p className="font-medium">{casket.type}</p>
                            <p className="text-muted-foreground capitalize">
                              {casket.size} · {casket.color}
                            </p>
                          </div>
                        </div>
                      </>
                    )
                  )}

                  {/* Package price breakdown */}
                  {isCasketUpgraded && newPackageTotal !== null && (
                    <div className="mb-3 rounded-lg border bg-muted/30 p-3">
                      <div className="mb-2 flex items-center gap-2">
                        <RefreshCw className="h-3.5 w-3.5 text-amber-600" />
                        <p className="text-[10px] font-semibold tracking-wider text-amber-800 uppercase">
                          Package Price Breakdown
                        </p>
                      </div>
                      <div className="space-y-1.5 text-[11px]">
                        <div className="flex items-center justify-between">
                          <span className="text-muted-foreground">
                            Service Package Price
                          </span>
                          <span className="tabular-nums">
                            {formatCurrency(toMoney(servicePackage?.price))}
                          </span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-muted-foreground">
                            Less: Included Casket {originalCasket?.type ?? "—"}
                          </span>
                          <span className="font-medium text-amber-600 tabular-nums">
                            − {formatCurrency(toMoney(originalCasket?.price))}
                          </span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-muted-foreground">
                            Plus: Upgraded Casket {upgradedCasket?.type ?? "—"}
                          </span>
                          <span className="font-medium text-emerald-600 tabular-nums">
                            + {formatCurrency(toMoney(upgradedCasket?.price))}
                          </span>
                        </div>
                        <Separator className="my-1" />
                        <div className="flex items-center justify-between font-medium text-foreground">
                          <span>Revised Package Total</span>
                          <span className="tabular-nums">
                            {formatCurrency(newPackageTotal)}
                          </span>
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="space-y-2">
                    <p className="text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
                      Inclusions
                    </p>
                    {inclusions.length > 0 ? (
                      <ul className="space-y-1.5">
                        {inclusions.map((inclusion) => (
                          <li
                            key={inclusion.id}
                            className="flex items-start gap-2 text-xs"
                          >
                            <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                            <span>{inclusion.name}</span>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-xs text-muted-foreground">
                        No inclusions listed.
                      </p>
                    )}
                  </div>
                </>
              ) : (
                <p className="text-sm text-muted-foreground">
                  No service package linked to this case.
                </p>
              )}
            </CardContent>
          </Card>

          {/* Client */}
          <Card>
            <CardHeader>
              <SectionTitle icon={HeartHandshake} title="Client" />
            </CardHeader>
            <CardContent className="space-y-4">
              {client ? (
                <div className="grid grid-cols-1 gap-4">
                  <Field label="Name" value={clientName} />
                  <Field
                    label="Contact Number"
                    value={client.contact_number}
                    icon={Phone}
                  />
                  <Field label="Email" value={client.email} icon={Mail} />
                  <Field label="Address" value={client.address} icon={MapPin} />
                  <div className="grid grid-cols-2 gap-4">
                    <Field label="Sex" value={capitalize(client.sex)} />
                    <Field
                      label="Civil Status"
                      value={capitalize(client.civil_status)}
                    />
                  </div>
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">
                  No client record linked to this case.
                </p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* ---------- Equipment ---------- */}
      <Card>
        <CardHeader>
          <SectionTitle
            icon={Wrench}
            title="Wake Equipment"
            action={
              canRecord ? (
                <span className="hidden text-xs text-muted-foreground sm:inline">
                  Reusable items dispatched to this wake
                </span>
              ) : (
                <Link
                  to="/admin/dispatch-requests?tab=damage-loss"
                  className="hidden text-xs font-medium text-primary underline-offset-4 hover:underline sm:inline"
                >
                  View damage &amp; loss report
                </Link>
              )
            }
          />
        </CardHeader>
        <CardContent>
          <FuneralCaseEquipment
            funeralCaseId={funeralCase.id}
            caseNumber={funeralCase.case_number}
            canRecord={canRecord}
          />
        </CardContent>
      </Card>

      {/* ---------- Admin-only case edits ---------- */}
      {canEdit && (
        <>
          <EditInternmentDialog
            open={showEditInternment}
            onOpenChange={setShowEditInternment}
            funeralCase={funeralCase}
            onSaved={(updated) => {
              const hadAssignment = Boolean(funeralCase?.interment_assignment)
              const nowCleared = !updated.interment_assignment
              if (hadAssignment && nowCleared) {
                toast.success(
                  "Interment assignment cleared — the interment date changed."
                )
              }
              setFuneralCase(updated)
            }}
          />
          <EditDeceasedProfileDialog
            open={showEditProfile}
            onOpenChange={setShowEditProfile}
            funeralCase={funeralCase}
            profile={profile}
            onSaved={setFuneralCase}
          />
        </>
      )}

      {canAssign && (
        <AssignIntermentDialog
          open={showAssignInterment}
          onOpenChange={setShowAssignInterment}
          case={funeralCase}
          assignment={funeralCase.interment_assignment ?? undefined}
          onSuccess={() => {
            setShowAssignInterment(false)
            void load()
          }}
        />
      )}

      {/* Completion photo dialog */}
      <Dialog
        open={showCompletionPhoto}
        onOpenChange={(open) => setShowCompletionPhoto(open)}
      >
        <DialogContent className="sm:max-w-[420px]">
          <DialogHeader>
            <DialogTitle>Completion Photo</DialogTitle>
            <DialogDescription>
              Completion photo for case{" "}
              <span className="font-mono">{funeralCase.case_number}</span>
            </DialogDescription>
          </DialogHeader>

          <div className="flex items-center justify-center p-4">
            {funeralCase.interment_assignment?.completion_photo_url ? (
              <img
                src={funeralCase.interment_assignment.completion_photo_url}
                alt="Completion photo"
                className="max-h-[400px] max-w-full rounded-md border border-muted object-contain shadow-sm"
              />
            ) : (
              <p className="text-sm text-muted-foreground">
                No completion photo available.
              </p>
            )}
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setShowCompletionPhoto(false)}
            >
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

export default WakeScheduleDetail
