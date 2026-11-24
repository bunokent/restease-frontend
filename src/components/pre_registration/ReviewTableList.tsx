import { Ban, ClipboardCheck, Clock3, Eye, Loader2, RefreshCw, Search, XCircle } from "lucide-react"
import type { LucideIcon } from "lucide-react"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table"
import EmptyState from "@/components/EmptyState"
import { cn } from "@/lib/utils"
import type {
    ApplicantType,
    PreRegistration,
    PreRegistrationStatus,
} from "@/types/pre-registration.type"
import { QUEUE_COPY } from "./queueCopy"

interface Props {
    applicantType: ApplicantType
    items: PreRegistration[]
    status: string
    searchTerm: string
    loading: boolean
    error: string | null
    onRetry: () => void
    onClearFilters: () => void
    onReview: (item: PreRegistration) => void
}

const STATUS_STYLES: Record<
    PreRegistrationStatus,
    { className: string; icon: LucideIcon }
> = {
    pending: {
        className: "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-300",
        icon: Clock3,
    },
    approved: {
        className: "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300",
        icon: ClipboardCheck,
    },
    rejected: {
        className: "border-red-200 bg-red-50 text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300",
        icon: XCircle,
    },
    cancelled: {
        className: "border-zinc-200 bg-zinc-100 text-zinc-700 dark:border-zinc-700 dark:bg-zinc-800/50 dark:text-zinc-200",
        icon: Ban,
    },
}

const initials = (name?: string | null) => {
    const parts = (name ?? "").trim().split(/\s+/).filter(Boolean)
    if (parts.length === 0) return "PR"
    return `${parts[0][0]}${parts.length > 1 ? parts[parts.length - 1][0] : ""}`.toUpperCase()
}

const formatTerms = (item: PreRegistration) =>
    item.payment_frequency === "monthly"
        ? `Monthly · ${item.installment_term ?? "—"} yr(s)`
        : "One-time payment"

export default function ReviewTableList({
    applicantType,
    items,
    status,
    searchTerm,
    loading,
    error,
    onRetry,
    onClearFilters,
    onReview,
}: Props) {
    const copy = QUEUE_COPY[applicantType]
    const isFiltered = Boolean(searchTerm.trim()) || status !== "pending"

    if (error) {
        return (
            <EmptyState
                icon={RefreshCw}
                title={copy.loadErrorTitle}
                description={error}
                action={
                    <Button variant="outline" onClick={onRetry}>
                        Try again
                    </Button>
                }
            />
        )
    }

    if (loading && items.length === 0) {
        return (
            <Card className="gap-0 py-0">
                <CardContent className="flex items-center justify-center gap-2 py-16 text-sm text-muted-foreground">
                    <Loader2 className="h-5 w-5 animate-spin" />
                    {copy.loadingText}
                </CardContent>
            </Card>
        )
    }

    if (items.length === 0) {
        return (
            <EmptyState
                icon={isFiltered ? Search : ClipboardCheck}
                title={isFiltered ? "No matches found" : "Nothing to review"}
                description={
                    isFiltered
                        ? copy.filteredEmptyDescription
                        : copy.emptyDescription
                }
                action={
                    isFiltered ? (
                        <Button variant="outline" onClick={onClearFilters}>
                            Clear filters
                        </Button>
                    ) : undefined
                }
            />
        )
    }

    return (
        <Card className="gap-0 overflow-hidden py-0 shadow-sm">
            <CardHeader className="flex flex-col gap-2 border-b bg-muted/20 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-3">
                    <CardTitle className="text-base font-semibold">Review queue</CardTitle>
                    <Badge variant="secondary" className="rounded-full font-normal">
                        {items.length} {items.length === 1 ? "request" : "requests"}
                    </Badge>
                </div>
                {isFiltered && (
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

            <CardContent className="relative p-0">
                <div
                    role="status"
                    aria-live="polite"
                    aria-hidden={!loading}
                    className={cn(
                        "pointer-events-none absolute inset-0 z-20 flex items-center justify-center bg-background/60 backdrop-blur-[1px] transition-opacity",
                        loading ? "opacity-100" : "opacity-0"
                    )}
                >
                    <div className="flex items-center gap-2 rounded-full border bg-background px-3 py-1.5 shadow-sm">
                        <Loader2 className="h-3.5 w-3.5 animate-spin text-muted-foreground" />
                        <span className="text-xs font-medium text-muted-foreground">Loading…</span>
                    </div>
                </div>

                <div className="overflow-x-auto" aria-busy={loading}>
                    <Table>
                        <TableHeader className="sticky top-0 z-10 bg-card/95 backdrop-blur">
                            <TableRow className="border-b bg-muted/40 hover:bg-muted/40">
                                <TableHead className="pl-6 text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                                    Applicant
                                </TableHead>
                                <TableHead className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                                    Package
                                </TableHead>
                                <TableHead className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                                    Terms
                                </TableHead>
                                <TableHead className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                                    Submitted
                                </TableHead>
                                <TableHead className="text-center text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                                    Status
                                </TableHead>
                                <TableHead className="pr-6 text-right text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                                    Action
                                </TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {items.map((item) => {
                                const statusStyle = STATUS_STYLES[item.status]
                                const StatusIcon = statusStyle?.icon ?? Clock3
                                const isPending = item.status === "pending"

                                return (
                                    <TableRow
                                        key={item.id}
                                        className="group cursor-pointer border-b transition-colors hover:bg-muted/40 focus-visible:bg-muted/40 focus-visible:outline-none"
                                        tabIndex={0}
                                        role="button"
                                        aria-label={`${isPending ? "Review" : "View"} ${item.applicant_name ?? "pre-registration"}`}
                                        onClick={() => !loading && onReview(item)}
                                        onKeyDown={(event) => {
                                            if (loading) return
                                            if (event.key === "Enter" || event.key === " ") {
                                                event.preventDefault()
                                                onReview(item)
                                            }
                                        }}
                                    >
                                        <TableCell className="pl-6">
                                            <div className="flex items-center gap-3">
                                                <Avatar className="h-9 w-9 shrink-0">
                                                    <AvatarFallback className="bg-primary/10 text-xs font-medium text-primary">
                                                        {initials(item.applicant_name)}
                                                    </AvatarFallback>
                                                </Avatar>
                                                <div className="min-w-0">
                                                    <p className="truncate text-sm font-medium">
                                                        {item.applicant_name ?? "Unnamed applicant"}
                                                    </p>
                                                    <p className="max-w-[200px] truncate text-xs text-muted-foreground">
                                                        {item.email || item.contact_number || "—"}
                                                    </p>
                                                    {item.status === "cancelled" && item.cancellation_reason && (
                                                        <p
                                                            className="max-w-[200px] truncate text-xs text-muted-foreground"
                                                            title={item.cancellation_reason}
                                                        >
                                                            Cancelled: {item.cancellation_reason}
                                                        </p>
                                                    )}
                                                </div>
                                            </div>
                                        </TableCell>
                                        <TableCell>
                                            <p className="text-sm font-medium">
                                                {item.service_package?.name ?? "—"}
                                            </p>
                                            {item.service_package && (
                                                <p className="text-xs text-muted-foreground">
                                                    ₱{item.service_package.price.toLocaleString()}
                                                </p>
                                            )}
                                        </TableCell>
                                        <TableCell className="text-sm text-muted-foreground">
                                            {formatTerms(item)}
                                        </TableCell>
                                        <TableCell className="text-xs text-muted-foreground">
                                            {item.created_at}
                                        </TableCell>
                                        <TableCell className="text-center">
                                            <Badge
                                                variant="outline"
                                                className={cn("gap-1 capitalize", statusStyle?.className)}
                                            >
                                                <StatusIcon className="h-3 w-3" />
                                                {item.status}
                                            </Badge>
                                        </TableCell>
                                        <TableCell
                                            className="pr-6 text-right"
                                            onClick={(event) => event.stopPropagation()}
                                        >
                                            <Button
                                                size="sm"
                                                variant={isPending ? "default" : "outline"}
                                                className="h-8 gap-1.5 text-xs"
                                                onClick={() => onReview(item)}
                                                disabled={loading}
                                            >
                                                <Eye className="h-3.5 w-3.5" />
                                                {isPending ? "Review" : "View"}
                                            </Button>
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
