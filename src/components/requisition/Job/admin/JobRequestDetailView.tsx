import { useState } from "react";
import {
    AlertTriangle,
    CalendarClock,
    CalendarIcon,
    CheckCircle2,
    ClipboardList,
    ClockIcon,
    CircleX,
    Download,
    ExternalLink,
    FileText,
    FileTextIcon,
    HashIcon,
    Loader2,
    Paperclip,
    Pencil,
    PhoneIcon,
    RotateCcw,
    ShieldCheck,
    UserIcon,
    WalletIcon,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

import {
    approveJobRequest,
    completeJobRequest,
    createJobFulfillment,
    downloadFulfillmentPdf,
    fetchJobRequest,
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
    /** Initial record from the route loader; refreshed in place after each action. */
    request: JobRequest;
    /** Drops the outer page container when embedded in another detail page. */
    embedded?: boolean;
}

type Mode = null | "disapprove" | "create" | "edit" | "return";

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

function Stat({
    label,
    value,
    icon: Icon,
    accent,
}: {
    label: string;
    value: string;
    icon: React.ComponentType<{ className?: string }>;
    accent?: boolean;
}) {
    return (
        <div className="bg-background p-4">
            <div className="flex items-center gap-1.5 text-xs font-medium tracking-wide text-muted-foreground uppercase">
                <Icon className="h-3.5 w-3.5" />
                {label}
            </div>
            <p
                className={cn(
                    "mt-1 truncate text-lg font-semibold tabular-nums",
                    accent && "text-primary"
                )}
            >
                {value}
            </p>
        </div>
    );
}

/** Section card used for each block of the request's history. */
function Section({
    title,
    children,
    actions,
    className,
}: {
    title: string;
    children: React.ReactNode;
    actions?: React.ReactNode;
    className?: string;
}) {
    return (
        <section className={cn("rounded-xl border bg-card p-5", className)}>
            <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-semibold tracking-tight">{title}</h2>
                {actions && <div className="flex items-center gap-2">{actions}</div>}
            </div>
            {children}
        </section>
    );
}

/**
 * Full-page job request workspace (replaces the old review modal).
 *
 *   pending               -> approve / disapprove (reason required)
 *   approved              -> create the fulfillment record
 *   in_progress           -> view or edit the fulfillment record
 *   pending_verification  -> verify & complete, or return for correction
 *   completed/cancelled   -> read-only summary + PDF
 */
export default function JobRequestDetailView({
    request: initial,
    embedded = false,
}: Props) {
    const [request, setRequest] = useState<JobRequest>(initial);
    const [loading, setLoading] = useState(false);
    const [mode, setMode] = useState<Mode>(null);

    const [rejectionReason, setRejectionReason] = useState("");
    const [correctionReason, setCorrectionReason] = useState("");
    const [formError, setFormError] = useState<string | null>(null);

    const status = jobStatusStyle(request.status);
    const fulfillment = request.job_fulfillment;
    const proofs = fulfillment?.proofs ?? [];
    const proofCount = proofs.length;

    const isPending = request.status === "pending";
    const isApproved = request.status === "approved";
    const isInProgress = request.status === "in_progress";
    const isPendingVerification = request.status === "pending_verification";
    const isCompleted = request.status === "completed";
    const isCancelled = request.status === "cancelled";

    const canCreateFulfillment = (isApproved || isInProgress) && !fulfillment?.id;
    const canVerify = isPendingVerification && Boolean(fulfillment?.id);
    const canEditFulfillment =
        Boolean(fulfillment?.id) && (isInProgress || isPendingVerification);

    // Admin-created requests carry their fulfillment from the start, so they
    // are closed with a single "Mark as Done" action — no proof submission or
    // verification step.
    const isAdminCreated = request.emp_role === "admin";
    const canMarkDone = isAdminCreated && (isApproved || isInProgress);

    // The hero accent follows the request status, mirroring the reference page.
    const accentColor = isPending
        ? "bg-primary"
        : isCompleted
            ? "bg-green-500"
            : isCancelled || request.status === "disapproved"
                ? "bg-destructive"
                : "bg-primary";

    function closeMode() {
        setMode(null);
        setRejectionReason("");
        setCorrectionReason("");
        setFormError(null);
    }

    /** Run a lifecycle action and keep the page in sync with the response. */
    async function runAction(
        action: () => Promise<JobRequest>,
        successMessage: string
    ) {
        setLoading(true);
        try {
            const updated = await action();
            setRequest(updated);
            toast.success(successMessage);
            closeMode();
        } catch (error) {
            toast.error(extractErrorMessage(error));
        } finally {
            setLoading(false);
        }
    }

    const approve = () =>
        runAction(
            () => approveJobRequest(request.id),
            "Job request approved. Create the fulfillment record to begin."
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

    const verify = () =>
        runAction(
            () => verifyJobRequest(request.id),
            "Submission verified. Job request completed."
        );

    const markDone = () =>
        runAction(
            () => completeJobRequest(request.id),
            "Job request marked as done. The linked case is completed."
        );

    const returnForCorrection = () => {
        if (!correctionReason.trim()) {
            toast.error("A correction reason is required.");
            return;
        }

        runAction(
            () => returnJobRequest(request.id, correctionReason.trim()),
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
                    job_request_id: request.id,
                });
                toast.success("Fulfillment record created.");
            }

            // Re-read the record so the freshly created fulfillment (with its
            // generated number) appears without leaving the page.
            const refreshed = await fetchJobRequest(request.id);
            setRequest(refreshed);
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
        <div className={embedded ? "w-full" : "container mx-auto max-w-6xl px-4 py-8"}>
            {/* Hero header */}
            <div className="relative mb-8 overflow-hidden rounded-2xl border bg-gradient-to-br from-muted/60 via-background to-background p-6 sm:p-8">
                <div
                    aria-hidden
                    className={cn(
                        "pointer-events-none absolute -top-16 -right-16 h-48 w-48 rounded-full opacity-20 blur-3xl",
                        accentColor
                    )}
                />

                <div className="relative flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
                    <div className="space-y-3">
                        <div className="flex flex-wrap items-center gap-2">
                            <Badge
                                variant="outline"
                                className={cn(
                                    "gap-1.5 rounded-full text-xs font-medium",
                                    status.className
                                )}
                            >
                                <span
                                    className={cn(
                                        "h-1.5 w-1.5 rounded-full bg-current",
                                        isPending && "animate-pulse"
                                    )}
                                />
                                {status.label}
                            </Badge>
                            {fulfillment && (
                                <Badge
                                    variant="outline"
                                    className={cn(
                                        "rounded-full text-xs font-medium",
                                        fulfillmentStatusStyle(fulfillment.status)
                                            .className
                                    )}
                                >
                                    {fulfillmentStatusStyle(fulfillment.status).label}
                                </Badge>
                            )}
                        </div>

                        <div>
                            <p className="text-xs font-medium tracking-[0.2em] text-muted-foreground uppercase">
                                Job Request
                            </p>
                            <h1 className="mt-1 text-3xl font-semibold tracking-tight sm:text-4xl">
                                {request.job_type || "Job Request"}
                            </h1>
                            <p className="mt-1 font-mono text-sm text-muted-foreground">
                                #{request.id.slice(0, 8)} ·{" "}
                                {roleLabel(request.emp_role)}
                            </p>
                        </div>

                        <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
                            <CalendarIcon className="h-3.5 w-3.5" />
                            Submitted {dateTime(request.created_at)}
                        </p>
                    </div>

                    {/* Primary actions */}
                    <div className="flex shrink-0 flex-wrap items-center gap-2">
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

                        {canMarkDone && (
                            <Button onClick={markDone} disabled={loading}>
                                {loading ? (
                                    <Loader2 className="mr-1 h-4 w-4 animate-spin" />
                                ) : (
                                    <CheckCircle2 className="mr-1 h-4 w-4" />
                                )}
                                Mark as Done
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
                                    Verify &amp; Complete
                                </Button>
                            </>
                        )}

                        <div className="flex flex-col items-end gap-2">
                            {isCompleted && (
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={downloadPdf}
                                    disabled={loading}
                                >
                                    <Download className="mr-1 h-4 w-4" />
                                    Download Fulfillment Record
                                </Button>
                            )}

                            {(isCompleted || isCancelled) && (
                                <p className="text-xs text-muted-foreground">
                                    {isCompleted
                                        ? "This job request has been verified and completed."
                                        : "This job request was cancelled."}
                                </p>
                            )}
                        </div>
                    </div>
                </div>

                {/* Stat strip */}
                <div className="relative mt-8 grid grid-cols-2 gap-px overflow-hidden rounded-xl border bg-border sm:grid-cols-4">
                    <Stat
                        label="Needed by"
                        value={shortDate(request.needed_at)}
                        icon={ClockIcon}
                    />
                    <Stat
                        label="Created"
                        value={shortDate(request.created_at)}
                        icon={CalendarIcon}
                    />
                    <Stat
                        label="Provider cost"
                        value={fulfillment ? money(fulfillment.total_cost) : "—"}
                        icon={WalletIcon}
                        accent={Boolean(fulfillment)}
                    />
                    <Stat
                        label="Proofs"
                        value={String(proofCount)}
                        icon={HashIcon}
                    />
                </div>
            </div>

            {/* Active inline form — rendered above the split so it is always visible */}
            {mode === "disapprove" && (
                <div className="mb-6 space-y-3 rounded-xl border border-destructive/40 bg-destructive/5 p-5">
                    <div>
                        <h2 className="text-sm font-semibold">Disapprove request</h2>
                        <p className="mt-1 text-xs text-muted-foreground">
                            A reason is required — the employee will see it.
                        </p>
                    </div>
                    <Label htmlFor="rejection-reason">
                        Reason for disapproval *
                    </Label>
                    <Textarea
                        id="rejection-reason"
                        rows={3}
                        placeholder="Explain why this job request is disapproved..."
                        value={rejectionReason}
                        onChange={(e) => setRejectionReason(e.target.value)}
                        disabled={loading}
                    />
                    <div className="flex justify-end gap-2">
                        <Button variant="ghost" onClick={closeMode} disabled={loading}>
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
                    </div>
                </div>
            )}

            {mode === "return" && (
                <div className="mb-6 space-y-3 rounded-xl border border-amber-500/40 bg-amber-500/5 p-5">
                    <div>
                        <h2 className="text-sm font-semibold">
                            Return for correction
                        </h2>
                        <p className="mt-1 text-xs text-muted-foreground">
                            The request goes back to{" "}
                            {employeeName(request.employee)} as in progress.
                        </p>
                    </div>
                    <Label htmlFor="correction-reason">Correction reason *</Label>
                    <Textarea
                        id="correction-reason"
                        rows={3}
                        placeholder="Explain what needs to be corrected..."
                        value={correctionReason}
                        onChange={(e) => setCorrectionReason(e.target.value)}
                        disabled={loading}
                    />
                    <div className="flex justify-end gap-2">
                        <Button variant="ghost" onClick={closeMode} disabled={loading}>
                            Back
                        </Button>
                        <Button onClick={returnForCorrection} disabled={loading}>
                            {loading && (
                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            )}
                            Return for Correction
                        </Button>
                    </div>
                </div>
            )}

            {(mode === "create" || mode === "edit") && (
                <div className="mb-6 rounded-xl border bg-card p-5">
                    <h2 className="text-sm font-semibold">
                        {mode === "edit"
                            ? "Edit fulfillment record"
                            : "Create fulfillment record"}
                    </h2>
                    <div className="mt-4">
                        <AdminFulfillmentForm
                            fulfillment={mode === "edit" ? fulfillment : null}
                            defaultServiceDate={request.needed_at}
                            loading={loading}
                            onFieldError={(_field, message) => setFormError(message)}
                            onSubmit={submitFulfillment}
                            onCancel={closeMode}
                        />
                    </div>
                    {formError && (
                        <p className="mt-2 text-sm text-destructive">{formError}</p>
                    )}
                </div>
            )}

            {/* Split layout: sidebar + request history */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-[280px_1fr]">
                {/* Sidebar */}
                <aside className="lg:sticky lg:top-6 lg:self-start">
                    <div className="space-y-4">
                        <Card className="gap-0 overflow-hidden py-0">
                            <div className={cn("h-1 w-full", accentColor)} />
                            <CardContent className="p-5">
                                <div className="mb-3 flex items-center gap-2 text-xs font-medium tracking-wider text-muted-foreground uppercase">
                                    <UserIcon className="h-3.5 w-3.5" />
                                    Requested By
                                </div>

                                <div className="flex items-center gap-3">
                                    <Avatar className="h-11 w-11 ring-2 ring-background">
                                        <AvatarFallback className="bg-primary/10 text-sm font-medium text-primary">
                                            {request.employee?.f_name?.[0] ?? "?"}
                                            {request.employee?.l_name?.[0] ?? ""}
                                        </AvatarFallback>
                                    </Avatar>
                                    <div className="min-w-0">
                                        <p className="truncate leading-tight font-medium">
                                            {employeeName(request.employee)}
                                        </p>
                                        <p className="truncate text-xs text-muted-foreground">
                                            {roleLabel(request.emp_role)}
                                        </p>
                                    </div>
                                </div>

                                <Separator className="my-4" />

                                <div className="flex items-center gap-2 text-sm">
                                    <PhoneIcon className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                                    <span className="truncate">
                                        {request.employee?.contact_number ||
                                            "No contact on file"}
                                    </span>
                                </div>
                            </CardContent>
                        </Card>

                        <Card className="gap-0 bg-muted/30 py-0">
                            <CardContent className="p-5">
                                <div className="mb-3 flex items-center gap-2 text-xs font-medium tracking-wider text-muted-foreground uppercase">
                                    <FileTextIcon className="h-3.5 w-3.5" />
                                    Summary
                                </div>
                                <dl className="space-y-2.5 text-sm">
                                    <div className="flex items-baseline justify-between gap-3">
                                        <dt className="text-muted-foreground">
                                            Status
                                        </dt>
                                        <dd className="font-medium">
                                            {status.label}
                                        </dd>
                                    </div>
                                    <div className="flex items-baseline justify-between gap-3">
                                        <dt className="text-muted-foreground">
                                            Job type
                                        </dt>
                                        <dd className="truncate font-medium">
                                            {request.job_type || "—"}
                                        </dd>
                                    </div>
                                    <div className="flex items-baseline justify-between gap-3">
                                        <dt className="text-muted-foreground">
                                            Provider
                                        </dt>
                                        <dd className="truncate font-medium">
                                            {fulfillment
                                                ? providerLabel(fulfillment)
                                                : "—"}
                                        </dd>
                                    </div>
                                    <div className="flex items-baseline justify-between gap-3">
                                        <dt className="text-muted-foreground">
                                            Provider cost
                                        </dt>
                                        <dd className="font-medium tabular-nums">
                                            {fulfillment
                                                ? money(fulfillment.total_cost)
                                                : "—"}
                                        </dd>
                                    </div>
                                </dl>
                            </CardContent>
                        </Card>
                    </div>
                </aside>

                {/* Main */}
                <main className="space-y-6">
                    {/* Request details */}
                    <Section title="Request details">
                        <dl className="mt-4 grid gap-x-6 gap-y-4 sm:grid-cols-2">
                            <Detail
                                label="Job type"
                                value={request.job_type || "—"}
                            />
                            <Detail
                                label="Role"
                                value={roleLabel(request.emp_role)}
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
                                label="Submitted"
                                value={dateTime(request.created_at)}
                            />
                            <Detail
                                className="sm:col-span-2"
                                label="Description"
                                value={request.description}
                            />
                            {request.remarks && (
                                <Detail
                                    className="sm:col-span-2"
                                    label="Remarks"
                                    value={request.remarks}
                                />
                            )}
                        </dl>
                    </Section>

                    {/* Review outcome */}
                    {!isPending && (
                        <Section title="Review outcome">
                            <dl className="mt-4 grid gap-x-6 gap-y-3 sm:grid-cols-2">
                                {request.reviewed_at && (
                                    <Detail
                                        label="Reviewed by"
                                        value={`${employeeName(
                                            request.reviewed_by
                                        )} · ${dateTime(request.reviewed_at)}`}
                                    />
                                )}
                                {request.verified_at && (
                                    <Detail
                                        label="Verified by"
                                        value={`${employeeName(
                                            request.verified_by
                                        )} · ${dateTime(request.verified_at)}`}
                                    />
                                )}
                                {request.rejection_reason && (
                                    <Detail
                                        className="sm:col-span-2"
                                        label="Reason for disapproval"
                                        value={request.rejection_reason}
                                    />
                                )}
                            </dl>
                        </Section>
                    )}

                    {/* Fulfillment record */}
                    {fulfillment ? (
                        <Section
                            title="Fulfillment record"
                            actions={
                                <>
                                    {canEditFulfillment && (
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            onClick={() => setMode("edit")}
                                            disabled={loading}
                                        >
                                            <Pencil className="mr-1 h-4 w-4" />
                                            Edit
                                        </Button>
                                    )}
                                </>
                            }
                        >
                            <dl className="mt-4 grid gap-x-6 gap-y-3 sm:grid-cols-2">
                                <Detail
                                    label="Fulfillment no."
                                    value={
                                        <span className="font-mono">
                                            {fulfillment.fulfillment_number ||
                                                `#${fulfillment.id}`}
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
                                {fulfillment.estimated_cost != null &&
                                    fulfillment.estimated_cost !==
                                        fulfillment.total_cost && (
                                        <Detail
                                            label="Agreed cost (initial)"
                                            value={money(
                                                fulfillment.estimated_cost
                                            )}
                                        />
                                    )}
                                <Detail
                                    label="Agreed cost with provider"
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
                            </dl>
                            <p className="mt-3 text-xs text-muted-foreground">
                                This is the provider cost for the service — it
                                is not charged to the client. Client charges
                                come from the service package and any
                                additional expenses on the case.
                            </p>
                        </Section>
                    ) : (
                        <Section title="Fulfillment record">
                            <div className="mt-4 flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed py-10 text-center">
                                <ClipboardList className="h-6 w-6 text-muted-foreground" />
                                <p className="text-sm font-medium">
                                    No fulfillment record yet
                                </p>
                                <p className="max-w-sm text-xs text-muted-foreground">
                                    {canCreateFulfillment
                                        ? "Create the record to capture the service provider, cost and completion proof."
                                        : "A fulfillment record is created once the request is approved."}
                                </p>
                            </div>
                        </Section>
                    )}

                    {/* Employee submission notes */}
                    {request.submission_remarks && (
                        <Section title="Employee submission notes">
                            <p className="mt-3 text-sm text-muted-foreground">
                                {request.submission_remarks}
                            </p>
                            {request.submitted_at && (
                                <p className="mt-1 text-xs text-muted-foreground">
                                    {dateTime(request.submitted_at)}
                                </p>
                            )}
                        </Section>
                    )}

                    {/* Returned for correction notice */}
                    {isInProgress && request.correction_reason && (
                        <div className="flex items-start gap-2 rounded-xl border border-amber-500/40 bg-amber-500/5 p-4">
                            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                            <div>
                                <p className="text-sm font-semibold">
                                    Returned for correction
                                </p>
                                <p className="mt-1 text-sm text-muted-foreground">
                                    {request.correction_reason}
                                </p>
                            </div>
                        </div>
                    )}

                    {/* Completion proof */}
                    <Section
                        title={`Completion proof${proofCount ? ` (${proofCount})` : ""}`}
                    >
                        {proofCount > 0 ? (
                            <div className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-4">
                                {proofs.map((proof) => {
                                    const isImage = /\.(jpe?g|png|webp)$/i.test(
                                        proof.file_url || proof.original_name || ""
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
                        ) : (
                            <p className="mt-3 text-sm text-muted-foreground">
                                {isAdminCreated
                                    ? "No proof of completion is required for this request."
                                    : "No completion proof has been submitted yet."}
                            </p>
                        )}
                    </Section>
                </main>
            </div>
        </div>
    );
}
