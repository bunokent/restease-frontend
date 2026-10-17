import { useState } from "react";
import {
    Briefcase,
    CalendarClock,
    CheckCircle2,
    CircleX,
    Loader2,
    PackageCheck,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";

import {
    approveJobRequest,
    fulfillJobRequest,
    rejectJobRequest,
} from "@/services/requisition.service";
import type {
    JobFulfillmentMode,
    JobRequest,
} from "@/types/requisition.type";

import { toast } from "sonner";
import type { AxiosError } from "axios";
import { cn } from "@/lib/utils";

import {
    dateTime,
    employeeName,
    jobFulfillmentModeLabel,
    JOB_FULFILLMENT_MODES,
    jobStatusStyle,
    money,
    roleLabel,
    shortDate,
} from "./constants";

interface Props {
    request: JobRequest;
    onChanged: () => void;
    onOpenChange: (open: boolean) => void;
}

function extractErrorMessage(error: unknown): string {
    const axiosError = error as AxiosError;
    const data = axiosError.response?.data as
        | { message?: string; errors?: Record<string, string[]> }
        | undefined;

    if (data?.errors) {
        const first = Object.values(data.errors)[0]?.[0];
        if (first) return first;
    }

    return data?.message || "An error occurred";
}

function Detail({
    label,
    value,
    className,
}: {
    label: string;
    value: React.ReactNode;
    className?: string;
}) {
    return (
        <div className={cn("min-w-0", className)}>
            <dt className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                {label}
            </dt>
            <dd className="mt-1 text-sm font-medium break-words">{value}</dd>
        </div>
    );
}

/**
 * Desktop review dialog used by administrators to approve, disapprove, or
 * fulfill a job request. Mirrors the cash request review dialog so the
 * processing workflow stays consistent across modules.
 */
export default function AdminJobRequestReviewDialog({
    request,
    onChanged,
    onOpenChange,
}: Props) {
    const [loading, setLoading] = useState(false);
    const [mode, setMode] = useState<null | "disapprove" | "fulfill">(null);

    const [rejectionReason, setRejectionReason] = useState("");
    const [price, setPrice] = useState("");
    const [serviceProvider, setServiceProvider] = useState("");
    const [modeOfPayment, setModeOfPayment] =
        useState<JobFulfillmentMode>("cash");
    const [fulfillRemarks, setFulfillRemarks] = useState("");

    const status = jobStatusStyle(request.status);
    const isPending = request.status === "pending";
    const isApproved = request.status === "approved";
    const isCompleted = request.status === "completed";
    const fulfillment = request.job_fulfillment;

    function openFulfill() {
        setPrice(
            fulfillment?.price !== undefined && fulfillment?.price !== null
                ? String(fulfillment.price)
                : ""
        );
        setServiceProvider(fulfillment?.service_provider ?? "");
        setModeOfPayment(fulfillment?.mode_of_payment ?? "cash");
        setFulfillRemarks("");
        setMode("fulfill");
    }

    function closeMode() {
        setMode(null);
        setRejectionReason("");
    }

    async function runAction(
        action: () => Promise<unknown>,
        successMessage: string
    ) {
        setLoading(true);
        try {
            await action();
            toast.success(successMessage);
            onChanged();
            onOpenChange(false);
        } catch (error) {
            toast.error(extractErrorMessage(error));
        } finally {
            setLoading(false);
        }
    }

    const approve = () =>
        runAction(
            () => approveJobRequest(request.id),
            "Job request approved successfully."
        );

    const disapprove = () => {
        if (!rejectionReason.trim()) {
            toast.error("A reason for disapproval is required.");
            return;
        }

        runAction(
            () => rejectJobRequest(request.id, rejectionReason.trim()),
            "Job request disapproved."
        );
    };

    const fulfill = () => {
        const amount = Number(price);

        if (!Number.isFinite(amount) || amount <= 0) {
            toast.error("Enter a valid fulfillment price.");
            return;
        }
        if (!serviceProvider.trim()) {
            toast.error("A service provider is required.");
            return;
        }

        runAction(
            () =>
                fulfillJobRequest(request.id, {
                    price: amount,
                    service_provider: serviceProvider.trim(),
                    mode_of_payment: modeOfPayment,
                    remarks: fulfillRemarks.trim() || null,
                }),
            "Job request fulfilled and marked as completed."
        );
    };

    return (
        <Dialog open onOpenChange={onOpenChange}>
            <DialogContent className="flex max-h-[90vh] flex-col gap-4 overflow-hidden sm:max-w-2xl">
                <DialogHeader>
                    <div className="flex flex-wrap items-center gap-2">
                        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-primary">
                            <Briefcase className="h-4 w-4" />
                        </span>
                        <span className="font-mono text-sm text-muted-foreground">
                            #{request.id.slice(0, 8)}
                        </span>
                        <Badge variant="outline" className={status.className}>
                            {status.label}
                        </Badge>
                    </div>
                    <DialogTitle>
                        {request.job_type?.name || "Job Request"}
                    </DialogTitle>
                    <DialogDescription>
                        {roleLabel(request.emp_role)} job request
                    </DialogDescription>
                </DialogHeader>

                <div className="-mx-4 min-h-0 flex-1 space-y-4 overflow-y-auto px-4">
                    <dl className="grid gap-x-6 gap-y-4 rounded-xl border bg-muted/30 p-4 sm:grid-cols-2">
                        <Detail
                            label="Requested by"
                            value={employeeName(request.employee)}
                        />
                        <Detail
                            label="Role"
                            value={roleLabel(request.emp_role)}
                        />
                        <Detail
                            label="Job type"
                            value={request.job_type?.name || "—"}
                        />
                        <Detail
                            label="Needed by"
                            value={
                                <span className="inline-flex items-center gap-1.5">
                                    <CalendarClock className="h-3.5 w-3.5 text-muted-foreground" />
                                    {shortDate(request.needed_at)}
                                </span>
                            }
                        />
                        <Detail
                            className="sm:col-span-2"
                            label="Description"
                            value={request.description}
                        />
                        <Detail
                            label="Submitted"
                            value={dateTime(request.created_at)}
                        />
                        {request.remarks && (
                            <Detail
                                className="sm:col-span-2"
                                label="Remarks"
                                value={request.remarks}
                            />
                        )}
                    </dl>

                    {/* Review outcome */}
                    {!isPending && (
                        <div className="rounded-xl border p-4">
                            <p className="text-sm font-semibold">
                                Review outcome
                            </p>
                            <div className="mt-3 grid gap-x-6 gap-y-3 sm:grid-cols-2">
                                {request.reviewed_at && (
                                    <Detail
                                        label="Reviewed by"
                                        value={`${employeeName(
                                            request.reviewed_by
                                        )} · ${dateTime(request.reviewed_at)}`}
                                    />
                                )}
                                {request.rejection_reason && (
                                    <Detail
                                        className="sm:col-span-2"
                                        label="Reason for disapproval"
                                        value={request.rejection_reason}
                                    />
                                )}
                                {fulfillment && (
                                    <>
                                        <Detail
                                            label="Fulfillment price"
                                            value={money(fulfillment.price)}
                                        />
                                        <Detail
                                            label="Service provider"
                                            value={fulfillment.service_provider}
                                        />
                                        <Detail
                                            label="Mode of payment"
                                            value={jobFulfillmentModeLabel(
                                                fulfillment.mode_of_payment
                                            )}
                                        />
                                    </>
                                )}
                            </div>

                            {isCompleted && (
                                <p className="mt-3 text-xs text-muted-foreground">
                                    This job request has been fulfilled and
                                    completed.
                                </p>
                            )}
                        </div>
                    )}

                    {/* Disapprove form */}
                    {mode === "disapprove" && (
                        <div className="space-y-2 rounded-xl border border-destructive/40 bg-destructive/5 p-4">
                            <Label>Reason for disapproval *</Label>
                            <Textarea
                                rows={3}
                                placeholder="Explain why this job request is disapproved..."
                                value={rejectionReason}
                                onChange={(e) =>
                                    setRejectionReason(e.target.value)
                                }
                                disabled={loading}
                            />
                        </div>
                    )}

                    {/* Fulfillment form */}
                    {mode === "fulfill" && (
                        <div className="space-y-3 rounded-xl border bg-muted/30 p-4">
                            <p className="text-sm font-semibold">
                                Record fulfillment
                            </p>

                            <div className="grid gap-3 sm:grid-cols-2">
                                <div className="space-y-2">
                                    <Label>Price (₱) *</Label>
                                    <Input
                                        type="number"
                                        min="0"
                                        step="0.01"
                                        value={price}
                                        onChange={(e) =>
                                            setPrice(e.target.value)
                                        }
                                        disabled={loading}
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label>Mode of payment *</Label>
                                    <Select
                                        value={modeOfPayment}
                                        onValueChange={(value) =>
                                            setModeOfPayment(
                                                (value as JobFulfillmentMode) ||
                                                    "cash"
                                            )
                                        }
                                        disabled={loading}
                                    >
                                        <SelectTrigger className="w-full">
                                            <SelectValue>
                                                {jobFulfillmentModeLabel(
                                                    modeOfPayment
                                                )}
                                            </SelectValue>
                                        </SelectTrigger>
                                        <SelectContent>
                                            {JOB_FULFILLMENT_MODES.map(
                                                (option) => (
                                                    <SelectItem
                                                        key={option.value}
                                                        value={option.value}
                                                    >
                                                        {option.label}
                                                    </SelectItem>
                                                )
                                            )}
                                        </SelectContent>
                                    </Select>
                                </div>
                            </div>

                            <div className="space-y-2">
                                <Label>Service provider *</Label>
                                <Input
                                    placeholder="e.g. ABC Services / J. Dela Cruz"
                                    value={serviceProvider}
                                    onChange={(e) =>
                                        setServiceProvider(e.target.value)
                                    }
                                    disabled={loading}
                                />
                            </div>

                            <div className="space-y-2">
                                <Label>Remarks</Label>
                                <Textarea
                                    rows={2}
                                    placeholder="Optional notes about the fulfillment..."
                                    value={fulfillRemarks}
                                    onChange={(e) =>
                                        setFulfillRemarks(e.target.value)
                                    }
                                    disabled={loading}
                                />
                            </div>
                        </div>
                    )}
                </div>

                <DialogFooter className="sm:justify-end">
                    {mode === "disapprove" ? (
                        <>
                            <Button
                                variant="ghost"
                                onClick={closeMode}
                                disabled={loading}
                            >
                                Back
                            </Button>
                            <Button
                                variant="destructive"
                                onClick={disapprove}
                                disabled={loading}
                            >
                                {loading && (
                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                )}
                                Confirm Disapproval
                            </Button>
                        </>
                    ) : mode === "fulfill" ? (
                        <>
                            <Button
                                variant="ghost"
                                onClick={closeMode}
                                disabled={loading}
                            >
                                Back
                            </Button>
                            <Button onClick={fulfill} disabled={loading}>
                                {loading && (
                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                )}
                                Confirm Fulfillment
                            </Button>
                        </>
                    ) : (
                        <>
                            <Button
                                variant="outline"
                                onClick={() => onOpenChange(false)}
                            >
                                {isPending || isApproved ? "Close" : "Done"}
                            </Button>

                            {isPending && (
                                <>
                                    <Button
                                        variant="outline"
                                        className="text-destructive"
                                        onClick={() => setMode("disapprove")}
                                        disabled={loading}
                                    >
                                        <CircleX className="mr-1 h-4 w-4" />
                                        Disapprove
                                    </Button>
                                    <Button
                                        onClick={approve}
                                        disabled={loading}
                                    >
                                        {loading ? (
                                            <Loader2 className="mr-1 h-4 w-4 animate-spin" />
                                        ) : (
                                            <CheckCircle2 className="mr-1 h-4 w-4" />
                                        )}
                                        Approve
                                    </Button>
                                </>
                            )}

                            {isApproved && (
                                <Button
                                    onClick={openFulfill}
                                    disabled={loading}
                                >
                                    <PackageCheck className="mr-1 h-4 w-4" />
                                    Record Fulfillment
                                </Button>
                            )}
                        </>
                    )}
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
