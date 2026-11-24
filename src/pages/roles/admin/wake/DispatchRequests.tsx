import * as React from "react"
import { useSearchParams, Link } from "react-router-dom"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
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
    Truck,
    X,
} from "lucide-react"
import EmptyState from "@/components/EmptyState"
import type {
    DamageLossPagination,
    DispatchChangePagination,
} from "@/types/case.type"
import {
    fetchDamageLossReport,
    fetchDispatchChanges,
} from "@/services/case.service"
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

type TabValue = "changes" | "damage-loss"

/**
 * Admin-only page for reviewing dispatch activity. The "Dispatch Changes"
 * tab shows exactly what the custodian modified during review (original
 * quantity → adjusted quantity). The "Damage & Loss" tab keeps the existing
 * report of units recorded as damaged or lost when equipment was returned.
 */
const AdminDispatchRequests = () => {
    const [searchParams, setSearchParams] = useSearchParams()

    const tab = (searchParams.get("tab") as TabValue) || "changes"
    const searchTerm = searchParams.get("search") ?? ""
    const page = Number(searchParams.get("page") ?? "1") || 1

    const [inputValue, setInputValue] = React.useState(searchTerm)
    const [changes, setChanges] = React.useState<DispatchChangePagination | null>(null)
    const [report, setReport] = React.useState<DamageLossPagination | null>(null)
    const [loading, setLoading] = React.useState(true)
    const [error, setError] = React.useState<string | null>(null)

    React.useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setInputValue(searchTerm)
    }, [searchTerm])

    const load = React.useCallback(async () => {
        setLoading(true)
        setError(null)

        try {
            const params = buildParams(searchTerm, page)
            if (tab === "changes") {
                setChanges(await fetchDispatchChanges(params))
            } else {
                setReport(await fetchDamageLossReport(params))
            }
        } catch (error) {
            setError(
                extractApiError(
                    error,
                    tab === "changes"
                        ? "Failed to load dispatch changes."
                        : "Failed to load the damage and loss report.",
                ),
            )
        } finally {
            setLoading(false)
        }
    }, [tab, searchTerm, page])

    React.useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        void load()
    }, [load])

    const applySearch = (event: React.FormEvent) => {
        event.preventDefault()
        const params = new URLSearchParams()
        params.set("tab", tab)
        if (inputValue.trim()) params.set("search", inputValue.trim())
        setSearchParams(params)
    }

    const goToPage = (next: number) => {
        if (next < 1) return
        const params = new URLSearchParams()
        params.set("tab", tab)
        if (searchTerm) params.set("search", searchTerm)
        if (next > 1) params.set("page", String(next))
        setSearchParams(params)
    }

    const changeTab = (value: string) => {
        const params = new URLSearchParams()
        params.set("tab", value)
        if (searchTerm) params.set("search", searchTerm)
        setSearchParams(params)
    }

    const clearSearch = () => {
        const params = new URLSearchParams()
        params.set("tab", tab)
        setInputValue("")
        setSearchParams(params)
    }

    const searchForm = (
        <form onSubmit={applySearch} className="relative w-full sm:w-72">
            <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
                value={inputValue}
                onChange={(event) => setInputValue(event.target.value)}
                placeholder={
                    tab === "changes"
                        ? "Search case no., item, reviewer…"
                        : "Search case no., item…"
                }
                className="pl-9"
            />
            {inputValue && (
                <button
                    type="button"
                    aria-label="Clear search"
                    onClick={clearSearch}
                    className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-0.5 text-muted-foreground transition hover:text-foreground"
                >
                    <X className="h-3.5 w-3.5" />
                </button>
            )}
        </form>
    )

    const loadingRow = (
        <div className="flex items-center justify-center gap-2 py-16 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" />
            Loading…
        </div>
    )

    const errorRow = (
        <div className="flex flex-col items-center gap-3 py-16">
            <p className="text-sm text-destructive">{error}</p>
            <Button variant="outline" size="sm" onClick={() => void load()}>
                Try Again
            </Button>
        </div>
    )

    const pagination = (paginator: DispatchChangePagination | DamageLossPagination | null) => {
        if (!paginator || paginator.total === 0) return null
        return (
            <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-muted-foreground">
                    Showing{" "}
                    <span className="font-medium text-foreground">
                        {paginator.from ?? 0}
                    </span>
                    –
                    <span className="font-medium text-foreground">
                        {paginator.to ?? 0}
                    </span>{" "}
                    of{" "}
                    <span className="font-medium text-foreground">
                        {paginator.total}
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
                        Page {paginator.current_page} of {paginator.last_page}
                    </span>
                    <Button
                        variant="outline"
                        size="sm"
                        disabled={loading || page >= paginator.last_page}
                        onClick={() => goToPage(page + 1)}
                    >
                        Next
                        <ChevronRight className="h-4 w-4" />
                    </Button>
                </div>
            </div>
        )
    }

    const changeRows = changes?.data ?? []
    const damageRows = report?.data ?? []

    return (
        <div className="flex flex-col gap-6 p-6">
            {/* ---------- Header ---------- */}
            <div className="flex flex-wrap items-end justify-between gap-3">
                <div className="space-y-1">
                    <div className="flex items-center gap-2">
                        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                            <Truck className="h-4 w-4" />
                        </div>
                        <h1 className="text-xl font-semibold tracking-tight">
                            Dispatch Requests
                        </h1>
                    </div>
                    <p className="text-sm text-muted-foreground">
                        Review changes the custodian made to equipment dispatch
                        requests, and reported damage or loss on returns.
                        Read-only.
                    </p>
                </div>
            </div>

            <Tabs value={tab} onValueChange={changeTab}>
                <TabsList>
                    <TabsTrigger value="changes">Dispatch Changes</TabsTrigger>
                    <TabsTrigger value="damage-loss">Damage &amp; Loss</TabsTrigger>
                </TabsList>

                {/* ---------- Dispatch Changes tab ---------- */}
                <TabsContent value="changes" className="mt-4 space-y-4">
                    <Card>
                        <CardHeader className="gap-4">
                            <div className="flex flex-wrap items-center justify-between gap-3">
                                <CardTitle className="text-base">
                                    Modified dispatch requests
                                </CardTitle>
                                {searchForm}
                            </div>
                        </CardHeader>
                        <CardContent className="p-0">
                            {loading ? (
                                loadingRow
                            ) : error ? (
                                errorRow
                            ) : changeRows.length === 0 ? (
                                <div className="py-16">
                                    <EmptyState
                                        icon={Inbox}
                                        title="No dispatch changes"
                                        description={
                                            searchTerm
                                                ? `No dispatch changes match “${searchTerm}”.`
                                                : "The custodian has not changed or removed any dispatch quantities yet."
                                        }
                                    />
                                </div>
                            ) : (
                                <div className="overflow-x-auto">
                                    <Table>
                                        <TableHeader>
                                            <TableRow>
                                                <TableHead>Reviewed</TableHead>
                                                <TableHead>Case No.</TableHead>
                                                <TableHead>Item</TableHead>
                                                <TableHead className="text-right">
                                                    Previous Qty
                                                </TableHead>
                                                <TableHead className="text-right">
                                                    Actual Qty
                                                </TableHead>
                                                <TableHead>Status</TableHead>
                                                <TableHead>Changed by</TableHead>
                                                <TableHead>Feedback</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {changeRows.map((entry) => (
                                                <TableRow key={entry.id}>
                                                    <TableCell className="whitespace-nowrap text-muted-foreground">
                                                        {formatDateTime(entry.reviewed_at)}
                                                    </TableCell>
                                                    <TableCell className="font-medium">
                                                        <div className="space-y-0.5">
                                                            <Link
                                                                to={`/admin/wake-schedule/${entry.funeral_case_id}`}
                                                                className="text-primary hover:underline"
                                                            >
                                                                {entry.case_number ?? "—"}
                                                            </Link>
                                                            {entry.deceased_name && (
                                                                <p className="text-xs text-muted-foreground">
                                                                    {entry.deceased_name}
                                                                </p>
                                                            )}
                                                        </div>
                                                    </TableCell>
                                                    <TableCell>
                                                        <div className="space-y-0.5">
                                                            <p className="font-medium text-foreground">
                                                                {entry.item_name ?? "Item"}
                                                            </p>
                                                            {(entry.description || entry.item_number) && (
                                                                <p className="text-xs text-muted-foreground">
                                                                    {[entry.description, entry.item_number]
                                                                        .filter(Boolean)
                                                                        .join(" · ")}
                                                                </p>
                                                            )}
                                                        </div>
                                                    </TableCell>
                                                    <TableCell className="text-right whitespace-nowrap text-muted-foreground">
                                                        {entry.previous_quantity}
                                                    </TableCell>
                                                    <TableCell className="text-right whitespace-nowrap">
                                                        {entry.quantity === 0 ? (
                                                            <span className="text-destructive font-medium">
                                                                0
                                                            </span>
                                                        ) : (
                                                            <>
                                                                <span className="text-muted-foreground line-through">
                                                                    {entry.previous_quantity}
                                                                </span>{" "}
                                                                <span className="text-amber-600 font-medium dark:text-amber-400">
                                                                    → {entry.quantity}
                                                                </span>{" "}
                                                                {entry.unit ?? ""}
                                                            </>
                                                        )}
                                                    </TableCell>
                                                    <TableCell className="whitespace-nowrap">
                                                        <Badge
                                                            variant={
                                                                entry.status === "cancelled"
                                                                    ? "secondary"
                                                                    : entry.status === "pending"
                                                                    ? "default"
                                                                    : "outline"
                                                            }
                                                        >
                                                            {entry.status}
                                                        </Badge>
                                                    </TableCell>
                                                    <TableCell className="whitespace-nowrap text-muted-foreground">
                                                        {entry.reviewed_by ?? "—"}
                                                    </TableCell>
                                                    <TableCell className="max-w-xs text-muted-foreground">
                                                        {entry.custodian_feedback ?? "—"}
                                                    </TableCell>
                                                </TableRow>
                                            ))}
                                        </TableBody>
                                    </Table>
                                </div>
                            )}
                        </CardContent>
                    </Card>
                    {pagination(changes)}
                </TabsContent>

                {/* ---------- Damage & Loss tab (existing report) ---------- */}
                <TabsContent value="damage-loss" className="mt-4 space-y-4">
                    <div className="grid gap-4 sm:grid-cols-3">
                        <StatCard
                            label="Units damaged"
                            value={report?.totals?.damaged ?? 0}
                            accent="text-amber-600 dark:text-amber-400"
                        />
                        <StatCard
                            label="Units lost"
                            value={report?.totals?.lost ?? 0}
                            accent="text-destructive"
                        />
                        <StatCard
                            label="Records"
                            value={report?.total ?? 0}
                            accent="text-foreground"
                        />
                    </div>

                    <Card>
                        <CardHeader className="gap-4">
                            <div className="flex flex-wrap items-center justify-between gap-3">
                                <CardTitle className="text-base">
                                    Reported damage &amp; loss
                                </CardTitle>
                                {searchForm}
                            </div>
                        </CardHeader>
                        <CardContent className="p-0">
                            {loading ? (
                                loadingRow
                            ) : error ? (
                                errorRow
                            ) : damageRows.length === 0 ? (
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
                                            {damageRows.map((entry) => (
                                                <TableRow key={entry.id}>
                                                    <TableCell className="whitespace-nowrap text-muted-foreground">
                                                        {formatDateTime(entry.returned_at)}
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
                                                                {entry.item_name ?? "Item"}
                                                            </p>
                                                            {(entry.description || entry.item_number) && (
                                                                <p className="text-xs text-muted-foreground">
                                                                    {[entry.description, entry.item_number]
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
                                                            <span className="text-muted-foreground">—</span>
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
                                                            <span className="text-muted-foreground">—</span>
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
                    {pagination(report)}
                </TabsContent>
            </Tabs>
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

export default AdminDispatchRequests
