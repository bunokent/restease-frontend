import * as React from "react"
import { Link, useSearchParams } from "react-router-dom"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button, buttonVariants } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import {
  Inbox,
  MapPin,
  CalendarDays,
  Clock,
  Flame,
  Archive,
  ArrowUpRight,
  Loader2,
  ChevronLeft,
  ChevronRight,
  Ambulance,
} from "lucide-react"
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table"
import type { FuneralCase, FuneralCasePagination } from "@/types/case.type"
import EmptyState from "@/components/EmptyState"
import { fetchCases } from "@/services/case.service"
import { AxiosError } from "axios"
import { toast } from "sonner"
import { cn } from "@/lib/utils"
import { useNavigate } from "react-router-dom"
import { useAuth } from "@/contexts/AuthContext"

/* ============================================================
 * PROPS
 * ============================================================ */

interface Props {
  cases: FuneralCasePagination
  setCases: React.Dispatch<React.SetStateAction<FuneralCasePagination>>
  searchTerm?: string
  statusFilter?: string
  onClearFilters?: () => void
  onCreate?: () => void
}

/* ============================================================
 * HELPERS (unchanged from your original)
 * ============================================================ */

const getInitials = (f_name?: string, l_name?: string) => {
  if (!f_name || !l_name) return "DC"
  return `${f_name.charAt(0)}${l_name.charAt(0)}`.toUpperCase()
}

const capitalize = (s?: string | null) =>
  s ? s.charAt(0).toUpperCase() + s.slice(1) : "—"

const formatDate = (value?: string | null) => {
  if (!value) return "—"
  const d = new Date(value)
  if (isNaN(d.getTime())) return value
  return d.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  })
}

const formatTime = (value?: string | null) => {
  if (!value) return "—"
  if (/\b(AM|PM)\b/i.test(value)) return value
  const [hStr, mStr] = value.split(":")
  const h = Number(hStr)
  if (isNaN(h)) return value
  const meridiem = h >= 12 ? "PM" : "AM"
  const h12 = h % 12 === 0 ? 12 : h % 12
  return `${h12}:${mStr?.slice(0, 2) ?? "00"} ${meridiem}`
}

const relativeDayHint = (value?: string | null): string | null => {
  if (!value) return null
  const d = new Date(value)
  if (isNaN(d.getTime())) return null
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const target = new Date(d)
  target.setHours(0, 0, 0, 0)
  const diffDays = Math.round(
    (target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24),
  )
  if (diffDays === 0) return "Today"
  if (diffDays === 1) return "Tomorrow"
  if (diffDays === -1) return "Yesterday"
  if (diffDays > 1) return `In ${diffDays} days`
  return `${Math.abs(diffDays)} days ago`
}

const statusVariant = (
  status?: string,
): "default" | "secondary" | "destructive" | "outline" => {
  switch ((status || "").toLowerCase()) {
    case "completed": return "default"
    case "ongoing": return "secondary"
    case "pending": return "outline"
    default: return "destructive"
  }
}

const statusDot = (status?: string) => {
  switch ((status || "").toLowerCase()) {
    case "completed": return "bg-emerald-500"
    case "ongoing": return "bg-blue-500"
    case "pending": return "bg-amber-500"
    case "declined":
    case "cancelled": return "bg-red-500"
    default: return "bg-muted-foreground"
  }
}

const intermentIcon = (type?: string) =>
  type === "cremation" ? Flame : Archive

/* ============================================================
 * MAIN
 * ============================================================ */

const FuneralCaseTableList = ({
  cases,
  setCases,
  searchTerm = "",
  statusFilter = "all",
  onClearFilters,
  onCreate,
}: Props) => {
  const [searchParams] = useSearchParams()
  const { data } = cases

  const navigate = useNavigate()
  const { user } = useAuth()

  const role = user?.active_role ?? "admin"

  const [page, setPage] = React.useState<number>(
    Number(searchParams.get("page") || 1),
  )
  const [isFetching, setIsFetching] = React.useState(false)
  const reqIdRef = React.useRef(0)

  const isFiltered = Boolean(searchTerm) || statusFilter !== "all"

  const openCase = React.useCallback(
    (funeralCase: FuneralCase) => {
      navigate(`/${role}/cases/${funeralCase.id}`)
    },
    [navigate],
  )

  /* ---------- Query string builder ---------- */
  const buildQueryString = (pageNum: number): string => {
    const params = new URLSearchParams()
    if (pageNum > 1) params.set("page", String(pageNum))
    const searchVal = searchParams.get("search")
    if (searchVal) params.set("search", searchVal)
    const statusVal = searchParams.get("status")
    if (statusVal && statusVal !== "all") params.set("status", statusVal)
    const q = params.toString()
    return q ? `?${q}` : ""
  }

  /* ---------- Fetch with request-id guard ---------- */
  async function fetchCasesWithFilters(pageNum: number) {
    const myId = ++reqIdRef.current
    setIsFetching(true)
    try {
      const queryString = buildQueryString(pageNum)
      const response = await fetchCases(queryString)
      if (myId !== reqIdRef.current) return
      setCases(response)
    } catch (error) {
      const axiosError = error as AxiosError
      if (axiosError.response && axiosError.response.status >= 400) {
        // @ts-expect-error axios error shape
        toast.error(axiosError.response?.data?.message)
      }
    } finally {
      if (myId === reqIdRef.current) setIsFetching(false)
    }
  }

  async function handlePageChange(url: string | null) {
    if (!url) return
    const urlObject = new URL(url)
    const newPage = Number(urlObject.searchParams.get("page") || 1)
    const queryString = buildQueryString(newPage)
    const newPath = urlObject.pathname + queryString
    window.history.replaceState(null, "", newPath)
    setPage(newPage)
    await fetchCasesWithFilters(newPage)
  }

  /* ---------- Refetch on URL change ---------- */
  React.useEffect(() => {
    const newPage = Number(searchParams.get("page") || 1)
    setPage(newPage)
    fetchCasesWithFilters(newPage)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams])

  /* ---------- Empty states ---------- */
  if (!data || data.length === 0) {
    if (isFiltered) {
      return (
        <EmptyState
          icon={Inbox}
          title="No Results Found"
          description="No funeral cases match your search criteria. Try adjusting your filters."
          action={
            onClearFilters ? (
              <Button variant="outline" onClick={onClearFilters}>
                Clear Filters
              </Button>
            ) : undefined
          }
        />
      )
    }
    return (
      <EmptyState
        icon={Archive}
        title="No Funeral Cases Yet"
        description="Create your first case to get started. You can file a case for an existing client in just a few steps."
        action={
          onCreate ? (
            <Button onClick={onCreate}>Create First Case</Button>
          ) : undefined
        }
      />
    )
  }

  const currentPage = cases.current_page ?? 1
  const lastPage = cases.last_page ?? 1

  return (
    <Card className="gap-0 overflow-hidden border bg-card py-0 text-card-foreground shadow-sm">
      {/* ---------- Header ---------- */}
      <CardHeader className="flex flex-col gap-2 border-b bg-muted/20 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <CardTitle className="text-base font-semibold">
            Funeral Cases
          </CardTitle>
          <Badge variant="secondary" className="rounded-full font-normal">
            {cases.total} {cases.total === 1 ? "case" : "cases"}
          </Badge>
        </div>

        {isFiltered && onClearFilters && (
          <Button
            variant="ghost"
            size="sm"
            onClick={onClearFilters}
            className="h-7 self-start text-xs text-muted-foreground hover:text-foreground sm:self-auto"
          >
            Clear filters
          </Button>
        )}
      </CardHeader>

      {/* ---------- Table ---------- */}
      <CardContent className="relative p-0">
        <div className="relative overflow-hidden">
          {/* Loading overlay */}
          <div
            role="status"
            aria-live="polite"
            aria-hidden={!isFetching}
            className={cn(
              "pointer-events-none absolute inset-0 z-20 flex items-center justify-center bg-background/60 backdrop-blur-[1px] transition-opacity duration-200",
              isFetching ? "opacity-100" : "opacity-0"
            )}
          >
            <div className="flex items-center gap-2 rounded-full border bg-background px-3 py-1.5 shadow-sm">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-muted-foreground" />
              <span className="text-xs font-medium text-muted-foreground">
                Loading…
              </span>
            </div>
          </div>

          <div className="overflow-x-auto" aria-busy={isFetching}>
            <Table>
              <TableHeader className="sticky top-0 z-10 bg-card/95 backdrop-blur supports-[backdrop-filter]:bg-card/80">
                <TableRow className="bg-muted/40 hover:bg-muted/40">
                  <TableHead className="min-w-[220px]">Deceased</TableHead>
                  <TableHead className="w-[150px]">Case #</TableHead>
                  <TableHead className="min-w-[180px]">Retrieval</TableHead>
                  <TableHead className="w-[200px]">Interment</TableHead>
                  <TableHead className="min-w-[180px]">Location</TableHead>
                  <TableHead className="w-[120px] text-center">Type</TableHead>
                  <TableHead className="w-[140px] text-center">Status</TableHead>
                  <TableHead className="w-[70px] text-right">
                    <span className="sr-only">Actions</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.map((funeralCase) => {
                  const profile = funeralCase.deceased_profile
                  const fullName =
                    `${profile?.f_name || ""} ${profile?.l_name || ""}`.trim() ||
                    "Unnamed"
                  const status = funeralCase.status || "pending"
                  const TypeIcon = intermentIcon(funeralCase.interment_type)
                  const dayHint = relativeDayHint(funeralCase.interment_date)

                  return (
                    <TableRow
                      key={funeralCase.id}
                      className={cn(
                        "group cursor-pointer border-b transition-colors",
                        "hover:bg-muted/40 focus-visible:bg-muted/40 focus-visible:outline-none",
                        "border-l-2 border-l-transparent hover:border-l-primary/60"
                      )}
                      tabIndex={0}
                      role="button"
                      aria-label={`View case ${funeralCase.case_number} for ${fullName}`}
                      aria-disabled={isFetching}
                      onClick={() => !isFetching && openCase(funeralCase)}
                      onKeyDown={(e) => {
                        if (isFetching) return
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault()
                          openCase(funeralCase)
                        }
                      }}
                    >
                      {/* Deceased */}
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <Avatar className="h-9 w-9 shrink-0 ring-1 ring-border">
                            <AvatarFallback className="bg-primary/10 text-primary text-xs font-semibold">
                              {getInitials(profile?.f_name, profile?.l_name)}
                            </AvatarFallback>
                          </Avatar>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold leading-tight">
                              {fullName}
                            </p>
                            <p className="mt-0.5 truncate text-xs text-muted-foreground">
                              {capitalize(profile?.sex)}
                              {profile?.dob && ` · Born ${formatDate(profile.dob)}`}
                            </p>
                          </div>
                        </div>
                      </TableCell>

                      {/* Case # */}
                      <TableCell>
                        <span className="inline-flex items-center rounded-md bg-muted px-2 py-0.5 font-mono text-xs text-foreground">
                          {funeralCase.case_number}
                        </span>
                      </TableCell>

                      {/* Retrieval */}
                      <TableCell>
                        {funeralCase.body_retrieval_record ? (
                          <div className="flex flex-col gap-0.5">
                            <div className="flex items-center gap-1.5 text-sm">
                              <Ambulance className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                              <span className="truncate">
                                {funeralCase.body_retrieval_record.hospital_or_morgue ||
                                  "Unknown location"}
                              </span>
                            </div>
                            {!funeralCase.body_retrieval_record.death_certificate_received && (
                              <span className="text-xs text-amber-600 dark:text-amber-400">
                                No death certificate
                              </span>
                            )}
                          </div>
                        ) : (
                          <span className="text-sm text-muted-foreground">—</span>
                        )}
                      </TableCell>

                      {/* Interment */}
                      <TableCell>
                        <div className="flex flex-col gap-0.5">
                          <div className="flex items-center gap-1.5 text-sm">
                            <CalendarDays className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                            <span className="font-medium">
                              {formatDate(funeralCase.interment_date)}
                            </span>
                            {dayHint && (
                              <span className="text-xs text-muted-foreground">
                                · {dayHint}
                              </span>
                            )}
                          </div>
                          {funeralCase.interment_time && (
                            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                              <Clock className="h-3 w-3 shrink-0" />
                              <span>
                                {formatTime(funeralCase.interment_time)}
                              </span>
                            </div>
                          )}
                        </div>
                      </TableCell>

                      {/* Location */}
                      <TableCell>
                        <div className="flex items-start gap-1.5">
                          <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                          <span className="line-clamp-2 text-sm text-muted-foreground">
                            {funeralCase.interment_place || "—"}
                          </span>
                        </div>
                      </TableCell>

                      {/* Type */}
                      <TableCell className="text-center">
                        <Badge variant="secondary" className="gap-1 text-xs capitalize">
                          <TypeIcon className="h-3 w-3" />
                          {funeralCase.interment_type}
                        </Badge>
                      </TableCell>

                      {/* Status */}
                      <TableCell className="text-center">
                        <Badge
                          variant={statusVariant(status)}
                          className="gap-1.5 text-xs capitalize"
                        >
                          <span
                            className={cn(
                              "h-1.5 w-1.5 rounded-full",
                              statusDot(status)
                            )}
                          />
                          {status}
                        </Badge>
                      </TableCell>

                      {/* Actions */}
                      <TableCell
                        className="text-right"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <Link
                          to={`/admin/cases/${funeralCase.id}`}
                          aria-label={`Open ${funeralCase.case_number}`}
                          onClick={(e) => e.stopPropagation()}
                          className={cn(
                            buttonVariants({ variant: "ghost", size: "icon" }),
                            "h-8 w-8 opacity-0 transition-all group-hover:opacity-100 focus-visible:opacity-100"
                          )}
                        >
                          <ArrowUpRight className="h-4 w-4" />
                        </Link>
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </div>
        </div>
      </CardContent>

      {/* ---------- Pagination footer ---------- */}
      <div className="flex flex-col gap-3 border-t bg-muted/20 px-6 py-3 text-sm sm:flex-row sm:items-center sm:justify-between">
        <span className="text-xs text-muted-foreground">
          Showing{" "}
          <span className="font-medium text-foreground tabular-nums">
            {cases.from ?? 0}–{cases.to ?? 0}
          </span>{" "}
          of{" "}
          <span className="font-medium text-foreground tabular-nums">
            {cases.total}
          </span>
        </span>

        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            className="h-8 gap-1"
            disabled={!cases.prev_page_url || isFetching}
            onClick={() => handlePageChange(cases.prev_page_url)}
          >
            <ChevronLeft className="h-3.5 w-3.5" />
            Previous
          </Button>

          <span className="rounded-md border px-3 py-1 text-xs font-medium tabular-nums text-muted-foreground">
            Page {currentPage} of {lastPage}
          </span>

          <Button
            size="sm"
            variant="outline"
            className="h-8 gap-1"
            disabled={!cases.next_page_url || isFetching}
            onClick={() => handlePageChange(cases.next_page_url)}
          >
            Next
            <ChevronRight className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>
    </Card>
  )
}

export default FuneralCaseTableList