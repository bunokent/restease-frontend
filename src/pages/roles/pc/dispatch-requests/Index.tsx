import { useCallback, useEffect, useState } from "react"
import { useSearchParams } from "react-router-dom"
import {
    AlertCircle,
    CheckCircle2,
    ChevronDown,
    Clock,
    Loader2,
    Package,
    Search,
    Truck,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { cn } from "@/lib/utils"
import {
    fetchAllPendingEquipmentRequests,
    fetchDeliverers,
    reviewPendingCaseRequests,
} from "@/services/case.service"
import type { FuneralCaseEquipmentDispatch, DelivererOption, ReviewEquipmentPayload } from "@/types/case.type"
import { extractApiError } from "@/lib/apiError"
import { toast } from "sonner"

const formatDateTime = (value?: string | null) => {
    if (!value) return "—"
    const date = new Date(value)
    if (Number.isNaN(date.getTime())) return "—"
    return date.toLocaleString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    })
}

const STATUS_CONFIG: Record<string, { label: string; className: string }> = {
    pending: {
        label: "Pending Review",
        className: "bg-yellow-100 text-yellow-800 border-yellow-200",
    },
    dispatched: {
        label: "Dispatched",
        className: "bg-blue-500/10 text-blue-700 border-blue-200",
    },
    partially_returned: {
        label: "Partially Returned",
        className: "bg-amber-500/10 text-amber-700 border-amber-200",
    },
    returned: {
        label: "Returned",
        className: "bg-emerald-500/10 text-emerald-700 border-emerald-200",
    },
}

interface PendingCase {
    funeral_case_id: string
    case_number: string | null
    deceased_name: string | null
    created_at: string | null
    dispatches: FuneralCaseEquipmentDispatch[]
}

const DispatchRequestsIndex = () => {
    const [searchParams] = useSearchParams()
    const [cases, setCases] = useState<PendingCase[]>([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)
    const [searchTerm, setSearchTerm] = useState(() => searchParams.get("search") ?? "")

    const [showReviewDialog, setShowReviewDialog] = useState(false)
    const [selectedCase, setSelectedCase] = useState<PendingCase | null>(null)
    const [reviewSubmitting, setReviewSubmitting] = useState(false)
    const [reviewAction, setReviewAction] = useState<"approve" | "changes">("approve")
    const [reviewFeedback, setReviewFeedback] = useState("")
    const [selectedDelivererId, setSelectedDelivererId] = useState<string>("")
    const [quantityOverrides, setQuantityOverrides] = useState<Record<string, number>>({})
    const [deliverers, setDeliverers] = useState<DelivererOption[]>([])
    const [deliverersLoading, setDeliverersLoading] = useState(false)

    const loadCases = useCallback(async () => {
        setLoading(true)
        setError(null)
        try {
            const data = await fetchAllPendingEquipmentRequests()
            setCases(data.cases)
        } catch (err) {
            setError(extractApiError(err, "Failed to load equipment dispatch requests."))
        } finally {
            setLoading(false)
        }
    }, [])

    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        void loadCases()
    }, [loadCases])

    useEffect(() => {
        let cancelled = false

        const loadDeliverers = async () => {
            setDeliverersLoading(true)
            try {
                const data = await fetchDeliverers()
                if (!cancelled) setDeliverers(data)
            } catch (err) {
                if (!cancelled) {
                    console.error("Failed to load deliverers:", err)
                    setDeliverers([])
                }
            } finally {
                if (!cancelled) setDeliverersLoading(false)
            }
        }

        void loadDeliverers()

        return () => {
            cancelled = true
        }
    }, [])

    const filteredCases = cases.filter((c) => {
        const term = searchTerm.toLowerCase()
        return (
            (c.case_number ?? "").toLowerCase().includes(term) ||
            (c.deceased_name ?? "").toLowerCase().includes(term) ||
            c.dispatches.some((d) => (d.item_name ?? "").toLowerCase().includes(term))
        )
    })

    const handleReview = async () => {
        if (!selectedCase) return

        setReviewSubmitting(true)
        try {
            const items = Object.entries(quantityOverrides)
                .filter(([, quantity]) => quantity > 0)
                .map(([itemDetailId, quantity]) => ({
                    item_detail_id: itemDetailId,
                    quantity,
                }))

            const payload: ReviewEquipmentPayload = {
                action: reviewAction,
                feedback: reviewAction === "changes" ? reviewFeedback : null,
                dispatched_by: reviewAction === "approve" ? selectedDelivererId : null,
                ...(reviewAction === "changes" && items.length > 0 ? { items } : {}),
            }

            await reviewPendingCaseRequests(selectedCase.funeral_case_id, payload)

            toast.success(
                reviewAction === "approve"
                    ? "All dispatch requests approved."
                    : "Changes requested for all items."
            )

            setShowReviewDialog(false)
            setSelectedCase(null)
            setReviewAction("approve")
            setReviewFeedback("")
            setSelectedDelivererId("")
            setQuantityOverrides({})
            await loadCases()
        } catch (error) {
            toast.error(extractApiError(error, "Failed to review dispatch requests."))
        } finally {
            setReviewSubmitting(false)
        }
    }

    if (loading) {
        return (
            <div className="flex h-full items-center justify-center">
                <Loader2 className="h-6 w-6 animate-spin" />
                <span className="ml-2 text-sm text-muted-foreground">Loading requests…</span>
            </div>
        )
    }

    if (error) {
        return (
            <div className="flex flex-col items-center justify-center text-center py-20">
                <AlertCircle className="h-8 w-8 text-destructive" />
                <h2 className="mt-2 text-sm font-medium">{error}</h2>
                <Button
                    variant="outline"
                    size="sm"
                    onClick={() => void loadCases()}
                >
                    Try Again
                </Button>
            </div>
        )
    }

    if (filteredCases.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center text-center py-20">
                <Package className="h-8 w-8 text-muted-foreground" />
                <h2 className="mt-2 text-sm font-medium">No pending requests</h2>
                <p className="mt-1 text-xs text-muted-foreground">
                    There are no equipment dispatch requests awaiting review.
                </p>
            </div>
        )
    }

    return (
        <div className="container mx-auto p-6">
            <div className="relative overflow-hidden rounded-2xl border bg-gradient-to-br from-muted/60 via-background to-background p-6 sm:p-8">
                <div
                    aria-hidden
                    className="pointer-events-none absolute -top-16 -right-16 h-48 w-48 rounded-full bg-primary opacity-20 blur-3xl"
                />
                <div className="relative flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
                    <div className="space-y-3">
                        <div>
                            <p className="text-xs font-medium tracking-[0.2em] text-muted-foreground uppercase">
                                Equipment Dispatch Requests
                            </p>
                            <h1 className="mt-1 flex items-center gap-3 text-3xl font-semibold tracking-tight sm:text-4xl">
                                <Truck className={cn("h-7 w-7 text-primary sm:h-8 sm:w-8")} />
                                Dispatch Requests
                            </h1>
                        </div>
                        <p className="max-w-xl text-sm text-muted-foreground">
                            Review pending wake equipment dispatch requests grouped by
                            funeral case. Approve or request changes for all items in a
                            case at once, and assign a driver/rider to deliver them.
                        </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                        <Button
                            variant="outline"
                            size="icon"
                            onClick={() => void loadCases()}
                            disabled={loading}
                            aria-label="Refresh requests"
                        >
                            <Clock className={cn("h-4 w-4", loading && "animate-spin")} />
                        </Button>
                    </div>
                </div>
            </div>

            <div className="mt-6 flex flex-col gap-4">
                {/* Search */}
                <div className="relative w-full sm:w-72">
                    <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                        id="search"
                        placeholder="Search case no., deceased name, or item…"
                        value={searchTerm}
                        onChange={(event) => setSearchTerm(event.target.value)}
                        className="pl-9"
                    />
                </div>

                {/* Cases table */}
                <Card>
                    <CardHeader>
                        <CardTitle>Pending Cases ({filteredCases.length})</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="overflow-x-auto">
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Case No.</TableHead>
                                        <TableHead>Deceased</TableHead>
                                        <TableHead className="text-right">Items</TableHead>
                                        <TableHead className="text-right">Created</TableHead>
                                        <TableHead className="text-right">Action</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {filteredCases.map((c) => (
                                        <TableRow
                                            key={c.funeral_case_id}
                                            className="hover:bg-muted/50 transition-colors cursor-pointer group"
                                            onClick={() => {
                                                setSelectedCase(c)
                                                setShowReviewDialog(true)
                                                setReviewAction("approve")
                                                setReviewFeedback("")
                                                setSelectedDelivererId("")
                                                setQuantityOverrides({})
                                            }}
                                        >
                                            <TableCell className="font-medium whitespace-nowrap">
                                                {c.case_number ?? "—"}
                                            </TableCell>
                                            <TableCell className="text-muted-foreground">
                                                {c.deceased_name ?? "—"}
                                            </TableCell>
                                            <TableCell className="text-right text-muted-foreground">
                                                {c.dispatches.length}
                                            </TableCell>
                                            <TableCell className="text-muted-foreground whitespace-nowrap">
                                                {formatDateTime(c.created_at)}
                                            </TableCell>
                                            <TableCell className="text-right">
                                                <span className="text-xs text-muted-foreground">
                                                    Click to review
                                                </span>
                                                <ChevronDown className="ml-1 h-3 w-3 text-muted-foreground" />
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </div>
                    </CardContent>
                </Card>
            </div>

            {/* Review Dialog */}
            <Dialog open={showReviewDialog} onOpenChange={setShowReviewDialog}>
                <DialogContent className="sm:max-w-[600px]">
                    <DialogHeader>
                        <DialogTitle>Review Dispatch Requests</DialogTitle>
                        <DialogDescription>
                            Review all pending items for case{" "}
                            <span className="font-medium">{selectedCase?.case_number}</span>
                            . Choose action and assign a driver/rider.
                        </DialogDescription>
                    </DialogHeader>

                    <div className="space-y-4">
                        {/* Items preview */}
                        <div className="border rounded-lg p-4 bg-muted/50">
                            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-3">
                                Items ({selectedCase?.dispatches.length ?? 0})
                            </p>
                            <div className="space-y-2 max-h-60 overflow-y-auto">
                                {selectedCase?.dispatches.map((d) => (
                                    <div key={d.id} className="flex items-center justify-between py-1.5 border-b border-muted/20 last:border-0">
                                        <div className="flex-1 min-w-0">
                                            <p className="text-sm font-medium text-foreground truncate">
                                                {d.item_name ?? "—"}
                                            </p>
                                            <p className="text-xs text-muted-foreground truncate">
                                                {d.unit ?? "—"} × {d.quantity}
                                            </p>
                                        </div>
                                        {reviewAction === "changes" && (
                                            <Input
                                                type="number"
                                                min="1"
                                                step="1"
                                                aria-label={`New quantity for ${d.item_name ?? d.id}`}
                                                placeholder={String(d.quantity)}
                                                value={quantityOverrides[d.id] ?? ""}
                                                onChange={(event) => {
                                                    setQuantityOverrides((prev) => {
                                                        const next = { ...prev }
                                                        const value = event.target.value
                                                        if (value === "") {
                                                            delete next[d.id]
                                                        } else {
                                                            next[d.id] = Number(value)
                                                        }
                                                        return next
                                                    })
                                                }}
                                                className="ml-2 h-8 w-20 shrink-0"
                                                disabled={reviewSubmitting}
                                            />
                                        )}
                                        <span className="text-right text-xs font-medium">
                                            {STATUS_CONFIG[d.status]?.label ?? d.status}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Custodian feedback (if any) */}
                        {selectedCase?.dispatches.some((d) => d.custodian_feedback) && (
                            <div className="space-y-1 p-3 bg-amber-50 border border-amber-200 rounded">
                                <p className="text-xs font-medium text-amber-800 uppercase tracking-wider">
                                    Custodian Feedback
                                </p>
                                <p className="text-sm text-amber-700">
                                    {selectedCase.dispatches
                                        .map((d) => d.custodian_feedback)
                                        .filter(Boolean)
                                        .join("; ")}
                                </p>
                            </div>
                        )}

                        {/* Review action */}
                        <div className="space-y-2">
                            <Label>Review Action</Label>
                            <div className="flex items-center gap-2">
                                <input
                                    id="review-approve"
                                    type="radio"
                                    value="approve"
                                    checked={reviewAction === "approve"}
                                    onChange={() => setReviewAction("approve")}
                                    className="peer h-4 w-4 cursor-pointer text-primary"
                                />
                                <Label htmlFor="review-approve" className="cursor-pointer flex items-center gap-1">
                                    <CheckCircle2 className="h-3.5 w-3.5" />
                                    Approve All Items
                                </Label>
                            </div>
                            <div className="flex items-center gap-2">
                                <input
                                    id="review-changes"
                                    type="radio"
                                    value="changes"
                                    checked={reviewAction === "changes"}
                                    onChange={() => setReviewAction("changes")}
                                    className="peer h-4 w-4 cursor-pointer text-amber-600"
                                />
                                <Label htmlFor="review-changes" className="cursor-pointer flex items-center gap-1">
                                    <AlertCircle className="h-3.5 w-3.5" />
                                    Request Changes
                                </Label>
                            </div>
                        </div>

                        {/* Deliverer assignment is only needed on approval. */}
                        {reviewAction === "approve" && (
                            <div className="space-y-2">
                                <Label>Assign Driver / Rider</Label>
                                <Select
                                    value={selectedDelivererId}
                                    onValueChange={(value) => setSelectedDelivererId(value ?? "")}
                                    disabled={reviewSubmitting || deliverersLoading}
                                >
                                    <SelectTrigger className="w-full">
                                        <SelectValue placeholder="Select a driver or rider">
                                            {selectedDelivererId
                                                ? (deliverers.find((d) => d.id === selectedDelivererId)?.name ?? "")
                                                : ""}
                                        </SelectValue>
                                    </SelectTrigger>
                                    <SelectContent>
                                        {deliverersLoading ? (
                                            <SelectItem disabled>Loading…</SelectItem>
                                        ) : deliverers.length === 0 ? (
                                            <SelectItem disabled>No delivery staff available</SelectItem>
                                        ) : (
                                            deliverers.map((d) => (
                                                <SelectItem key={d.id} value={d.id}>
                                                    {d.name}{d.role ? ` (${d.role})` : ""}
                                                </SelectItem>
                                            ))
                                        )}
                                    </SelectContent>
                                </Select>
                                {!selectedDelivererId && !deliverersLoading && (
                                    <p className="text-xs text-destructive">
                                        Please select a driver or rider before approving.
                                    </p>
                                )}
                            </div>
                        )}

                        {/* Feedback (required for changes) */}
                        {reviewAction === "changes" && (
                            <div className="space-y-1">
                                <Label>Feedback / Comments</Label>
                                <Textarea
                                    value={reviewFeedback}
                                    onChange={(event) => setReviewFeedback(event.target.value)}
                                    placeholder="Explain what changes you need (e.g., adjust quantities, substitute items)..."
                                    className="min-h-[80px]"
                                    disabled={reviewSubmitting}
                                />
                                <p className="text-xs text-muted-foreground">
                                    Feedback is required when requesting changes.
                                </p>
                            </div>
                        )}
                    </div>
                    <DialogFooter>
                        <Button
                            variant="outline"
                            type="button"
                            onClick={() => {
                                setShowReviewDialog(false)
                                setSelectedCase(null)
                            }}
                            disabled={reviewSubmitting}
                        >
                            Cancel
                        </Button>
                        <Button
                            type="button"
                            onClick={handleReview}
                            disabled={
                                reviewSubmitting ||
                                (reviewAction === "approve" &&
                                    (deliverersLoading || !selectedDelivererId)) ||
                                (reviewAction === "changes" && !reviewFeedback.trim())
                            }
                            className={cn(
                                reviewAction === "approve"
                                    ? "bg-primary text-primary-foreground hover:bg-primary/90"
                                    : "bg-amber-600 text-amber-50 hover:bg-amber-700",
                            )}
                        >
                            <Loader2 className={cn("h-4 w-4", reviewSubmitting && "animate-spin")} />
                            {reviewAction === "approve"
                                ? "Approve All Items"
                                : "Request Changes"}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    )
}

export default DispatchRequestsIndex
