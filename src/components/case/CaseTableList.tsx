import * as React from "react"
import { Link } from "react-router-dom"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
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
    Wallet,
} from "lucide-react"
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table"
import type { FuneralCase } from "@/types/case.type"
import EmptyState from "@/components/EmptyState"

/* ============================================================
 * PROPS
 * ============================================================ */

interface Props {
    cases: FuneralCase[]
    setOpenView: React.Dispatch<React.SetStateAction<boolean>>
    setCurrentCase: React.Dispatch<React.SetStateAction<FuneralCase | null>>
    onRefresh?: () => void
    searchTerm?: string
    statusFilter?: string
    onClearFilters?: () => void
    onCreate?: () => void
}

/* ============================================================
 * HELPERS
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
    // Handles both "14:30:00" and "02:30 PM"
    if (/\b(AM|PM)\b/i.test(value)) return value
    const [hStr, mStr] = value.split(":")
    const h = Number(hStr)
    if (isNaN(h)) return value
    const meridiem = h >= 12 ? "PM" : "AM"
    const h12 = h % 12 === 0 ? 12 : h % 12
    return `${h12}:${mStr?.slice(0, 2) ?? "00"} ${meridiem}`
}

/**
 * Returns a human hint like "in 3 days", "today", "5 days ago".
 * Returns null if no date or unparseable.
 */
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
        case "declined":
        case "cancelled":
            return "bg-red-500"
        default:
            return "bg-muted-foreground"
    }
}

const intermentIcon = (type?: string) =>
    type === "cremation" ? Flame : Archive

/* ============================================================
 * MAIN
 * ============================================================ */

const FuneralCaseTableList = ({
    cases,
    setOpenView,
    setCurrentCase,
    searchTerm = "",
    statusFilter = "all",
    onClearFilters,
    onCreate,
}: Props) => {
    const isFiltered = Boolean(searchTerm) || statusFilter !== "all"

    const openCase = React.useCallback(
        (funeralCase: FuneralCase) => {
            setCurrentCase(funeralCase)
            setOpenView(true)
        },
        [setCurrentCase, setOpenView],
    )

    /* ---------- Empty states ---------- */
    if (!cases || cases.length === 0) {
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

    return (
        <Card className="border bg-card text-card-foreground shadow-sm">
            <CardHeader className="pb-3 px-6">
                <div className="flex items-center justify-between gap-3">
                    <CardTitle className="text-lg font-semibold">
                        Funeral Cases
                        <span className="ml-2 text-sm font-normal text-muted-foreground">
                            ({cases.length}{" "}
                            {cases.length === 1 ? "case" : "cases"})
                        </span>
                    </CardTitle>
                    {isFiltered && onClearFilters && (
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={onClearFilters}
                            className="text-xs"
                        >
                            Clear filters
                        </Button>
                    )}
                </div>
            </CardHeader>

            <CardContent className="p-0">
                <div className="overflow-x-auto">
                    <Table>
                        <TableHeader>
                            <TableRow className="bg-muted/50 hover:bg-muted/50">
                                <TableHead className="min-w-[220px]">
                                    Deceased
                                </TableHead>
                                <TableHead className="w-[150px]">Case #</TableHead>
                                <TableHead className="w-[200px]">
                                    Interment
                                </TableHead>
                                <TableHead className="min-w-[180px]">
                                    Location
                                </TableHead>
                                <TableHead className="text-center w-[120px]">
                                    Type
                                </TableHead>
                                <TableHead className="text-center w-[140px]">
                                    Status
                                </TableHead>
                                <TableHead className="text-right w-[70px]">
                                    <span className="sr-only">Actions</span>
                                </TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {cases.map((funeralCase, index) => {
                                const profile = funeralCase.deceased_profile
                                const fullName =
                                    `${profile?.f_name || ""} ${profile?.l_name || ""}`.trim() ||
                                    "Unnamed"
                                const status = funeralCase.status || "pending"
                                const TypeIcon = intermentIcon(
                                    funeralCase.interment_type,
                                )
                                const dayHint = relativeDayHint(
                                    funeralCase.interment_date,
                                )

                                return (
                                    <TableRow
                                        key={funeralCase.id}
                                        className="group cursor-pointer transition-colors hover:bg-muted/40 focus-visible:bg-muted/40 focus-visible:outline-none"
                                        tabIndex={0}
                                        role="button"
                                        aria-label={`View case ${funeralCase.case_number} for ${fullName}`}
                                        onClick={() => openCase(funeralCase)}
                                        onKeyDown={(e) => {
                                            if (
                                                e.key === "Enter" ||
                                                e.key === " "
                                            ) {
                                                e.preventDefault()
                                                openCase(funeralCase)
                                            }
                                        }}
                                    >
                                        {/* Deceased */}
                                        <TableCell>
                                            <div className="flex items-center gap-3">
                                                <Avatar className="h-9 w-9 ring-1 ring-border">
                                                    <AvatarFallback className="bg-primary/10 text-primary text-xs font-semibold">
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
                                                        {capitalize(profile?.sex)}
                                                        {profile?.dob &&
                                                            ` · Born ${formatDate(profile.dob)}`}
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

                                        {/* Interment date/time */}
                                        <TableCell>
                                            <div className="flex flex-col gap-0.5">
                                                <div className="flex items-center gap-1.5 text-sm">
                                                    <CalendarDays className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                                                    <span className="font-medium">
                                                        {formatDate(
                                                            funeralCase.interment_date,
                                                        )}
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
                                                            {formatTime(
                                                                funeralCase.interment_time,
                                                            )}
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
                                                    {funeralCase.interment_place ||
                                                        "—"}
                                                </span>
                                            </div>
                                        </TableCell>

                                        {/* Type */}
                                        <TableCell className="text-center">
                                            <Badge
                                                variant="secondary"
                                                className="gap-1 text-xs capitalize"
                                            >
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
                                                    className={`h-1.5 w-1.5 rounded-full ${statusDot(
                                                        status,
                                                    )}`}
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
                                                className="inline-flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground opacity-0 transition-all hover:bg-accent hover:text-foreground group-hover:opacity-100 focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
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
            </CardContent>
        </Card>
    )
}

export default FuneralCaseTableList