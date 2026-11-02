import { useState } from "react";
import {
    AlertCircle,
    CalendarIcon,
    Banknote,
    Check,
    CheckCircle2,
    CircleX,
    ClipboardList,
    Download,
    FileText,
    HashIcon,
    Loader2,
    ReceiptText,
    Undo2,
    UserIcon,
    Wallet,
} from "lucide-react";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

import DocumentPreviewDialog from "@/components/requisition/DocumentPreviewDialog";
import {
    approveCashAdvanceRequest,
    approveCashDisbursementRequest,
    approveCashReimbursementRequest,
    awaitCashAdvanceSignature,
    awaitCashDisbursementSignature,
    awaitCashReimbursementSignature,
    completeCashAdvanceRequest,
    completeCashDisbursementRequest,
    completeCashReimbursementRequest,
    disburseCashDisbursementRequest,
    downloadCashAdvanceForm,
    downloadCashDisbursementForm,
    downloadCashReimbursementForm,
    payCashReimbursementRequest,
    rejectCashAdvanceRequest,
    rejectCashDisbursementRequest,
    rejectCashReimbursementRequest,
    releaseCashAdvanceRequest,
    returnCashAdvanceRequest,
    returnCashDisbursementRequest,
    returnCashReimbursementRequest,
} from "@/services/requisition.service";
import type {
    CashAdvanceRequest,
    CashDisbursementRequest,
    CashReimbursementRequest,
    CashRequest,
    CashRequestKind,
    PaymentMethod,
} from "@/types/requisition.type";

import { toast } from "sonner";
import type { AxiosError } from "axios";
import { cn } from "@/lib/utils";
import { useAuth } from "@/contexts/AuthContext";
import { useNavigate } from "react-router-dom";

import CashRequestHistory from "../CashRequestHistory";
import {
    awaitingStatusForKind,
    cashStatusStyle,
    dateTime,
    employeeName,
    kindLabel,
    money,
    PAYMENT_METHODS,
    paymentMethodLabel,
    releaseStatusForKind,
    shortDate,
} from "../constants";

type Props =
    | {
          kind: "disbursement";
          request: CashDisbursementRequest;
      }
    | {
          kind: "reimbursement";
          request: CashReimbursementRequest;
      }
    | {
          kind: "advance";
          request: CashAdvanceRequest;
      };

type Mode = null | "reject" | "return" | "release";

const today = () => new Date().toISOString().split("T")[0];

/** The steps a cash request walks through, per kind. */
const WORKFLOW_STEPS: Record<CashRequestKind, string[]> = {
    disbursement: [
        "Submitted",
        "Approved",
        "Release recorded",
        "Form generated",
        "Signed",
        "Disbursed",
    ],
    reimbursement: [
        "Submitted",
        "Approved",
        "Payment recorded",
        "Form generated",
        "Signed",
        "Paid",
    ],
    advance: [
        "Submitted",
        "Approved",
        "Release recorded",
        "Form generated",
        "Signed",
        "Released",
    ],
};

/** How many workflow steps are already done for a given status. */
function completedSteps(status: string): number {
    switch (status) {
        case "approved":
        case "awaiting_disbursement":
        case "awaiting_payment":
        case "awaiting_release":
            return 2;
        case "form_generated":
            return 4;
        case "awaiting_signed_form":
            return 5;
        case "completed":
        case "disbursed":
        case "paid":
        case "released":
            return 6;
        default:
            return 1;
    }
}

function extractErrorMessage(
    error: unknown,
    field?: string
): string {
    const axiosError = error as AxiosError;
    const data = axiosError.response?.data as
        | { message?: string; errors?: Record<string, string[]> }
        | undefined;

    if (data?.errors) {
        if (field) {
            const first = data.errors[field]?.[0];
            if (first) return first;
        }
        const firstAny = Object.values(data.errors)[0]?.[0];
        if (firstAny) return firstAny;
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

/** Section card used for each block of the request. */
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
 * Full-page workspace for processing a single cash request (replaces the old
 * review modal).
 *
 *   pending              -> approve / reject / return for correction
 *   awaiting_*           -> record the release (disbursement / payment)
 *   form_generated       -> hand the form over for signature
 *   awaiting_signed_form -> mark the transaction complete
 *   completed            -> read-only summary + downloadable form
 */
export default function AdminCashRequestProcessView({
    kind,
    request: initial,
}: Props) {
    const [request, setRequest] = useState<CashRequest>(initial);
    const [loading, setLoading] = useState(false);
    const [mode, setMode] = useState<Mode>(null);
    const [previewOpen, setPreviewOpen] = useState(false);

    const [rejectionReason, setRejectionReason] = useState("");
    const [returnReason, setReturnReason] = useState("");

    const [releaseAmount, setReleaseAmount] = useState("");
    const [releaseDate, setReleaseDate] = useState(today());
    const [releaseMethod, setReleaseMethod] = useState<PaymentMethod>("cash");
    const [reference, setReference] = useState("");
    const [releaseRemarks, setReleaseRemarks] = useState("");
    const [releaseAmountError, setReleaseAmountError] = useState<string | null>(null);

    // The signed-in admin — the requester's name is skipped in the trail when
    // the admin is the one who filed the request.
    const { user } = useAuth();
    const navigate = useNavigate();
    const roleBase = user?.active_role === "admin" ? "/admin" : "/hr";
    const currentEmployeeId = user?.employee?.id ?? null;

    const isDisbursement = kind === "disbursement";
    const isAdvance = kind === "advance";

    const detail = isDisbursement
        ? {
              number: (request as CashDisbursementRequest).request_number,
              title: (request as CashDisbursementRequest).purpose,
              amount: (request as CashDisbursementRequest).requested_amount,
              dateLabel: "Required disbursement date",
              dateValue: (request as CashDisbursementRequest)
                  .required_disbursement_date,
              documentUrl: (request as CashDisbursementRequest)
                  .supporting_document_url,
              documentLabel: "Supporting document",
              description: null as string | null,
              justification: null as string | null,
              category: (request as CashDisbursementRequest)
                  .expense_category as string | null,
              preferredMethod: (request as CashDisbursementRequest)
                  .payment_method,
              releaseAmount: (request as CashDisbursementRequest)
                  .actual_disbursed_amount,
              releaseDate: (request as CashDisbursementRequest).disbursed_at,
              releaseMethod: (request as CashDisbursementRequest)
                  .actual_payment_method as PaymentMethod | null,
              reference: (request as CashDisbursementRequest).reference_number,
          }
        : isAdvance
          ? {
                number: (request as CashAdvanceRequest).advance_number,
                title: "Cash Advance",
                amount: (request as CashAdvanceRequest).advance_amount,
                dateLabel: "Required date",
                dateValue: (request as CashAdvanceRequest).required_date,
                documentUrl: null as string | null,
                documentLabel: "Supporting document",
                description: null as string | null,
                justification: null as string | null,
                category: null as string | null,
                preferredMethod: (request as CashAdvanceRequest).payment_method,
                releaseAmount: (request as CashAdvanceRequest)
                    .actual_released_amount,
                releaseDate: (request as CashAdvanceRequest).released_at,
                releaseMethod: (request as CashAdvanceRequest)
                    .actual_payment_method as PaymentMethod | null,
                reference: (request as CashAdvanceRequest).reference_number,
            }
          : {
              number: (request as CashReimbursementRequest).reimbursement_number,
              title: (request as CashReimbursementRequest).expense_description,
              amount: (request as CashReimbursementRequest).reimbursement_amount,
              dateLabel: "Expense date",
              dateValue: (request as CashReimbursementRequest).expense_date,
              documentUrl: (request as CashReimbursementRequest).receipt_url,
              documentLabel: "Receipt / proof of payment",
              description: (request as CashReimbursementRequest)
                  .expense_description,
              justification: (request as CashReimbursementRequest)
                  .business_justification,
              category: (request as CashReimbursementRequest)
                  .expense_category as string | null,
              preferredMethod: (request as CashReimbursementRequest)
                  .payment_method,
              releaseAmount: (request as CashReimbursementRequest)
                  .actual_reimbursed_amount,
              releaseDate: (request as CashReimbursementRequest).paid_at,
              releaseMethod: (request as CashReimbursementRequest)
                  .actual_payment_method as PaymentMethod | null,
              reference: (request as CashReimbursementRequest)
                  .payment_reference_number,
          };

    const status = cashStatusStyle(request.status, kind);
    const isPending = request.status === "pending";
    const isAwaiting =
        request.status === "approved" ||
        request.status === awaitingStatusForKind(kind);
    const isFormGenerated = request.status === "form_generated";
    const isAwaitingSignature = request.status === "awaiting_signed_form";
    const isCompleted =
        request.status === "completed" ||
        request.status === releaseStatusForKind(kind);
    const hasForm = !!request.form_generated_at;
    const canReturn = isPending || isAwaiting;
    const hasRelease = detail.releaseAmount !== null;
    // Payroll-category disbursements settle a payroll period; link straight to it.
    const payrollPeriodId = isDisbursement
        ? ((request as CashDisbursementRequest).payroll_period_id ?? null)
        : null;
    const showPayrollLink =
        isDisbursement &&
        (detail.category ?? "").trim().toLowerCase() === "payroll" &&
        !!payrollPeriodId;
    // A disbursement raised automatically from a purchase order links back to it.
    const linkedPurchaseOrder = isDisbursement
        ? ((request as CashDisbursementRequest).purchase_order ?? null)
        : null;
    // A release may be recorded while the request is approved, and corrected
    // later on — but never once the transaction is closed.
    const canRelease =
        isAwaiting ||
        (hasRelease &&
            !isCompleted &&
            request.status !== "rejected" &&
            request.status !== "cancelled");

    const steps = WORKFLOW_STEPS[kind];
    const done = completedSteps(request.status);

    const accentColor = isCompleted
        ? "bg-green-500"
        : request.status === "rejected"
          ? "bg-red-500"
          : request.status === "cancelled"
            ? "bg-gray-400"
            : request.status === "returned"
              ? "bg-orange-500"
              : "bg-primary";

    function closeMode() {
        setMode(null);
        setRejectionReason("");
        setReturnReason("");
        setReleaseAmountError(null);
    }

    function openRelease() {
        setReleaseAmount(String(detail.amount ?? ""));
        setReleaseDate(today());
        setReleaseMethod(detail.preferredMethod || "cash");
        setReference(detail.reference ?? "");
        setReleaseRemarks("");
        setMode("release");
    }

    /** Run a workflow action and keep the page in sync with the response. */
    async function runAction(
        action: () => Promise<CashRequest>,
        successMessage: string,
        options?: {
            field?: string;
            onFieldError?: (message: string) => void;
        }
    ) {
        setLoading(true);
        try {
            const updated = await action();
            setRequest(updated);
            toast.success(successMessage);
            options?.onFieldError?.("");
            closeMode();
        } catch (error) {
            if (options?.onFieldError) {
                // Prefer the field-specific message, fall back to the generic one.
                const fieldMsg = extractErrorMessage(error, options.field);
                options.onFieldError(fieldMsg);
            }
            toast.error(extractErrorMessage(error));
        } finally {
            setLoading(false);
        }
    }

    const approve = () =>
        runAction(
            () =>
                isDisbursement
                    ? approveCashDisbursementRequest(request.id)
                    : isAdvance
                      ? approveCashAdvanceRequest(request.id)
                      : approveCashReimbursementRequest(request.id),
            "Request approved successfully."
        );

    const reject = () => {
        if (!rejectionReason.trim()) {
            toast.error("A reason for rejection is required.");
            return;
        }

        runAction(
            () =>
                isDisbursement
                    ? rejectCashDisbursementRequest(
                          request.id,
                          rejectionReason.trim()
                      )
                    : isAdvance
                      ? rejectCashAdvanceRequest(
                            request.id,
                            rejectionReason.trim()
                        )
                      : rejectCashReimbursementRequest(
                            request.id,
                            rejectionReason.trim()
                        ),
            "Request rejected."
        );
    };

    const returnForCorrection = () => {
        if (!returnReason.trim()) {
            toast.error("A reason for returning the request is required.");
            return;
        }

        runAction(
            () =>
                isDisbursement
                    ? returnCashDisbursementRequest(
                          request.id,
                          returnReason.trim()
                      )
                    : isAdvance
                      ? returnCashAdvanceRequest(
                            request.id,
                            returnReason.trim()
                        )
                      : returnCashReimbursementRequest(
                            request.id,
                            returnReason.trim()
                        ),
            "Request returned for correction."
        );
    };

    const release = () => {
        const amount = Number(releaseAmount);

        setReleaseAmountError(null); // clear any previous backend error

        if (!amount || amount <= 0) {
            setReleaseAmountError("Enter a valid amount.");
            return;
        }

        const maxAmount = Number(detail.amount);
        if (Number.isFinite(maxAmount) && maxAmount > 0 && amount > maxAmount) {
            setReleaseAmountError(
                `The amount released cannot exceed the ${
                    isDisbursement || isAdvance ? "requested" : "reimbursement"
                } amount of ${money(maxAmount)}.`
            );
            return;
        }

        // Field name the backend uses for validation errors on the amount.
        const amountField = isDisbursement
            ? "actual_disbursed_amount"
            : isAdvance
              ? "actual_released_amount"
              : "actual_reimbursed_amount";

        runAction(
            () =>
                isDisbursement
                    ? disburseCashDisbursementRequest(request.id, {
                        actual_disbursed_amount: amount,
                        disbursed_at: releaseDate,
                        actual_payment_method: releaseMethod,
                        reference_number: reference.trim(),
                        remarks: releaseRemarks || null,
                    })
                    : isAdvance
                      ? releaseCashAdvanceRequest(request.id, {
                            actual_released_amount: amount,
                            released_at: releaseDate,
                            actual_payment_method: releaseMethod,
                            reference_number: reference.trim(),
                            remarks: releaseRemarks || null,
                        })
                      : payCashReimbursementRequest(request.id, {
                        actual_reimbursed_amount: amount,
                        paid_at: releaseDate,
                        actual_payment_method: releaseMethod,
                        payment_reference_number: reference.trim(),
                        remarks: releaseRemarks || null,
                    }),
            "Release details recorded. The form is ready to download.",
            {
                field: amountField,
                onFieldError: (message) =>
                    setReleaseAmountError(message || null),
            }
        );
    };

    const markAwaitingSignature = () =>
        runAction(
            () =>
                isDisbursement
                    ? awaitCashDisbursementSignature(request.id)
                    : isAdvance
                      ? awaitCashAdvanceSignature(request.id)
                      : awaitCashReimbursementSignature(request.id),
            "Form marked as awaiting signature."
        );

    const complete = () =>
        runAction(
            () =>
                isDisbursement
                    ? completeCashDisbursementRequest(request.id)
                    : isAdvance
                      ? completeCashAdvanceRequest(request.id)
                      : completeCashReimbursementRequest(request.id),
            isDisbursement
                ? "Transaction marked as disbursed."
                : isAdvance
                  ? "Transaction marked as released."
                  : "Transaction marked as paid."
        );

    const downloadForm = async () => {
        setLoading(true);
        try {
            await (isDisbursement
                ? downloadCashDisbursementForm(
                      request.id,
                      (request as CashDisbursementRequest).request_number
                  )
                : isAdvance
                  ? downloadCashAdvanceForm(
                        request.id,
                        (request as CashAdvanceRequest).advance_number
                    )
                  : downloadCashReimbursementForm(
                        request.id,
                        (request as CashReimbursementRequest)
                            .reimbursement_number
                    ));
        } catch (error) {
            toast.error(extractErrorMessage(error));
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="mx-auto w-full max-w-6xl">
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
                            <Badge
                                variant="outline"
                                className="rounded-full text-xs font-medium"
                            >
                                {isDisbursement ? (
                                    <Wallet className="mr-1 h-3 w-3" />
                                ) : isAdvance ? (
                                    <Banknote className="mr-1 h-3 w-3" />
                                ) : (
                                    <ReceiptText className="mr-1 h-3 w-3" />
                                )}
                                {kindLabel(kind)}
                            </Badge>
                        </div>

                        <div>
                            <p className="text-xs font-medium tracking-[0.2em] text-muted-foreground uppercase">
                                {isDisbursement
                                    ? "Disbursement request"
                                    : isAdvance
                                      ? "Cash advance request"
                                      : "Reimbursement request"}
                            </p>
                            <h1 className="mt-1 text-3xl font-semibold tracking-tight sm:text-4xl">
                                {detail.title}
                            </h1>
                            <p className="mt-1 font-mono text-sm text-muted-foreground">
                                {detail.number}
                            </p>
                        </div>

                        <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
                            <CalendarIcon className="h-3.5 w-3.5" />
                            Submitted {dateTime(request.created_at)}
                        </p>
                    </div>

                    {/* Primary actions */}
                    <div className="flex shrink-0 flex-col items-start gap-2 sm:items-end">
                        <div className="flex flex-wrap items-center gap-2">
                            {canReturn && (
                                <Button
                                    variant="outline"
                                    className="text-orange-600 dark:text-orange-500"
                                    onClick={() => setMode("return")}
                                    disabled={loading}
                                >
                                    <Undo2 className="mr-1 h-4 w-4" />
                                    Return
                                </Button>
                            )}

                            {isPending && (
                                <>
                                    <Button
                                        variant="outline"
                                        className="text-destructive"
                                        onClick={() => setMode("reject")}
                                        disabled={loading}
                                    >
                                        <CircleX className="mr-1 h-4 w-4" />
                                        Reject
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

                            {canRelease && (
                                <Button
                                    onClick={openRelease}
                                    disabled={loading}
                                >
                                    <Wallet className="mr-1 h-4 w-4" />
                                    {hasRelease
                                        ? "Update release details"
                                        : isDisbursement
                                          ? "Record disbursement"
                                          : isAdvance
                                            ? "Record release"
                                            : "Record payment"}
                                </Button>
                            )}

                            {isFormGenerated && (
                                <Button
                                    onClick={markAwaitingSignature}
                                    disabled={loading}
                                >
                                    <FileText className="mr-1 h-4 w-4" />
                                    Awaiting Signature
                                </Button>
                            )}

                            {isAwaitingSignature && (
                                <Button onClick={complete} disabled={loading}>
                                    <CheckCircle2 className="mr-1 h-4 w-4" />
                                    Mark as{" "}
                                    {isDisbursement
                                        ? "Disbursed"
                                        : isAdvance
                                          ? "Released"
                                          : "Paid"}
                                </Button>
                            )}

                            {hasForm && (
                                <Button
                                    variant="secondary"
                                    onClick={downloadForm}
                                    disabled={loading}
                                >
                                    <Download className="mr-1 h-4 w-4" />
                                    Download Form
                                </Button>
                            )}
                        </div>

                        {showPayrollLink && (
                            <Button
                                variant="outline"
                                className="border-primary/30 bg-primary/5 text-primary hover:bg-primary/10 hover:text-primary"
                                disabled={loading}
                                onClick={() =>
                                    navigate(
                                        `${roleBase}/payroll/${payrollPeriodId}`
                                    )
                                }
                            >
                                <ReceiptText className="mr-1 h-4 w-4" />
                                View Payroll Details
                            </Button>
                        )}
                    </div>
                </div>

                {/* Stat strip */}
                <div className="relative mt-8 grid grid-cols-2 gap-px overflow-hidden rounded-xl border bg-border sm:grid-cols-4">
                    <Stat
                        label={
                            isDisbursement
                                ? "Requested"
                                : isAdvance
                                  ? "Advance"
                                  : "Reimbursement"
                        }
                        value={money(detail.amount)}
                        icon={Wallet}
                        accent
                    />
                    <Stat
                        label={
                            isDisbursement
                                ? "Disbursed"
                                : isAdvance
                                  ? "Released"
                                  : "Paid"
                        }
                        value={
                            detail.releaseAmount !== null
                                ? money(detail.releaseAmount)
                                : "—"
                        }
                        icon={ReceiptText}
                    />
                    <Stat
                        label="Payment method"
                        value={paymentMethodLabel(
                            detail.releaseMethod ?? detail.preferredMethod
                        )}
                        icon={HashIcon}
                    />
                    <Stat
                        label={detail.dateLabel}
                        value={shortDate(detail.dateValue)}
                        icon={CalendarIcon}
                    />
                </div>
            </div>

            {/* Active inline forms — rendered above the split so they stay visible */}
            {mode === "reject" && (
                <div className="mb-6 space-y-3 rounded-xl border border-destructive/40 bg-destructive/5 p-5">
                    <div>
                        <h2 className="text-sm font-semibold">
                            Reject request
                        </h2>
                        <p className="mt-1 text-xs text-muted-foreground">
                            A reason is required — the employee will see it.
                        </p>
                    </div>
                    <Label htmlFor="rejection-reason">
                        Reason for rejection *
                    </Label>
                    <Textarea
                        id="rejection-reason"
                        rows={3}
                        placeholder="Explain why this request is rejected..."
                        value={rejectionReason}
                        onChange={(e) => setRejectionReason(e.target.value)}
                        disabled={loading}
                    />
                    <div className="flex justify-end gap-2">
                        <Button
                            variant="ghost"
                            onClick={closeMode}
                            disabled={loading}
                        >
                            Back
                        </Button>
                        <Button
                            variant="destructive"
                            onClick={reject}
                            disabled={loading}
                        >
                            {loading && (
                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            )}
                            Confirm Rejection
                        </Button>
                    </div>
                </div>
            )}

            {mode === "return" && (
                <div className="mb-6 space-y-3 rounded-xl border border-orange-500/40 bg-orange-500/5 p-5">
                    <div>
                        <h2 className="text-sm font-semibold">
                            Return for correction
                        </h2>
                        <p className="mt-1 text-xs text-muted-foreground">
                            The request goes back to{" "}
                            {employeeName(request.employee)} for correction and
                            resubmission.
                        </p>
                    </div>
                    <Label htmlFor="return-reason">
                        Reason for returning *
                    </Label>
                    <Textarea
                        id="return-reason"
                        rows={3}
                        placeholder="Tell the employee what needs to be corrected..."
                        value={returnReason}
                        onChange={(e) => setReturnReason(e.target.value)}
                        disabled={loading}
                    />
                    <div className="flex justify-end gap-2">
                        <Button
                            variant="ghost"
                            onClick={closeMode}
                            disabled={loading}
                        >
                            Back
                        </Button>
                        <Button
                            className="bg-orange-600 text-white hover:bg-orange-700"
                            onClick={returnForCorrection}
                            disabled={loading}
                        >
                            {loading ? (
                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            ) : (
                                <Undo2 className="mr-2 h-4 w-4" />
                            )}
                            Return for Correction
                        </Button>
                    </div>
                </div>
            )}

            {mode === "release" && (
                <div className="mb-6 space-y-3 rounded-xl border bg-card p-5">
                    <div>
                        <h2 className="text-sm font-semibold">
                            {isDisbursement
                                ? "Record disbursement"
                                : isAdvance
                                  ? "Record release"
                                  : "Record payment"}
                        </h2>
                        <p className="mt-1 text-xs text-muted-foreground">
                            These details are printed on the generated form.
                        </p>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2">
                        <div className="space-y-2">
                            <Label htmlFor="release-amount">
                                Actual amount (₱) *
                            </Label>
                            <Input
                                id="release-amount"
                                type="number"
                                min="0.01"
                                max={detail.amount}
                                step="0.01"
                                value={releaseAmount}
                                onChange={(e) => {
                                    setReleaseAmount(e.target.value);
                                    if (releaseAmountError) setReleaseAmountError(null);
                                }}
                                disabled={loading}
                                aria-invalid={!!releaseAmountError}
                                aria-describedby={
                                    releaseAmountError ? "release-amount-error" : undefined
                                }
                                className={cn(
                                    releaseAmountError &&
                                        "border-destructive focus-visible:ring-destructive/30"
                                )}
                            />
                            {releaseAmountError ? (
                                <p
                                    id="release-amount-error"
                                    className="flex items-start gap-1.5 text-xs text-destructive"
                                >
                                    <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                                    <span>{releaseAmountError}</span>
                                </p>
                            ) : (
                                <p className="text-xs text-muted-foreground">
                                    Cannot exceed {money(detail.amount)} — releasing less than the
                                    requested amount is allowed.
                                </p>
                            )}
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="release-date">
                                {isDisbursement
                                    ? "Disbursement date"
                                    : isAdvance
                                      ? "Release date"
                                      : "Payment date"}{" "}
                                *
                            </Label>
                            <Input
                                id="release-date"
                                type="date"
                                value={releaseDate}
                                onChange={(e) =>
                                    setReleaseDate(e.target.value)
                                }
                                disabled={loading}
                            />
                        </div>
                    </div>

                    <div className="space-y-2">
                        <Label>Payment method *</Label>
                        <Select
                            value={releaseMethod}
                            onValueChange={(value) =>
                                setReleaseMethod(
                                    (value as PaymentMethod) || "cash"
                                )
                            }
                            disabled={loading}
                        >
                            <SelectTrigger className="w-full">
                                <SelectValue>
                                    {paymentMethodLabel(releaseMethod)}
                                </SelectValue>
                            </SelectTrigger>
                            <SelectContent>
                                {PAYMENT_METHODS.map((method) => (
                                    <SelectItem
                                        key={method.value}
                                        value={method.value}
                                    >
                                        {method.label}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="release-reference">
                            Reference number
                        </Label>
                        <Input
                            id="release-reference"
                            placeholder="e.g. Voucher / cheque / transaction no. (if applicable)"
                            value={reference}
                            onChange={(e) => setReference(e.target.value)}
                            disabled={loading}
                        />
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="release-remarks">Remarks</Label>
                        <Textarea
                            id="release-remarks"
                            rows={2}
                            value={releaseRemarks}
                            onChange={(e) =>
                                setReleaseRemarks(e.target.value)
                            }
                            disabled={loading}
                        />
                    </div>

                    <div className="flex justify-end gap-2">
                        <Button
                            variant="ghost"
                            onClick={closeMode}
                            disabled={loading}
                        >
                            Back
                        </Button>
                        <Button onClick={release} disabled={loading}>
                            {loading && (
                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            )}
                            Record &amp; Generate Form
                        </Button>
                    </div>
                </div>
            )}

            {/* Split layout: sidebar + request details */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-[300px_1fr]">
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
                                            {request.employee?.l_name?.[0] ??
                                                ""}
                                        </AvatarFallback>
                                    </Avatar>
                                    <div className="min-w-0">
                                        <p className="truncate leading-tight font-medium">
                                            {employeeName(request.employee)}
                                        </p>
                                        <p className="truncate text-xs text-muted-foreground">
                                            {detail.category ?? kindLabel(kind)}
                                        </p>
                                    </div>
                                </div>

                                <Separator className="my-4" />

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
                                            Amount
                                        </dt>
                                        <dd className="font-medium tabular-nums">
                                            {money(detail.amount)}
                                        </dd>
                                    </div>
                                    <div className="flex items-baseline justify-between gap-3">
                                        <dt className="text-muted-foreground">
                                            {detail.dateLabel}
                                        </dt>
                                        <dd className="truncate font-medium">
                                            {shortDate(detail.dateValue)}
                                        </dd>
                                    </div>
                                    <div className="flex items-baseline justify-between gap-3">
                                        <dt className="text-muted-foreground">
                                            Payment method
                                        </dt>
                                        <dd className="truncate font-medium">
                                            {paymentMethodLabel(
                                                detail.preferredMethod
                                            )}
                                        </dd>
                                    </div>
                                </dl>
                            </CardContent>
                        </Card>

                        {/* Workflow */}
                        <Card className="gap-0 bg-muted/30 py-0">
                            <CardContent className="p-5">
                                <div className="mb-3 flex items-center gap-2 text-xs font-medium tracking-wider text-muted-foreground uppercase">
                                    <ClipboardList className="h-3.5 w-3.5" />
                                    Workflow
                                </div>

                                <ol className="space-y-3">
                                    {steps.map((step, index) => {
                                        const isDone = index < done;
                                        const isCurrent = index === done;

                                        return (
                                            <li
                                                key={step}
                                                className="flex items-start gap-2.5"
                                            >
                                                <span
                                                    className={cn(
                                                        "mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-[10px] font-semibold",
                                                        isDone &&
                                                            "border-green-500 bg-green-500 text-white",
                                                        isCurrent &&
                                                            "border-primary bg-primary text-primary-foreground",
                                                        !isDone &&
                                                            !isCurrent &&
                                                            "border-border text-muted-foreground"
                                                    )}
                                                >
                                                    {isDone ? (
                                                        <Check className="h-3 w-3" />
                                                    ) : (
                                                        index + 1
                                                    )}
                                                </span>
                                                <span
                                                    className={cn(
                                                        "text-sm",
                                                        isCurrent
                                                            ? "font-medium"
                                                            : "text-muted-foreground"
                                                    )}
                                                >
                                                    {step}
                                                </span>
                                            </li>
                                        );
                                    })}
                                </ol>
                            </CardContent>
                        </Card>
                    </div>
                </aside>

                <main className="space-y-6">
                    <Section title="Request details">
                        <dl className="mt-4 grid gap-x-6 gap-y-4 sm:grid-cols-2">
                            <Detail
                                label="Requested by"
                                value={employeeName(request.employee)}
                            />
                            {detail.category && (
                                <Detail
                                    label="Expense category"
                                    value={detail.category}
                                />
                            )}
                            <Detail
                                label={
                                    isDisbursement
                                        ? "Requested amount"
                                        : isAdvance
                                          ? "Advance amount"
                                          : "Reimbursement amount"
                                }
                                value={
                                    <span className="text-base font-semibold">
                                        {money(detail.amount)}
                                    </span>
                                }
                            />
                            <Detail
                                label={detail.dateLabel}
                                value={shortDate(detail.dateValue)}
                            />
                            <Detail
                                label="Preferred payment method"
                                value={paymentMethodLabel(
                                    detail.preferredMethod
                                )}
                            />
                            <Detail
                                label="Submitted"
                                value={dateTime(request.created_at)}
                            />

                            {linkedPurchaseOrder && (
                                <Detail
                                    label="Purchase order"
                                    value={
                                        roleBase === "/admin" ? (
                                            <Button
                                                variant="link"
                                                className="h-auto cursor-pointer p-0 font-mono text-sm font-medium"
                                                onClick={() =>
                                                    navigate(
                                                        `/admin/purchase-orders/${linkedPurchaseOrder.id}`
                                                    )
                                                }
                                            >
                                                {linkedPurchaseOrder.po_number}
                                            </Button>
                                        ) : (
                                            <span className="font-mono">
                                                {linkedPurchaseOrder.po_number}
                                            </span>
                                        )
                                    }
                                />
                            )}

                            {detail.description && (
                                <Detail
                                    className="sm:col-span-2"
                                    label={
                                        isAdvance ? "Purpose" : "Expense description"
                                    }
                                    value={detail.description}
                                />
                            )}
                            {detail.justification && (
                                <Detail
                                    className="sm:col-span-2"
                                    label="Business justification"
                                    value={detail.justification}
                                />
                            )}
                            {detail.documentUrl && (
                                <Detail
                                    className="sm:col-span-2"
                                    label={detail.documentLabel}
                                    value={
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            onClick={() =>
                                                setPreviewOpen(true)
                                            }
                                        >
                                            <FileText className="mr-1.5 h-3.5 w-3.5" />
                                            Preview attachment
                                        </Button>
                                    }
                                />
                            )}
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
                                {request.rejection_reason && (
                                    <Detail
                                        className="sm:col-span-2"
                                        label="Rejection reason"
                                        value={request.rejection_reason}
                                    />
                                )}
                                {request.return_reason && (
                                    <Detail
                                        className="sm:col-span-2"
                                        label="Returned for correction"
                                        value={request.return_reason}
                                    />
                                )}
                                {request.form_generated_at && (
                                    <Detail
                                        label="Form generated"
                                        value={`${dateTime(
                                            request.form_generated_at
                                        )}${
                                            request.form_generated_by
                                                ? ` · ${employeeName(
                                                      request.form_generated_by
                                                  )}`
                                                : ""
                                        }`}
                                    />
                                )}
                                {request.signed_at && (
                                    <Detail
                                        label="Form signed"
                                        value={dateTime(request.signed_at)}
                                    />
                                )}
                                {request.completed_at && (
                                    <Detail
                                        label={
                                            isDisbursement
                                                ? "Disbursed on"
                                                : isAdvance
                                                  ? "Released on"
                                                  : "Paid on"
                                        }
                                        value={dateTime(request.completed_at)}
                                    />
                                )}
                                {detail.releaseAmount !== null && (
                                    <>
                                        <Detail
                                            label={
                                                isDisbursement
                                                    ? "Actual disbursed amount"
                                                    : isAdvance
                                                      ? "Actual released amount"
                                                      : "Actual reimbursed amount"
                                            }
                                            value={money(detail.releaseAmount)}
                                        />
                                        {detail.releaseMethod && (
                                            <Detail
                                                label="Actual payment method"
                                                value={paymentMethodLabel(
                                                    detail.releaseMethod
                                                )}
                                            />
                                        )}
                                        <Detail
                                            label={
                                                isDisbursement
                                                    ? "Disbursed on"
                                                    : isAdvance
                                                      ? "Released on"
                                                      : "Paid on"
                                            }
                                            value={shortDate(detail.releaseDate)}
                                        />
                                        <Detail
                                            label="Reference number"
                                            value={detail.reference ?? "—"}
                                        />
                                    </>
                                )}
                            </dl>

                            {isCompleted && (
                                <p className="mt-3 text-xs text-muted-foreground">
                                    This transaction is complete — the request
                                    was{" "}
                                    {isDisbursement
                                        ? "disbursed"
                                        : isAdvance
                                          ? "released"
                                          : "paid"}
                                    .
                                </p>
                            )}
                            {isAwaitingSignature && (
                                <p className="mt-3 text-xs text-muted-foreground">
                                    The form is awaiting the employee&apos;s
                                    signature. Mark the transaction complete
                                    once the signed form is returned.
                                </p>
                            )}
                        </Section>
                    )}

                    {/* History trail — shared with the requester */}
                    {(request.updates?.length ?? 0) > 0 && (
                        <div className="rounded-xl border bg-card p-5">
                            <CashRequestHistory
                                updates={request.updates}
                                currentEmployeeId={currentEmployeeId}
                                variant="admin"
                                className="mt-0"
                            />
                        </div>
                    )}
                </main>
            </div>

            <DocumentPreviewDialog
                url={detail.documentUrl}
                title={detail.documentLabel}
                open={previewOpen}
                onOpenChange={setPreviewOpen}
            />
        </div>
    );
}
