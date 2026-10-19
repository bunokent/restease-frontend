import * as React from "react"
import { useNavigate, useSearchParams } from "react-router-dom"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table"
import {
    ArrowUpRight,
    CalendarDays,
    ChevronLeft,
    ChevronRight,
    ClipboardList,
    Clock,
    Inbox,
    Loader2,
    MapPin,
    Phone,
    RefreshCw,
    Search,
    Tag,
    User,
    X,
} from "lucide-react"
import EmptyState from "@/components/EmptyState"
import type { WakeSchedulePagination } from "@/types/case.type"
import { fetchWakeSchedule } from "@/services/case.service"
import { extractApiError } from "@/lib/apiError"
import { cn } from "@/lib/utils"
import { useWakeBasePath } from "@/lib/wakeRoutes"

/* ============================================================
 * HELPERS
 * ============================================================ */

const formatDate = (value?: string | null) => {
    if (!value) return "—"

    const date = new Date(value)
    if (Number.isNaN(date.getTime())) return "—"

    return date.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
    })
}

const formatTime = (value?: string | null) => {
    if (!value) return "—"

    const match = /^(\d{1,2}):(\d{2})/.exec(value)
    if (!match) return value

    const hours = Number(match[1])
    const minutes = match[2]
    const meridiem = hours >= 12 ? "PM" : "AM"
    const display = hours % 12 === 0 ? 12 : hours % 12

    return `${display}:${minutes} ${meridiem}`
}

const statusVariant = (
    status?: string,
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
 * PAGE
 * ============================================================ */

const WakeScheduleIndex = () => {
    const navigate = useNavigate()
    const basePath = useWakeBasePath()
    const [searchParams, setSearchParams] = useSearchParams()

    const searchTerm = searchParams.get("search") ?? ""
    const statusFilter = searchParams.get("status") ?? "all"

    const [inputValue, setInputValue] = React.useState(searchTerm)
    React.useEffect(() => {
        setInputValue(searchTerm)
    }, [searchTerm])

    const [board, setBoard] = React.useState<WakeSchedulePagination | null>(
        null,
    )
    const [loading, setLoading] = React.useState(true)
    const [isFetching, setIsFetching] = React.useState(false)
    const [error, setError] = React.useState<string | null>(null)
    const reqIdRef = React.useRef(0)

    const isFiltered = Boolean(searchTerm) || statusFilter !== "all"

    /* ---------- Fetch ---------- */
    const fetchBoard = React.useCallback(
        async (pageNum: number) => {
            const myId = ++reqIdRef.current
            setIsFetching(true)
            setError(null)

            try {
                const params = new URLSearchParams()
                if (pageNum > 1) params.set("page", String(pageNum))

                const searchVal = searchParams.get("search")
                if (searchVal) params.set("search", searchVal)

                const statusVal = searchParams.get("status")
                if (statusVal && statusVal !== "all") {
                    params.set("status", statusVal)
                }

                const qs = params.toString()
                const response = await fetchWakeSchedule(qs ? `?${qs}` : "")

                if (myId !== reqIdRef.current) return
                setBoard(response)
            } catch (error) {
                if (myId !== reqIdRef.current) return
                setError(
                    extractApiError(error, "Failed to load the wake schedule."),
                )
            } finally {
                if (myId === reqIdRef.current) {
                    setLoading(false)
                    setIsFetching(false)
                }
            }
        },
        [searchParams],
    )

    React.useEffect(() => {
        const pageNum = Number(searchParams.get("page") || 1)
        void fetchBoard(pageNum)
    }, [fetchBoard, searchParams])

    /* ---------- Filter helpers ---------- */
    const commitParam = (key: string, value: string | null) => {
        const next = new URLSearchParams(searchParams)
        next.delete("page")
        if (value) next.set(key, value)
        else next.delete(key)
        setSearchParams(next, { replace: true })
    }

    const handleSearchSubmit = () => {
        const trimmed = inputValue.trim()
        if (trimmed === searchTerm) return
        commitParam("search", trimmed || null)
    }

    const handleSearchClear = () => {
        setInputValue("")
        if (searchTerm) commitParam("search", null)
    }

    const handleClearFilters = () => {
        setInputValue("")
        const next = new URLSearchParams(searchParams)
        next.delete("search")
        next.delete("status")
        next.delete("page")
        setSearchParams(next, { replace: true })
    }

    const handlePageChange = (pageUrl: string | null) => {
        if (!pageUrl) return
        try {
            const url = new URL(pageUrl)
            const pageNum = url.searchParams.get("page") ?? "1"
            commitParam("page", pageNum === "1" ? null : pageNum)
        } catch {
            /* ignore malformed urls */
        }
    }

    /* ---------- Open the dedicated wake schedule view ---------- */
    const openCase = (caseId: string) => {
        navigate(`${basePath}/${caseId}`)
    }

    const rows = board?.data ?? []
    const currentPage = board?.current_page ?? 1
    const lastPage = board?.last_page ?? 1

    return (
        <div className="flex h-full flex-col gap-4 p-6">
            {/* ---------- Page header ---------- */}
            <div className="relative overflow-hidden rounded-2xl border bg-gradient-to-br from-muted/60 via-background to-background p-6 sm:p-8">
                <div
                    aria-hidden
                    className="pointer-events-none absolute -top-16 -right-16 h-48 w-48 rounded-full bg-primary opacity-20 blur-3xl"
                />

                <div className="relative flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
                    <div className="space-y-3">
                        <div>
                            <p className="text-xs font-medium tracking-[0.2em] text-muted-foreground uppercase">
                                Operations
                            </p>
                            <h1 className="mt-1 flex items-center gap-3 text-3xl font-semibold tracking-tight sm:text-4xl">
                                <CalendarDays className="h-7 w-7 text-primary sm:h-8 sm:w-8" />
                                Wake Schedule
                            </h1>
                        </div>
                        <p className="max-w-xl text-sm text-muted-foreground">
                            A single board of every wake currently on the
                            books. Open a row to view the full case and record
                            equipment dispatch or return.
                        </p>
                    </div>

                    <div className="flex shrink-0 flex-col gap-2 sm:flex-row sm:items-center">
                        <div className="flex items-center gap-2">
                            <div className="relative">
                                <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                                <Input
                                    value={inputValue}
                                    onChange={(event) =>
                                        setInputValue(event.target.value)
                                    }
                                    onKeyDown={(event) => {
                                        if (event.key === "Enter") {
                                            event.preventDefault()
                                            handleSearchSubmit()
                                        }
                                    }}
                                    placeholder="Search name, case #, place…"
                                    className="w-full pl-9 sm:w-[260px]"
                                />
                                {inputValue && (
                                    <button
                                        type="button"
                                        onClick={handleSearchClear}
                                        aria-label="Clear search"
                                        className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-0.5 text-muted-foreground transition hover:text-foreground"
                                    >
                                        <X className="h-3.5 w-3.5" />
                                    </button>
                                )}
                            </div>

                            <Button
                                variant="outline"
                                size="sm"
                                onClick={handleSearchSubmit}
                            >
                                Search
                            </Button>
                        </div>

                        <Select
                            value={statusFilter}
                            onValueChange={(value) =>
                                commitParam(
                                    "status",
                                    !value || value === "all" ? null : value,
                                )
                            }
                        >
                            <SelectTrigger className="sm:w-[150px]">
                                <SelectValue>
                                    {statusFilter === "all"
                                        ? "All Status"
                                        : statusFilter
                                              .replace(/_/g, " ")
                                              .replace(/\b\w/g, (c) =>
                                                  c.toUpperCase(),
                                              )}
                                </SelectValue>
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">All Status</SelectItem>
                                <SelectItem value="pending">Pending</SelectItem>
                                <SelectItem value="ongoing">Ongoing</SelectItem>
                                <SelectItem value="completed">
                                    Completed
                                </SelectItem>
                            </SelectContent>
                        </Select>

                        <Button
                            variant="outline"
                            size="icon"
                            onClick={() => void fetchBoard(currentPage)}
                            disabled={isFetching}
                            aria-label="Refresh"
                        >
                            <RefreshCw
                                className={cn(
                                    "h-4 w-4",
                                    isFetching && "animate-spin",
                                )}
                            />
                        </Button>
                    </div>
                </div>
            </div>

            {/* ---------- Board ---------- */}
            {error ? (
                <EmptyState
                    icon={Inbox}
                    title="Couldn't load the wake schedule"
                    description={error}
                    action={
                        <Button
                            variant="outline"
                            onClick={() => void fetchBoard(currentPage)}
                        >
                            Try Again
                        </Button>
                    }
                />
            ) : loading ? (
                <div className="flex flex-1 items-center justify-center rounded-xl border border-dashed">
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Loading wake schedule…
                    </div>
                </div>
            ) : rows.length === 0 ? (
                <EmptyState
                    icon={isFiltered ? Inbox : CalendarDays}
                    title={
                        isFiltered
                            ? "No Wakes Match Your Filters"
                            : "No Wakes Scheduled Yet"
                    }
                    description={
                        isFiltered
                            ? "Try a different search term or clear the status filter."
                            : "Funeral cases will appear here as soon as they are filed."
                    }
                    action={
                        isFiltered ? (
                            <Button
                                variant="outline"
                                onClick={handleClearFilters}
                            >
                                Clear Filters
                            </Button>
                        ) : undefined
                    }
                />
            ) : (
                <Card className="gap-0 overflow-hidden border bg-card py-0 text-card-foreground shadow-sm">
                    <CardHeader className="flex flex-col gap-2 border-b bg-muted/30 sm:flex-row sm:items-center sm:justify-between">
                        <div className="flex items-center gap-2">
                            <ClipboardList className="h-4 w-4 text-primary" />
                            <CardTitle className="text-base font-semibold">
                                Wake Board
                            </CardTitle>
                            <Badge variant="secondary" className="ml-1">
                                {board?.total ?? 0}{" "}
                                {(board?.total ?? 0) === 1 ? "wake" : "wakes"}
                            </Badge>
                        </div>
                    </CardHeader>

                    <CardContent className="relative p-0">
                        <div className="relative overflow-hidden">
                            {/* Loading overlay */}
                            <div
                                role="status"
                                aria-live="polite"
                                aria-hidden={!isFetching}
                                className={cn(
                                    "pointer-events-none absolute inset-0 z-20 flex items-center justify-center bg-background/60 backdrop-blur-[1px] transition-opacity duration-200",
                                    isFetching ? "opacity-100" : "opacity-0",
                                )}
                            >
                                <div className="flex items-center gap-2 rounded-full border bg-background px-3 py-1.5 shadow-sm">
                                    <Loader2 className="h-3.5 w-3.5 animate-spin text-muted-foreground" />
                                    <span className="text-xs font-medium text-muted-foreground">
                                        Loading…
                                    </span>
                                </div>
                            </div>

                            <div
                                className="overflow-x-auto"
                                aria-busy={isFetching}
                            >
                                <Table>
                                    <TableHeader className="sticky top-0 z-10 bg-card/95 backdrop-blur supports-[backdrop-filter]:bg-card/80">
                                        <TableRow className="bg-muted/40 hover:bg-muted/40">
                                            <TableHead className="w-[130px]">
                                                Date
                                            </TableHead>
                                            <TableHead className="min-w-[190px]">
                                                Name
                                            </TableHead>
                                            <TableHead className="min-w-[200px]">
                                                Address
                                            </TableHead>
                                            <TableHead className="min-w-[190px]">
                                                Internment
                                            </TableHead>
                                            <TableHead className="min-w-[170px]">
                                                Service
                                            </TableHead>
                                            <TableHead className="min-w-[190px]">
                                                Contact Person
                                            </TableHead>
                                            <TableHead className="w-[60px] text-right">
                                                <span className="sr-only">
                                                    Open
                                                </span>
                                            </TableHead>
                                        </TableRow>
                                    </TableHeader>

                                    <TableBody>
                                        {rows.map((row) => (
                                            <TableRow
                                                key={row.id}
                                                tabIndex={0}
                                                role="button"
                                                aria-label={`Open case ${row.case_number}`}
                                                className={cn(
                                                    "group cursor-pointer border-b border-l-2 border-l-transparent transition-colors",
                                                    "hover:border-l-primary/60 hover:bg-muted/40 focus-visible:bg-muted/40 focus-visible:outline-none",
                                                )}
                                                onClick={() =>
                                                    void openCase(row.id)
                                                }
                                                onKeyDown={(event) => {
                                                    if (
                                                        event.key === "Enter" ||
                                                        event.key === " "
                                                    ) {
                                                        event.preventDefault()
                                                        void openCase(row.id)
                                                    }
                                                }}
                                            >
                                                {/* Date */}
                                                <TableCell>
                                                    <div className="flex items-center gap-1.5">
                                                        <CalendarDays className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                                                        <span className="text-sm font-medium">
                                                            {formatDate(
                                                                row.date,
                                                            )}
                                                        </span>
                                                    </div>
                                                    <p className="mt-0.5 font-mono text-[11px] text-muted-foreground">
                                                        {row.case_number}
                                                    </p>
                                                </TableCell>

                                                {/* Name */}
                                                <TableCell>
                                                    <p className="text-sm font-semibold">
                                                        {row.name ?? "Unnamed"}
                                                    </p>
                                                    <Badge
                                                        variant={statusVariant(
                                                            row.status,
                                                        )}
                                                        className="mt-1 gap-1.5 text-[10px] capitalize"
                                                    >
                                                        <span
                                                            className={cn(
                                                                "h-1.5 w-1.5 rounded-full",
                                                                statusDot(
                                                                    row.status,
                                                                ),
                                                            )}
                                                        />
                                                        {row.status}
                                                    </Badge>
                                                </TableCell>

                                                {/* Address */}
                                                <TableCell>
                                                    <div className="flex items-start gap-1.5">
                                                        <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                                                        <span className="line-clamp-2 text-sm text-muted-foreground">
                                                            {row.address ??
                                                                "—"}
                                                        </span>
                                                    </div>
                                                </TableCell>

                                                {/* Internment */}
                                                <TableCell>
                                                    {row.internment_date ? (
                                                        <div className="space-y-0.5">
                                                            <div className="flex items-center gap-1.5 text-sm font-medium">
                                                                <CalendarDays className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                                                                {formatDate(
                                                                    row.internment_date,
                                                                )}
                                                            </div>
                                                            {row.internment_time && (
                                                                <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                                                                    <Clock className="h-3 w-3 shrink-0" />
                                                                    {formatTime(
                                                                        row.internment_time,
                                                                    )}
                                                                </div>
                                                            )}
                                                            {row.internment_place && (
                                                                <div className="flex items-start gap-1.5 text-xs text-muted-foreground">
                                                                    <MapPin className="mt-0.5 h-3 w-3 shrink-0" />
                                                                    <span className="line-clamp-1">
                                                                        {
                                                                            row.internment_place
                                                                        }
                                                                    </span>
                                                                </div>
                                                            )}
                                                        </div>
                                                    ) : (
                                                        <span className="text-sm text-muted-foreground">
                                                            Not yet scheduled
                                                        </span>
                                                    )}
                                                </TableCell>

                                                {/* Service */}
                                                <TableCell>
                                                    <div className="flex items-start gap-1.5">
                                                        <Tag className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                                                        <span className="text-sm">
                                                            {row.service ??
                                                                "—"}
                                                        </span>
                                                    </div>
                                                </TableCell>

                                                {/* Contact */}
                                                <TableCell>
                                                    <div className="flex items-center gap-1.5 text-sm font-medium">
                                                        <User className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                                                        {row.contact_person ??
                                                            "—"}
                                                    </div>
                                                    {row.contact_number && (
                                                        <div className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">
                                                            <Phone className="h-3 w-3 shrink-0" />
                                                            {row.contact_number}
                                                        </div>
                                                    )}
                                                </TableCell>

                                                {/* Open */}
                                                <TableCell className="text-right">
                                                    <span className="inline-flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground opacity-0 transition-all group-hover:opacity-100 group-focus-visible:opacity-100">
                                                        <ArrowUpRight className="h-4 w-4" />
                                                    </span>
                                                </TableCell>
                                            </TableRow>
                                        ))}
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
                                {board?.from ?? 0}–{board?.to ?? 0}
                            </span>{" "}
                            of{" "}
                            <span className="font-medium text-foreground tabular-nums">
                                {board?.total ?? 0}
                            </span>
                        </span>

                        <div className="flex items-center gap-2">
                            <Button
                                size="sm"
                                variant="outline"
                                className="h-8 gap-1"
                                disabled={!board?.prev_page_url || isFetching}
                                onClick={() =>
                                    handlePageChange(
                                        board?.prev_page_url ?? null,
                                    )
                                }
                            >
                                <ChevronLeft className="h-3.5 w-3.5" />
                                Previous
                            </Button>

                            <span className="rounded-md border px-3 py-1 text-xs font-medium text-muted-foreground tabular-nums">
                                Page {currentPage} of {lastPage}
                            </span>

                            <Button
                                size="sm"
                                variant="outline"
                                className="h-8 gap-1"
                                disabled={!board?.next_page_url || isFetching}
                                onClick={() =>
                                    handlePageChange(
                                        board?.next_page_url ?? null,
                                    )
                                }
                            >
                                Next
                                <ChevronRight className="h-3.5 w-3.5" />
                            </Button>
                        </div>
                    </div>
                </Card>
            )}
        </div>
    )
}

export default WakeScheduleIndex
