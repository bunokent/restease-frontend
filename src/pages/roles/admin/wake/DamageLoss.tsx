import * as React from "react"
import { useSearchParams, Link } from "react-router-dom"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table"
import {
    AlertTriangle,
    ChevronLeft,
    ChevronRight,
    Inbox,
    Loader2,
    Search,
    ShieldAlert,
    X,
} from "lucide-react"
import EmptyState from "@/components/EmptyState"
import type { DamageLossPagination } from "@/types/case.type"
import { fetchDamageLossReport } from "@/services/case.service"
import { extractApiError } from "@/lib/apiError"

const formatDateTime = (value?: string | null) => {
    if (!value) return "—"

    const date = new Date(value)
    if (Number.isNaN(date.getTime())) return "—"

    return `${date.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
    })}, ${date.toLocaleTimeString("en-US", {
        hour: "numeric",
        minute: "2-digit",
    })}`
}

const buildParams = (search: string, page: number) => {
    const params = new URLSearchParams()
    if (search) params.set("search", search)
    if (page > 1) params.set("page", String(page))
    const query = params.toString()
    return query ? `?${query}` : ""
}

/**
 * Admin-only report of every unit recorded as damaged or lost when equipment
 * is returned. Read-only — the admin uses it to decide what to do next.
 */
const DamageLossReport = () => {
    const [searchParams, setSearchParams] = useSearchParams()

    const searchTerm = searchParams.get("search") ?? ""
    const page = Number(searchParams.get("page") ?? "1") || 1

    const [inputValue, setInputValue] = React.useState(searchTerm)
    const [report, setReport] = React.useState<DamageLossPagination | null>(null)
    const [loading, setLoading] = React.useState(true)
    const [error, setError] = React.useState<string | null>(null)

    React.useEffect(() => {
        setInputValue(searchTerm)
    }, [searchTerm])

    const load = React.useCallback(async () => {
        setLoading(true)
        setError(null)

        try {
            const data = await fetchDamageLossReport(
                buildParams(searchTerm, page),
            )
            setReport(data)
        } catch (error) {
            setError(
                extractApiError(
                    error,
                    "Failed to load the damage and loss report.",
                ),
            )
        } finally {
            setLoading(false)
        }
    }, [searchTerm, page])

    React.useEffect(() => {
        void load()
    }, [load])

    const applySearch = (event: React.FormEvent) => {
        event.preventDefault()
        setSearchParams(buildParams(inputValue.trim(), 1).replace(/^\?/, ""))
    }

    const goToPage = (next: number) => {
        if (next < 1) return
        setSearchParams(buildParams(searchTerm, next).replace(/^\?/, ""))
    }

    const rows = report?.data ?? []
    const totals = report?.totals ?? { damaged: 0, lost: 0 }

    return (
        <div className="flex flex-col gap-6 p-6">
            {/* ---------- Header ---------- */}
            <div className="flex flex-wrap items-end justify-between gap-3">
                <div className="space-y-1">
                    <div className="flex items-center gap-2">
                        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-destructive/10 text-destructive">
                            <ShieldAlert className="h-4 w-4" />
                        </div>
                        <h1 className="text-xl font-semibold tracking-tight">
                            Damage &amp; Loss
                        </h1>
                    </div>
                    <p className="text-sm text-muted-foreground">
                        Every unit recorded as damaged or lost when equipment
                        was returned. Read-only.
                    </p>
                </div>
            </div>

            {/* ---------- Summary ---------- */}
            <div className="grid gap-4 sm:grid-cols-3">
                <StatCard
                    label="Units damaged"
                    value={totals.damaged}
                    accent="text-amber-600 dark:text-amber-400"
                />
                <StatCard
                    label="Units lost"
                    value={totals.lost}
                    accent="text-destructive"
                />
                <StatCard
                    label="Records"
                    value={report?.total ?? 0}
                    accent="text-foreground"
                />
            </div>

            {/* ---------- Table ---------- */}
            <Card>
                <CardHeader className="gap-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <CardTitle className="text-base">
                            Reported damage &amp; loss
                        </CardTitle>

                        <form
                            onSubmit={applySearch}
                            className="relative w-full sm:w-72"
                        >
                            <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                            <Input
                                value={inputValue}
                                onChange={(event) =>
                                    setInputValue(event.target.value)
                                }
                                placeholder="Search case no., item…"
                                className="pl-9"
                            />
                            {inputValue && (
                                <button
                                    type="button"
                                    aria-label="Clear search"
                                    onClick={() => {
                                        setInputValue("")
                                        setSearchParams("")
                                    }}
                                    className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-0.5 text-muted-foreground transition hover:text-foreground"
                                >
                                    <X className="h-3.5 w-3.5" />
                                </button>
                            )}
                        </form>
                    </div>
                </CardHeader>

                <CardContent className="p-0">
                    {loading ? (
                        <div className="flex items-center justify-center gap-2 py-16 text-sm text-muted-foreground">
                            <Loader2 className="h-4 w-4 animate-spin" />
                            Loading report…
                        </div>
                    ) : error ? (
                        <div className="flex flex-col items-center gap-3 py-16">
                            <p className="text-sm text-destructive">{error}</p>
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => void load()}
                            >
                                Try Again
                            </Button>
                        </div>
                    ) : rows.length === 0 ? (
                        <div className="py-16">
                            <EmptyState
                                icon={Inbox}
                                title="Nothing reported"
                                description={
                                    searchTerm
                                        ? `No damaged or lost equipment matches “${searchTerm}”.`
                                        : "No equipment has been recorded as damaged or lost yet."
                                }
                            />
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Reported</TableHead>
                                        <TableHead>Case No.</TableHead>
                                        <TableHead>Item</TableHead>
                                        <TableHead className="text-right">
                                            Damaged
                                        </TableHead>
                                        <TableHead className="text-right">
                                            Lost
                                        </TableHead>
                                        <TableHead>Notes</TableHead>
                                        <TableHead>Recorded by</TableHead>
                                        <TableHead>Returned by</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {rows.map((entry) => (
                                        <TableRow key={entry.id}>
                                            <TableCell className="whitespace-nowrap text-muted-foreground">
                                                {formatDateTime(
                                                    entry.returned_at,
                                                )}
                                            </TableCell>
                                            <TableCell className="font-medium">
                                                {entry.case_number ? (
                                                    <Link
                                                        to={`/admin/wake-schedule/${entry.funeral_case_id}`}
                                                        className="text-primary hover:underline"
                                                    >
                                                        {entry.case_number}
                                                    </Link>
                                                ) : (
                                                    "—"
                                                )}
                                            </TableCell>
                                            <TableCell>
                                                <div className="space-y-0.5">
                                                    <p className="font-medium text-foreground">
                                                        {entry.item_name ??
                                                            "Item"}
                                                    </p>
                                                    {(entry.description ||
                                                        entry.item_number) && (
                                                        <p className="text-xs text-muted-foreground">
                                                            {[
                                                                entry.description,
                                                                entry.item_number,
                                                            ]
                                                                .filter(Boolean)
                                                                .join(" · ")}
                                                        </p>
                                                    )}
                                                </div>
                                            </TableCell>
                                            <TableCell className="text-right">
                                                {entry.quantity_damaged > 0 ? (
                                                    <Badge
                                                        variant="outline"
                                                        className="border-transparent bg-amber-500/10 text-amber-600 dark:text-amber-400"
                                                    >
                                                        {entry.quantity_damaged}
                                                    </Badge>
                                                ) : (
                                                    <span className="text-muted-foreground">
                                                        —
                                                    </span>
                                                )}
                                            </TableCell>
                                            <TableCell className="text-right">
                                                {entry.quantity_lost > 0 ? (
                                                    <Badge
                                                        variant="outline"
                                                        className="border-transparent bg-destructive/10 text-destructive"
                                                    >
                                                        {entry.quantity_lost}
                                                    </Badge>
                                                ) : (
                                                    <span className="text-muted-foreground">
                                                        —
                                                    </span>
                                                )}
                                            </TableCell>
                                            <TableCell className="max-w-xs text-muted-foreground">
                                                {entry.notes ? (
                                                    entry.notes
                                                ) : (
                                                    <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400">
                                                        <AlertTriangle className="h-3 w-3" />
                                                        No note
                                                    </span>
                                                )}
                                            </TableCell>
                                            <TableCell className="whitespace-nowrap text-muted-foreground">
                                                {entry.reported_by ?? "—"}
                                            </TableCell>
                                            <TableCell className="whitespace-nowrap text-muted-foreground">
                                                {entry.returned_by ?? "—"}
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </div>
                    )}
                </CardContent>
            </Card>

            {/* ---------- Pagination ---------- */}
            {report && report.total > 0 && (
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <p className="text-xs text-muted-foreground">
                        Showing{" "}
                        <span className="font-medium text-foreground">
                            {report.from ?? 0}
                        </span>
                        –
                        <span className="font-medium text-foreground">
                            {report.to ?? 0}
                        </span>{" "}
                        of{" "}
                        <span className="font-medium text-foreground">
                            {report.total}
                        </span>
                    </p>

                    <div className="flex items-center gap-2">
                        <Button
                            variant="outline"
                            size="sm"
                            disabled={loading || page <= 1}
                            onClick={() => goToPage(page - 1)}
                        >
                            <ChevronLeft className="h-4 w-4" />
                            Previous
                        </Button>
                        <span className="text-xs text-muted-foreground">
                            Page {report.current_page} of {report.last_page}
                        </span>
                        <Button
                            variant="outline"
                            size="sm"
                            disabled={loading || page >= report.last_page}
                            onClick={() => goToPage(page + 1)}
                        >
                            Next
                            <ChevronRight className="h-4 w-4" />
                        </Button>
                    </div>
                </div>
            )}
        </div>
    )
}

const StatCard = ({
    label,
    value,
    accent,
}: {
    label: string
    value: number
    accent: string
}) => (
    <Card>
        <CardContent className="space-y-1 py-5">
            <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                {label}
            </p>
            <p className={`text-2xl font-semibold ${accent}`}>{value}</p>
        </CardContent>
    </Card>
)

export default DamageLossReport
