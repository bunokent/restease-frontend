import { useState } from "react";
import {
    AlertTriangle,
    Briefcase,
    CalendarClock,
    CheckCircle2,
    CircleX,
    Download,
    ExternalLink,
    FileText,
    Loader2,
    Paperclip,
    Pencil,
    RotateCcw,
    ShieldCheck,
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
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

import {
    approveJobRequest,
    createJobFulfillment,
    downloadFulfillmentPdf,
    rejectJobRequest,
    returnJobRequest,
    updateJobFulfillment,
    verifyJobRequest,
} from "@/services/requisition.service";
import type {
    CreateJobFulfillmentPayload,
    JobRequest,
    UpdateJobFulfillmentPayload,
} from "@/types/requisition.type";

import { toast } from "sonner";
import type { AxiosError } from "axios";
import { cn } from "@/lib/utils";

import AdminFulfillmentForm from "./AdminFulfillmentForm";
import {
    dateTime,
    employeeName,
    fulfillmentStatusStyle,
    jobStatusStyle,
    money,
    providerLabel,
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
 * Desktop review dialog for the job request lifecycle:
 *
 *   pending            -> approve / disapprove (reason required)
 *   approved           -> create the fulfillment record
 *   in_progress        -> view or edit the fulfillment record
 *   pending_verification -> verify & complete, or return for correction
 *   completed          -> read-only summary + PDF
 */
export default function AdminJobRequestReviewDialog({
    request,
    onChanged,
    onOpenChange,
}: Props) {
    const [loading, setLoading] = useState(false);
    const [mode, setMode] = useState<
        null | "disapprove" | "create" | "edit" | "return"
    >(null);
    const [localRequest, setLocalRequest] = useState<JobRequest>(request);

    const [rejectionReason, setRejectionReason] = useState("");
    const [correctionReason, setCorrectionReason] = useState("");
    const [formError, setFormError] = useState<string | null>(null);

    const status = jobStatusStyle(localRequest.status);
    const fulfillment = localRequest.job_fulfillment;

    const isPending = localRequest.status === "pending";
    const isApproved = localRequest.status === "approved";
    const isInProgress = localRequest.status === "in_progress";
    const isPendingVerification =
        localRequest.status === "pending_verification";
    const isCompleted = localRequest.status === "completed";
    const isCancelled = localRequest.status === "cancelled";

    const canCreateFulfillment =
        (isApproved || isInProgress) && !fulfillment?.id;
    const canVerify = isPendingVerification && Boolean(fulfillment?.id);

    function closeMode() {
        setMode(null);
        setRejectionReason("");
        setCorrectionReason("");
        setFormError(null);
    }

    async function runAction(
        action: () => Promise<JobRequest>,
        successMessage: string
    ) {
        setLoading(true);
        try {
            const updated = await action();
            setLocalRequest(updated);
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
            () => approveJobRequest(localRequest.id),
            "Job request approved. Create the fulfillment record to begin."
        );

    const disapprove = () => {
        if (!rejectionReason.trim()) {
            toast.error("A reason for disapproval is required.");
            return;
        }

        runAction(
            () =>
                rejectJobRequest(localRequest.id, rejectionReason.trim()),
            "Job request disapproved."
        );
    };

    const verify = () =>
        runAction(
            () => verifyJobRequest(localRequest.id),
            "Submission verified. Job request completed."
        );

    const returnForCorrection = () => {
        if (!correctionReason.trim()) {
            toast.error("A correction reason is required.");
            return;
        }

        runAction(
            () =>
                returnJobRequest(localRequest.id, correctionReason.trim()),
            "Submission returned to the employee for correction."
        );
    };

    const submitFulfillment = async (
        payload: CreateJobFulfillmentPayload | UpdateJobFulfillmentPayload
    ) => {
        setLoading(true);
        setFormError(null);
        try {
            if (mode === "edit" && fulfillment?.id) {
                await updateJobFulfillment(
                    fulfillment.id,
                    payload as UpdateJobFulfillmentPayload
                );
                toast.success("Fulfillment record updated.");
            } else {
                await createJobFulfillment({
                    ...(payload as CreateJobFulfillmentPayload),
                    job_request_id: localRequest.id,
                });
                toast.success("Fulfillment record created.");
            }

            onChanged();
            closeMode();
        } catch (error) {
            const message = extractErrorMessage(error);
            setFormError(message);
            toast.error(message);
        } finally {
            setLoading(false);
        }
    };

    const downloadPdf = async () => {
        if (!fulfillment?.id) return;

        setLoading(true);
        try {
            await downloadFulfillmentPdf(
                fulfillment.id,
                fulfillment.fulfillment_number
            );
        } catch (error) {
            toast.error(extractErrorMessage(error));
        } finally {
            setLoading(false);
        }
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
                            #{localRequest.id.slice(0, 8)}
                        </span>
                        <Badge variant="outline" className={status.className}>
                            {status.label}
                        </Badge>
                    </div>
                    <DialogTitle>
                        {localRequest.job_type?.name || "Job Request"}
                    </DialogTitle>
                    <DialogDescription>
                        {roleLabel(localRequest.emp_role)} job request
                    </DialogDescription>
                </DialogHeader>

                <div className="-mx-4 min-h-0 flex-1 space-y-4 overflow-y-auto px-4">
                    <dl className="grid gap-x-6 gap-y-4 rounded-xl border bg-muted/30 p-4 sm:grid-cols-2">
                        <Detail
                            label="Requested by"
                            value={employeeName(localRequest.employee)}
                        />
                        <Detail
                            label="Role"
                            value={roleLabel(localRequest.emp_role)}
                        />
                        <Detail
                            label="Job type"
                            value={localRequest.job_type?.name || "—"}
                        />
                        <Detail
                            label="Needed by"
                            value={
                                <span className="inline-flex items-center gap-1.5">
                                    <CalendarClock className="h-3.5 w-3.5 text-muted-foreground" />
                                    {shortDate(localRequest.needed_at)}
                                </span>
                            }
                        />
                        <Detail
                            className="sm:col-span-2"
                            label="Description"
                            value={localRequest.description}
                        />
                        <Detail
                            label="Submitted"
                            value={dateTime(localRequest.created_at)}
                        />
                        {localRequest.remarks && (
                            <Detail
                                className="sm:col-span-2"
                                label="Remarks"
                                value={localRequest.remarks}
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
                                {localRequest.reviewed_at && (
                                    <Detail
                                        label="Reviewed by"
                                        value={`${employeeName(
                                            localRequest.reviewed_by
                                        )} · ${dateTime(localRequest.reviewed_at)}`}
                                    />
                                )}
                                {localRequest.rejection_reason && (
                                    <Detail
                                        className="sm:col-span-2"
                                        label="Reason for disapproval"
                                        value={localRequest.rejection_reason}
                                    />
                                )}
                                {localRequest.verified_at && (
                                    <Detail
                                        label="Verified by"
                                        value={`${employeeName(
                                            localRequest.verified_by
                                        )} · ${dateTime(localRequest.verified_at)}`}
                                    />
                                )}
                            </div>
                        </div>
                    )}

                    {/* Fulfillment record summary */}
                    {fulfillment && (
                        <div className="rounded-xl border p-4">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <p className="text-sm font-semibold">
                                    Fulfillment record
                                </p>
                                <div className="flex items-center gap-2">
                                    <Badge
                                        variant="outline"
                                        className={fulfillmentStatusStyle(
                                            fulfillment.status
                                        ).className}
                                    >
                                        {fulfillmentStatusStyle(
                                            fulfillment.status
                                        ).label}
                                    </Badge>
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={downloadPdf}
                                        disabled={loading}
                                    >
                                        {loading ? (
                                            <Loader2 className="h-4 w-4 animate-spin" />
                                        ) : (
                                            <Download className="h-4 w-4" />
                                        )}
                                        PDF
                                    </Button>
                                </div>
                            </div>

                            <div className="mt-3 grid gap-x-6 gap-y-3 sm:grid-cols-2">
                                <Detail
                                    label="Fulfillment no."
                                    value={
                                        <span className="font-mono">
                                            {fulfillment.fulfillment_number ||
                                                "—"}
                                        </span>
                                    }
                                />
                                <Detail
                                    label="Service provider"
                                    value={providerLabel(fulfillment)}
                                />
                                <Detail
                                    label="Service date"
                                    value={shortDate(fulfillment.service_date)}
                                />
                                {fulfillment.unit_price != null &&
                                    fulfillment.unit_price > 0 && (
                                        <Detail
                                            label="Quantity × unit price"
                                            value={`${fulfillment.quantity ?? 1} × ${money(
                                                fulfillment.unit_price
                                            )}`}
                                        />
                                    )}
                                {fulfillment.estimated_cost != null && (
                                    <Detail
                                        label="Estimated / agreed cost"
                                        value={money(
                                            fulfillment.estimated_cost
                                        )}
                                    />
                                )}
                                <Detail
                                    label="Final cost"
                                    value={
                                        <span className="font-semibold">
                                            {money(fulfillment.total_cost)}
                                        </span>
                                    }
                                />
                                {fulfillment.cost_adjustment_reason && (
                                    <Detail
                                        className="sm:col-span-2"
                                        label="Cost adjustment reason"
                                        value={fulfillment.cost_adjustment_reason}
                                    />
                                )}
                                {fulfillment.remarks && (
                                    <Detail
                                        className="sm:col-span-2"
                                        label="Fulfillment remarks"
                                        value={fulfillment.remarks}
                                    />
                                )}
                            </div>

                            {(isInProgress || isPendingVerification) && (
                                <div className="mt-3 flex justify-end">
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={() => setMode("edit")}
                                        disabled={loading}
                                    >
                                        <Pencil className="mr-1 h-4 w-4" />
                                        Edit record
                                    </Button>
                                </div>
                            )}
                        </div>
                    )}

                    {/* Completion proof submitted by the employee */}
                    {localRequest.submission_remarks && (
                        <div className="rounded-xl border bg-muted/30 p-4">
                            <p className="text-sm font-semibold">
                                Employee submission notes
                            </p>
                            <p className="mt-2 text-sm text-muted-foreground">
                                {localRequest.submission_remarks}
                            </p>
                            {localRequest.submitted_at && (
                                <p className="mt-1 text-xs text-muted-foreground">
                                    {dateTime(localRequest.submitted_at)}
                                </p>
                            )}
                        </div>
                    )}

                    {/* Returned for correction notice */}
                    {isInProgress && localRequest.correction_reason && (
                        <div className="flex items-start gap-2 rounded-xl border border-amber-500/40 bg-amber-500/5 p-4">
                            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                            <div>
                                <p className="text-sm font-semibold">
                                    Returned for correction
                                </p>
                                <p className="mt-1 text-sm text-muted-foreground">
                                    {localRequest.correction_reason}
                                </p>
                            </div>
                        </div>
                    )}

                    {/* Proof preview */}
                    {isPendingVerification &&
                        (fulfillment?.proofs?.length ?? 0) > 0 && (
                            <div className="rounded-xl border p-4">
                                <p className="text-sm font-semibold">
                                    Completion proof (
                                    {fulfillment?.proofs?.length})
                                </p>
                                <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-4">
                                    {fulfillment?.proofs?.map((proof) => {
                                        const isImage = /\.(jpe?g|png|webp)$/i.test(
                                            proof.file_url ||
                                                proof.original_name ||
                                                                    ""
                                        );

                                        return (
                                            <a
                                                key={proof.id}
                                                href={proof.file_url}
                                                target="_blank"
                                                rel="noreferrer"
                                                className="group relative block aspect-square overflow-hidden rounded-lg border"
                                            >
                                                {isImage ? (
                                                    <img
                                                        src={proof.file_url}
                                                        alt={
                                                            proof.original_name ||
                                                            "Proof"
                                                        }
                                                        className="h-full w-full object-cover"
                                                    />
                                                ) : (
                                                    <div className="flex h-full w-full flex-col items-center justify-center gap-1 bg-muted/50 p-1 text-center">
                                                        <FileText className="h-6 w-6 text-muted-foreground" />
                                                        <span className="line-clamp-2 text-[10px] text-muted-foreground">
                                                            {proof.original_name ||
                                                                "Document"}
                                                        </span>
                                                    </div>
                                                )}
                                                <span className="absolute bottom-1 right-1 rounded bg-black/60 p-1 opacity-0 transition group-hover:opacity-100">
                                                    <ExternalLink className="h-3 w-3 text-white" />
                                                </span>
                                            </a>
                                        );
                                    })}
                                </div>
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

                    {/* Return for correction form */}
                    {mode === "return" && (
                        <div className="space-y-2 rounded-xl border border-amber-500/40 bg-amber-500/5 p-4">
                            <Label>Correction reason *</Label>
                            <Textarea
                                rows={3}
                                placeholder="Explain what needs to be corrected..."
                                value={correctionReason}
                                onChange={(e) =>
                                    setCorrectionReason(e.target.value)
                                }
                                disabled={loading}
                            />
                        </div>
                    )}

                    {/* Fulfillment create/edit form */}
                    {(mode === "create" || mode === "edit") && (
                        <div className="rounded-xl border bg-muted/30 p-4">
                            <p className="mb-3 text-sm font-semibold">
                                {mode === "edit"
                                    ? "Edit fulfillment record"
                                    : "Create fulfillment record"}
                            </p>
                            <AdminFulfillmentForm
                                fulfillment={
                                    mode === "edit" ? fulfillment : null
                                }
                                defaultServiceDescription={localRequest.description}
                                defaultServiceDate={localRequest.needed_at}
                                loading={loading}
                                onFieldError={(_field, message) =>
                                    setFormError(message)
                                }
                                onSubmit={submitFulfillment}
                                onCancel={closeMode}
                            />
                            {formError && (
                                <p className="mt-2 text-sm text-destructive">
                                    {formError}
                                </p>
                            )}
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
                    ) : mode === "return" ? (
                        <>
                            <Button
                                variant="ghost"
                                onClick={closeMode}
                                disabled={loading}
                            >
                                Back
                            </Button>
                            <Button
                                onClick={returnForCorrection}
                                disabled={loading}
                            >
                                {loading && (
                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                )}
                                Return for Correction
                            </Button>
                        </>
                    ) : mode === "create" || mode === "edit" ? (
                        <Button
                            variant="ghost"
                            onClick={closeMode}
                            disabled={loading}
                        >
                            Cancel
                        </Button>
                    ) : (
                        <>
                            <Button
                                variant="outline"
                                onClick={() => onOpenChange(false)}
                            >
                                Close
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
                                    <Button onClick={approve} disabled={loading}>
                                        {loading ? (
                                            <Loader2 className="mr-1 h-4 w-4 animate-spin" />
                                        ) : (
                                            <CheckCircle2 className="mr-1 h-4 w-4" />
                                        )}
                                        Approve
                                    </Button>
                                </>
                            )}

                            {canCreateFulfillment && (
                                <Button
                                    onClick={() => setMode("create")}
                                    disabled={loading}
                                >
                                    <Paperclip className="mr-1 h-4 w-4" />
                                    Create Fulfillment Record
                                </Button>
                            )}

                            {canVerify && (
                                <>
                                    <Button
                                        variant="outline"
                                        onClick={() => setMode("return")}
                                        disabled={loading}
                                    >
                                        <RotateCcw className="mr-1 h-4 w-4" />
                                        Return for Correction
                                    </Button>
                                    <Button onClick={verify} disabled={loading}>
                                        {loading ? (
                                            <Loader2 className="mr-1 h-4 w-4 animate-spin" />
                                        ) : (
                                            <ShieldCheck className="mr-1 h-4 w-4" />
                                        )}
                                        Verify & Complete
                                    </Button>
                                </>
                            )}

                            {(isCompleted || isCancelled) && (
                                <p className="text-xs text-muted-foreground">
                                    {isCompleted
                                        ? "This job request has been verified and completed."
                                        : "This job request was cancelled."}
                                </p>
                            )}
                        </>
                    )}
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
