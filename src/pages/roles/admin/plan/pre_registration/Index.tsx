import { useCallback, useEffect, useState } from "react"
import { ClipboardCheck, Loader2, RefreshCw } from "lucide-react"
import { toast } from "sonner"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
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
import { Textarea } from "@/components/ui/textarea"
import { extractApiError } from "@/lib/apiError"
import {
    approvePreRegistration,
    fetchPreRegistration,
    fetchPreRegistrations,
    rejectPreRegistration,
} from "@/services/pre-registration.service"
import type {
    ApprovalPaymentMethod,
    PreRegistration,
    PreRegistrationCounts,
    PreRegistrationStatus,
} from "@/types/pre-registration.type"

const STATUS_STYLES: Record<PreRegistrationStatus, string> = {
    pending: "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-200",
    approved: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200",
    rejected: "bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-200",
}

export default function PreRegistrationReviewIndex() {
    const [status, setStatus] = useState<string>("pending")
    const [items, setItems] = useState<PreRegistration[]>([])
    const [counts, setCounts] = useState<PreRegistrationCounts | null>(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)

    const [selected, setSelected] = useState<PreRegistration | null>(null)
    const [detailsLoading, setDetailsLoading] = useState(false)
    const [remarks, setRemarks] = useState("")
    const [rejectionReason, setRejectionReason] = useState("")
    const [paymentMethod, setPaymentMethod] = useState<ApprovalPaymentMethod>("cash")
    const [paymentReference, setPaymentReference] = useState("")
    const [paymentNotes, setPaymentNotes] = useState("")
    const [busy, setBusy] = useState(false)

    const load = useCallback(async () => {
        setLoading(true)
        setError(null)
        try {
            const response = await fetchPreRegistrations(status)
            setItems(response.pre_registrations)
            setCounts(response.counts ?? null)
        } catch (err) {
            setError(extractApiError(err, "Failed to load pre-registrations"))
        } finally {
            setLoading(false)
        }
    }, [status])

    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        load()
    }, [load])

    const openReview = async (id: string) => {
        setDetailsLoading(true)
        setRemarks("")
        setRejectionReason("")
        setPaymentMethod("cash")
        setPaymentReference("")
        setPaymentNotes("")
        try {
            setSelected(await fetchPreRegistration(id))
        } catch (err) {
            toast.error(extractApiError(err, "Failed to load pre-registration"))
        } finally {
            setDetailsLoading(false)
        }
    }

    const handleApprove = async () => {
        if (!selected) return
        setBusy(true)
        try {
            await approvePreRegistration(selected.id, {
                remarks: remarks || null,
                payment_method: paymentMethod,
                reference_number: paymentReference.trim() || null,
                notes: paymentNotes.trim() || null,
            })
            toast.success("Pre-registration approved")
            setSelected(null)
            await load()
        } catch (err) {
            toast.error(extractApiError(err, "Failed to approve pre-registration"))
        } finally {
            setBusy(false)
        }
    }

    const handleReject = async () => {
        if (!selected) return
        if (!rejectionReason.trim()) {
            toast.error("A rejection reason is required.")
            return
        }
        setBusy(true)
        try {
            await rejectPreRegistration(selected.id, { rejection_reason: rejectionReason.trim() })
            toast.success("Pre-registration rejected")
            setSelected(null)
            await load()
        } catch (err) {
            toast.error(extractApiError(err, "Failed to reject pre-registration"))
        } finally {
            setBusy(false)
        }
    }

    return (
        <div className="space-y-5 py-6 px-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight">Pre-registrations</h1>
                    <p className="mt-1 text-sm text-muted-foreground">
                        Review visitor registrations and client package pre-orders.
                    </p>
                </div>
                <div className="flex items-center gap-2">
                    <Select value={status} onValueChange={(value) => setStatus(value ?? "pending")}>
                        <SelectTrigger className="w-40">
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="pending">Pending</SelectItem>
                            <SelectItem value="approved">Approved</SelectItem>
                            <SelectItem value="rejected">Rejected</SelectItem>
                            <SelectItem value="all">All</SelectItem>
                        </SelectContent>
                    </Select>
                    <Button variant="outline" size="icon" onClick={load} aria-label="Refresh">
                        <RefreshCw className="h-4 w-4" />
                    </Button>
                </div>
            </div>

            {counts && (
                <div className="grid gap-3 sm:grid-cols-3">
                    {(["pending", "approved", "rejected"] as const).map((key) => (
                        <Card key={key}>
                            <CardContent className="py-4">
                                <p className="text-xs text-muted-foreground capitalize">{key}</p>
                                <p className="text-2xl font-semibold">{counts[key]}</p>
                            </CardContent>
                        </Card>
                    ))}
                </div>
            )}

            <Card>
                <CardContent className="p-0">
                    {loading ? (
                        <div className="flex items-center justify-center py-16 text-muted-foreground">
                            <Loader2 className="mr-2 h-5 w-5 animate-spin" /> Loading...
                        </div>
                    ) : error ? (
                        <p className="py-12 text-center text-sm text-destructive">{error}</p>
                    ) : items.length === 0 ? (
                        <div className="flex flex-col items-center gap-2 py-14 text-center">
                            <ClipboardCheck className="h-10 w-10 text-muted-foreground" />
                            <p className="font-medium">Nothing to review</p>
                            <p className="text-sm text-muted-foreground">
                                No {status === "all" ? "" : status} pre-registrations found.
                            </p>
                        </div>
                    ) : (
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Applicant</TableHead>
                                    <TableHead>Type</TableHead>
                                    <TableHead>Package</TableHead>
                                    <TableHead>Terms</TableHead>
                                    <TableHead>Submitted</TableHead>
                                    <TableHead>Status</TableHead>
                                    <TableHead className="text-right">Action</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {items.map((item) => (
                                    <TableRow key={item.id}>
                                        <TableCell className="font-medium">
                                            {item.applicant_name ?? "—"}
                                            {item.email && (
                                                <span className="block text-xs text-muted-foreground">
                                                    {item.email}
                                                </span>
                                            )}
                                        </TableCell>
                                        <TableCell className="capitalize">{item.applicant_type}</TableCell>
                                        <TableCell>{item.service_package?.name ?? "—"}</TableCell>
                                        <TableCell>
                                            {item.payment_frequency === "monthly"
                                                ? `Monthly · ${item.installment_term} yr(s)`
                                                : "One-time payment"}
                                        </TableCell>
                                        <TableCell>{item.created_at}</TableCell>
                                        <TableCell>
                                            <Badge className={STATUS_STYLES[item.status]}>{item.status}</Badge>
                                        </TableCell>
                                        <TableCell className="text-right">
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                onClick={() => openReview(item.id)}
                                            >
                                                {item.status === "pending" ? "Review" : "View"}
                                            </Button>
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    )}
                </CardContent>
            </Card>

            <Dialog
                open={selected !== null}
                onOpenChange={(open) => {
                    if (!open) setSelected(null)
                }}
            >
                <DialogContent className="max-h-[90vh] max-w-4xl! overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle>Pre-registration details</DialogTitle>
                        <DialogDescription>
                            {selected?.applicant_type === "visitor"
                                ? "Approving creates a client record, portal account (when an email was supplied), the package and its initial payment."
                                : "Approving adds the requested package to the client's account and records its initial payment."}
                        </DialogDescription>
                    </DialogHeader>

                    {detailsLoading || !selected ? (
                        <div className="flex items-center justify-center py-10 text-muted-foreground">
                            <Loader2 className="mr-2 h-5 w-5 animate-spin" /> Loading details...
                        </div>
                    ) : (
                        <div className="space-y-4 text-sm">
                            <div className="grid gap-3 rounded-lg border bg-muted/30 p-4 sm:grid-cols-2">
                                <Detail label="Applicant" value={selected.applicant_name ?? "—"} />
                                <Detail label="Type" value={selected.applicant_type} />
                                <Detail label="Package" value={selected.service_package?.name ?? "—"} />
                                <Detail
                                    label="Amount"
                                    value={
                                        selected.service_package
                                            ? `₱${selected.service_package.price.toLocaleString()}`
                                            : "—"
                                    }
                                />
                                <Detail
                                    label="Payment frequency"
                                    value={
                                        selected.payment_frequency === "monthly"
                                            ? "Monthly"
                                            : "One-time payment"
                                    }
                                />
                                <Detail
                                    label="Payment terms"
                                    value={
                                        selected.payment_frequency === "monthly"
                                            ? `${selected.installment_term} year(s)`
                                            : "—"
                                    }
                                />
                                {selected.applicant_type === "visitor" && (
                                    <>
                                        <Detail label="Email" value={selected.email ?? "—"} />
                                        <Detail label="Contact" value={selected.contact_number ?? "—"} />
                                        <Detail label="Address" value={selected.address ?? "—"} />
                                        <Detail label="Civil status" value={selected.civil_status ?? "—"} />
                                        <Detail label="Date of birth" value={selected.dob ?? "—"} />
                                        {selected.beneficiary && (
                                            <Detail
                                                label="Beneficiary"
                                                value={`${selected.beneficiary.name} (${selected.beneficiary.beneficiary_relationship})`}
                                            />
                                        )}
                                    </>
                                )}
                                <Detail label="Status" value={selected.status} />
                                {selected.rejection_reason && (
                                    <Detail label="Rejection reason" value={selected.rejection_reason} />
                                )}
                                {selected.remarks && (
                                    <Detail label="Remarks" value={selected.remarks} />
                                )}
                            </div>

                            {selected.status === "pending" && (
                                <div className="space-y-4">
                                    <div className="space-y-3 rounded-lg border bg-muted/30 p-4">
                                        <div>
                                            <p className="text-sm font-medium">Initial payment</p>
                                            <p className="text-xs text-muted-foreground">
                                                {selected.payment_frequency === "monthly"
                                                    ? "One month will be marked as paid on approval."
                                                    : "The full package amount will be marked as paid on approval."}
                                            </p>
                                        </div>
                                        <div className="grid gap-3 sm:grid-cols-2">
                                            <div className="space-y-1.5">
                                                <Label htmlFor="payment-method">Payment method</Label>
                                                <Select
                                                    value={paymentMethod}
                                                    onValueChange={(value) =>
                                                        setPaymentMethod(
                                                            (value ?? "cash") as ApprovalPaymentMethod
                                                        )
                                                    }
                                                >
                                                    <SelectTrigger id="payment-method">
                                                        <SelectValue />
                                                    </SelectTrigger>
                                                    <SelectContent>
                                                        <SelectItem value="cash">Cash</SelectItem>
                                                        <SelectItem value="gcash">GCash</SelectItem>
                                                        <SelectItem value="bank_transfer">
                                                            Bank transfer
                                                        </SelectItem>
                                                        <SelectItem value="card">Card</SelectItem>
                                                        <SelectItem value="check">Check</SelectItem>
                                                    </SelectContent>
                                                </Select>
                                            </div>
                                            <div className="space-y-1.5">
                                                <Label htmlFor="payment-reference">
                                                    Reference number (optional)
                                                </Label>
                                                <Input
                                                    id="payment-reference"
                                                    value={paymentReference}
                                                    onChange={(event) =>
                                                        setPaymentReference(event.target.value)
                                                    }
                                                    placeholder="Receipt or transaction reference"
                                                />
                                            </div>
                                        </div>
                                        <div className="space-y-1.5">
                                            <Label htmlFor="payment-notes">Payment notes (optional)</Label>
                                            <Input
                                                id="payment-notes"
                                                value={paymentNotes}
                                                onChange={(event) => setPaymentNotes(event.target.value)}
                                                placeholder="e.g. Paid at frontdesk"
                                            />
                                        </div>
                                    </div>
                                    <div className="space-y-1.5">
                                        <Label htmlFor="approval-remarks">Remarks (optional)</Label>
                                        <Textarea
                                            id="approval-remarks"
                                            value={remarks}
                                            onChange={(event) => setRemarks(event.target.value)}
                                            placeholder="Notes for this approval"
                                            rows={2}
                                        />
                                    </div>
                                    <div className="space-y-1.5">
                                        <Label htmlFor="rejection-reason">
                                            Rejection reason (required when rejecting)
                                        </Label>
                                        <Input
                                            id="rejection-reason"
                                            value={rejectionReason}
                                            onChange={(event) => setRejectionReason(event.target.value)}
                                            placeholder="Why is this request being rejected?"
                                        />
                                    </div>
                                </div>
                            )}
                        </div>
                    )}

                    <DialogFooter>
                        <Button variant="outline" onClick={() => setSelected(null)}>
                            Close
                        </Button>
                        {selected?.status === "pending" && (
                            <>
                                <Button
                                    variant="destructive"
                                    disabled={busy}
                                    onClick={handleReject}
                                >
                                    Reject
                                </Button>
                                <Button disabled={busy} onClick={handleApprove}>
                                    {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                    Approve
                                </Button>
                            </>
                        )}
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    )
}

function Detail({ label, value }: { label: string; value: string }) {
    return (
        <div>
            <p className="text-xs text-muted-foreground">{label}</p>
            <p className="font-medium capitalize">{value}</p>
        </div>
    )
}
