import * as React from "react"
import { toast } from "sonner"
import type { AxiosError } from "axios"
import {
    BadgeCheck,
    ChevronLeft,
    ChevronRight,
    Clock,
    Inbox,
    Loader2,
    MapPin,
    User,
    UserPlus,
} from "lucide-react"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table"
import EmptyState from "@/components/EmptyState"
import { fetchBodyRetrievals } from "@/services/bodyRetrieval.service"
import type {
    BodyRetrievalPagination,
    BodyRetrievalRecord,
} from "@/types/bodyRetrieval.type"
import { cn } from "@/lib/utils"

interface Props {
    records: BodyRetrievalPagination
    setRecords: React.Dispatch<React.SetStateAction<BodyRetrievalPagination>>
    searchTerm?: string
    onOpen: (record: BodyRetrievalRecord) => void
    onCreate?: () => void
    onClearFilters?: () => void
}

const getInitials = (f_name?: string, l_name?: string) => {
    if (!f_name || !l_name) return "DC"
    return `${f_name.charAt(0)}${l_name.charAt(0)}`.toUpperCase()
}

const formatDateTime = (value?: string | null) => {
    if (!value) return "—"
    const d = new Date(value)
    if (isNaN(d.getTime())) return "—"
    return d.toLocaleString(undefined, {
        year: "numeric",
        month: "short",
        day: "numeric",
        hour: "numeric",
        minute: "2-digit",
    })
}

const BodyRetrievalTable = ({
    records,
    setRecords,
    searchTerm = "",
    onOpen,
    onCreate,
    onClearFilters,
}: Props) => {
    const { data } = records
    const [isFetching, setIsFetching] = React.useState(false)
    const reqIdRef = React.useRef(0)

    const isFiltered = Boolean(searchTerm)

    const buildQueryString = (pageNum: number): string => {
        const params = new URLSearchParams()
        if (pageNum > 1) params.set("page", String(pageNum))
        if (searchTerm) params.set("search", searchTerm)
        const q = params.toString()
        return q ? `?${q}` : ""
    }

    const fetchWithFilters = React.useCallback(
        async (pageNum: number) => {
            const myId = ++reqIdRef.current
            setIsFetching(true)
            try {
                const response = await fetchBodyRetrievals(
                    buildQueryString(pageNum),
                )
                if (myId !== reqIdRef.current) return
                setRecords(response)
            } catch (error) {
                const axiosError = error as AxiosError<{ message?: string }>
                toast.error(
                    axiosError.response?.data?.message ??
                        "Failed to load body retrieval records",
                )
            } finally {
                if (myId === reqIdRef.current) setIsFetching(false)
            }
        },
        // eslint-disable-next-line react-hooks/exhaustive-deps
        [searchTerm, setRecords],
    )

    // Refetch whenever the committed search term changes (skip first mount:
    // the loader already supplied page 1).
    const didMountRef = React.useRef(false)
    React.useEffect(() => {
        if (!didMountRef.current) {
            didMountRef.current = true
            return
        }
        fetchWithFilters(1)
    }, [fetchWithFilters])

    const handlePageChange = (page: number) => {
        fetchWithFilters(page)
    }

    /* ---------- Empty states ---------- */
    if (!data || data.length === 0) {
        if (isFiltered) {
            return (
                <EmptyState
                    icon={Inbox}
                    title="No Results Found"
                    description="No body retrieval records match your search. Try a different name or hospital."
                    action={
                        onClearFilters ? (
                            <Button variant="outline" onClick={onClearFilters}>
                                Clear Search
                            </Button>
                        ) : undefined
                    }
                />
            )
        }
        return (
            <EmptyState
                icon={MapPin}
                title="No Body Retrievals Recorded"
                description="Record the arrival of a deceased person and their profile. This is separate from creating a funeral case."
                action={
                    onCreate ? (
                        <Button onClick={onCreate}>
                            <MapPin className="mr-2 h-4 w-4" />
                            Record Body Retrieval
                        </Button>
                    ) : undefined
                }
            />
        )
    }

    const currentPage = records.current_page ?? 1
    const lastPage = records.last_page ?? 1

    return (
        <Card className="gap-0 overflow-hidden border bg-card py-0 text-card-foreground shadow-sm">
            <CardHeader className="flex flex-row items-center justify-between border-b bg-muted/20 px-6 py-4">
                <div className="flex items-center gap-3">
                    <CardTitle className="text-base font-semibold">
                        Body Retrievals
                    </CardTitle>
                    <Badge variant="secondary" className="rounded-full font-normal">
                        {records.total}{" "}
                        {records.total === 1 ? "record" : "records"}
                    </Badge>
                </div>
                {isFiltered && onClearFilters && (
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={onClearFilters}
                        className="h-7 text-xs text-muted-foreground hover:text-foreground"
                    >
                        Clear search
                    </Button>
                )}
            </CardHeader>

            <CardContent className="relative p-0">
                <div className="relative overflow-hidden">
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

                    <div className="overflow-x-auto" aria-busy={isFetching}>
                        <Table>
                            <TableHeader className="sticky top-0 z-10 bg-card/95 backdrop-blur supports-[backdrop-filter]:bg-card/80">
                                <TableRow className="bg-muted/40 hover:bg-muted/40">
                                    <TableHead className="min-w-[220px]">
                                        Deceased
                                    </TableHead>
                                    <TableHead className="min-w-[180px]">
                                        Hospital / Morgue
                                    </TableHead>
                                    <TableHead className="w-[180px]">
                                        Driver
                                    </TableHead>
                                    <TableHead className="w-[190px]">
                                        Arrived
                                    </TableHead>
                                    <TableHead className="w-[150px] text-center">
                                        Certificate
                                    </TableHead>
                                    <TableHead className="w-[180px]">
                                        Client
                                    </TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {data.map((record) => {
                                    const profile = record.deceased_profile
                                    const fullName =
                                        `${profile?.f_name ?? ""} ${profile?.l_name ?? ""}`.trim() ||
                                        "Unnamed"
                                    const driver = record.driver
                                    const client = profile?.client

                                    return (
                                        <TableRow
                                            key={record.id}
                                            className={cn(
                                                "group cursor-pointer border-b border-l-2 border-l-transparent transition-colors",
                                                "hover:border-l-primary/60 hover:bg-muted/40 focus-visible:bg-muted/40 focus-visible:outline-none",
                                            )}
                                            tabIndex={0}
                                            role="button"
                                            aria-label={`View retrieval for ${fullName}`}
                                            aria-disabled={isFetching}
                                            onClick={() =>
                                                !isFetching && onOpen(record)
                                            }
                                            onKeyDown={(e) => {
                                                if (isFetching) return
                                                if (
                                                    e.key === "Enter" ||
                                                    e.key === " "
                                                ) {
                                                    e.preventDefault()
                                                    onOpen(record)
                                                }
                                            }}
                                        >
                                            <TableCell>
                                                <div className="flex items-center gap-3">
                                                    <Avatar className="h-9 w-9 shrink-0 ring-1 ring-border">
                                                        <AvatarFallback className="bg-primary/10 text-xs font-semibold text-primary">
                                                            {getInitials(
                                                                profile?.f_name,
                                                                profile?.l_name,
                                                            )}
                                                        </AvatarFallback>
                                                    </Avatar>
                                                    <div className="min-w-0">
                                                        <p className="truncate text-sm font-semibold leading-tight">
                                                            {fullName}
                                                        </p>
                                                        <p className="mt-0.5 truncate text-xs text-muted-foreground">
                                                            {profile?.sex
                                                                ? profile.sex
                                                                      .charAt(0)
                                                                      .toUpperCase() +
                                                                  profile.sex.slice(
                                                                      1,
                                                                  )
                                                                : "—"}
                                                            {profile?.dob &&
                                                                ` · Born ${new Date(
                                                                    profile.dob,
                                                                ).toLocaleDateString()}`}
                                                        </p>
                                                    </div>
                                                </div>
                                            </TableCell>

                                            <TableCell>
                                                <div className="flex items-center gap-1.5">
                                                    <MapPin className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                                                    <span className="truncate text-sm text-muted-foreground">
                                                        {record.hospital_or_morgue ||
                                                            "—"}
                                                    </span>
                                                </div>
                                            </TableCell>

                                            <TableCell>
                                                {driver ? (
                                                    <div className="flex items-center gap-1.5">
                                                        <User className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                                                        <span className="truncate text-sm">
                                                            {driver.f_name}{" "}
                                                            {driver.l_name}
                                                        </span>
                                                    </div>
                                                ) : (
                                                    <span className="text-sm text-muted-foreground">
                                                        Unassigned
                                                    </span>
                                                )}
                                            </TableCell>

                                            <TableCell>
                                                <div className="flex items-center gap-1.5 text-sm">
                                                    <Clock className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                                                    <span className="truncate">
                                                        {formatDateTime(
                                                            record.arrived_at,
                                                        )}
                                                    </span>
                                                </div>
                                            </TableCell>

                                            <TableCell className="text-center">
                                                <Badge
                                                    variant={
                                                        record.death_certificate_received
                                                            ? "default"
                                                            : "secondary"
                                                    }
                                                    className="gap-1 text-xs"
                                                >
                                                    {record.death_certificate_received && (
                                                        <BadgeCheck className="h-3 w-3" />
                                                    )}
                                                    {record.death_certificate_received
                                                        ? "Received"
                                                        : "Pending"}
                                                </Badge>
                                            </TableCell>

                                            <TableCell>
                                                {client ? (
                                                    <div className="flex items-center gap-1.5">
                                                        <UserPlus className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                                                        <span className="truncate text-sm">
                                                            {client.f_name}{" "}
                                                            {client.l_name}
                                                        </span>
                                                    </div>
                                                ) : (
                                                    <span className="text-sm text-muted-foreground">
                                                        Not linked
                                                    </span>
                                                )}
                                            </TableCell>
                                        </TableRow>
                                    )
                                })}
                            </TableBody>
                        </Table>
                    </div>
                </div>
            </CardContent>

            <div className="flex flex-col gap-3 border-t bg-muted/20 px-6 py-3 text-sm sm:flex-row sm:items-center sm:justify-between">
                <span className="text-xs text-muted-foreground">
                    Showing{" "}
                    <span className="font-medium tabular-nums text-foreground">
                        {records.from ?? 0}–{records.to ?? 0}
                    </span>{" "}
                    of{" "}
                    <span className="font-medium tabular-nums text-foreground">
                        {records.total}
                    </span>
                </span>

                <div className="flex items-center gap-2">
                    <Button
                        size="sm"
                        variant="outline"
                        className="h-8 gap-1"
                        disabled={!records.prev_page_url || isFetching}
                        onClick={() => handlePageChange(currentPage - 1)}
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
                        disabled={!records.next_page_url || isFetching}
                        onClick={() => handlePageChange(currentPage + 1)}
                    >
                        Next
                        <ChevronRight className="h-3.5 w-3.5" />
                    </Button>
                </div>
            </div>
        </Card>
    )
}

export default BodyRetrievalTable
