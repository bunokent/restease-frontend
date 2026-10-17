import { useState } from "react";
import {
    CheckCircle2,
    CircleX,
    FileText,
    Loader2,
    ReceiptText,
    Wallet,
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
    approveCashDisbursementRequest,
    approveCashReimbursementRequest,
    disburseCashDisbursementRequest,
    payCashReimbursementRequest,
    rejectCashDisbursementRequest,
    rejectCashReimbursementRequest,
} from "@/services/requisition.service";
import type {
    CashDisbursementRequest,
    CashReimbursementRequest,
    PaymentMethod,
} from "@/types/requisition.type";

import { toast } from "sonner";
import type { AxiosError } from "axios";
import { cn } from "@/lib/utils";

import DocumentPreviewDialog from "@/components/requisition/DocumentPreviewDialog";

import {
    cashStatusStyle,
    dateTime,
    employeeName,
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
          onChanged: () => void;
          onOpenChange: (open: boolean) => void;
      }
    | {
          kind: "reimbursement";
          request: CashReimbursementRequest;
          onChanged: () => void;
          onOpenChange: (open: boolean) => void;
      };

const today = () => new Date().toISOString().split("T")[0];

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
 * Desktop review dialog used by administrators to approve, reject, or release
 * (disburse / pay) a cash request. Kept separate from the employee sheet so the
 * processing workflow can use a roomier, two-column desktop layout.
 */
export default function AdminCashRequestReviewDialog({
    kind,
    request,
    onChanged,
    onOpenChange,
}: Props) {
    const [loading, setLoading] = useState(false);
    const [mode, setMode] = useState<null | "reject" | "release">(null);
    const [previewOpen, setPreviewOpen] = useState(false);

    const [rejectionReason, setRejectionReason] = useState("");

    const [releaseAmount, setReleaseAmount] = useState("");
    const [releaseDate, setReleaseDate] = useState(today());
    const [releaseMethod, setReleaseMethod] = useState<PaymentMethod>("cash");
    const [reference, setReference] = useState("");
    const [releaseRemarks, setReleaseRemarks] = useState("");

    const isDisbursement = kind === "disbursement";

    const detail =
        kind === "disbursement"
            ? {
                  number: request.request_number,
                  title: request.purpose,
                  amount: request.requested_amount,
                  dateLabel: "Required disbursement date",
                  dateValue: request.required_disbursement_date,
                  documentUrl: request.supporting_document_url,
                  documentLabel: "Supporting document",
                  description: null as string | null,
                  justification: null as string | null,
                  releaseAmount: request.actual_disbursed_amount,
                  releaseDate: request.disbursed_at,
                  releaseMethod:
                      request.actual_payment_method as PaymentMethod | null,
                  reference: request.reference_number,
              }
            : {
                  number: request.reimbursement_number,
                  title: request.expense_description,
                  amount: request.reimbursement_amount,
                  dateLabel: "Expense date",
                  dateValue: request.expense_date,
                  documentUrl: request.receipt_url,
                  documentLabel: "Receipt / proof of payment",
                  description: request.expense_description,
                  justification: request.business_justification,
                  releaseAmount: request.actual_reimbursed_amount,
                  releaseDate: request.paid_at,
                  releaseMethod: null as PaymentMethod | null,
                  reference: request.payment_reference_number,
              };

    const status = cashStatusStyle(request.status);
    const isPending = request.status === "pending";
    const isApproved = request.status === "approved";
    const isReleased = request.status === releaseStatusForKind(kind);

    function openRelease() {
        setReleaseAmount(String(detail.amount ?? ""));
        setReleaseDate(today());
        setReleaseMethod(
            (isDisbursement
                ? (request as CashDisbursementRequest).payment_method
                : (request as CashReimbursementRequest).payment_method) ||
                "cash"
        );
        setReference("");
        setReleaseRemarks("");
        setMode("release");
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
            () =>
                isDisbursement
                    ? approveCashDisbursementRequest(request.id)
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
                    : rejectCashReimbursementRequest(
                          request.id,
                          rejectionReason.trim()
                      ),
            "Request rejected."
        );
    };

    const release = () => {
        const amount = Number(releaseAmount);

        if (!amount || amount <= 0) {
            toast.error("Enter a valid amount.");
            return;
        }
        if (!reference.trim()) {
            toast.error("A payment reference number is required.");
            return;
        }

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
                    : payCashReimbursementRequest(request.id, {
                          actual_reimbursed_amount: amount,
                          paid_at: releaseDate,
                          payment_reference_number: reference.trim(),
                          remarks: releaseRemarks || null,
                      }),
            isDisbursement
                ? "Request marked as disbursed."
                : "Request marked as paid."
        );
    };

    return (
        <Dialog open onOpenChange={onOpenChange}>
            <DialogContent className="flex max-h-[90vh] flex-col gap-4 overflow-hidden sm:max-w-2xl">
                <DialogHeader>
                    <div className="flex flex-wrap items-center gap-2">
                        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-primary">
                            {isDisbursement ? (
                                <Wallet className="h-4 w-4" />
                            ) : (
                                <ReceiptText className="h-4 w-4" />
                            )}
                        </span>
                        <span className="font-mono text-sm text-muted-foreground">
                            {detail.number}
                        </span>
                        <Badge variant="outline" className={status.className}>
                            {status.label}
                        </Badge>
                    </div>
                    <DialogTitle>
                        {isDisbursement
                            ? "Cash Disbursement Request"
                            : "Cash Reimbursement Request"}
                    </DialogTitle>
                    <DialogDescription>{detail.title}</DialogDescription>
                </DialogHeader>

                <div className="-mx-4 min-h-0 flex-1 space-y-4 overflow-y-auto px-4">
                    <dl className="grid gap-x-6 gap-y-4 rounded-xl border bg-muted/30 p-4 sm:grid-cols-2">
                        <Detail
                            label="Requested by"
                            value={employeeName(request.employee)}
                        />
                        <Detail
                            label="Expense category"
                            value={request.expense_category}
                        />
                        <Detail
                            label={
                                isDisbursement
                                    ? "Requested amount"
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
                                (
                                    request as
                                        | CashDisbursementRequest
                                        | CashReimbursementRequest
                                ).payment_method
                            )}
                        />
                        <Detail
                            label="Submitted"
                            value={dateTime(request.created_at)}
                        />

                        {detail.description && (
                            <Detail
                                className="sm:col-span-2"
                                label="Expense description"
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
                                        onClick={() => setPreviewOpen(true)}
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
                                        label="Rejection reason"
                                        value={request.rejection_reason}
                                    />
                                )}
                                {detail.releaseAmount !== null && (
                                    <>
                                        <Detail
                                            label={
                                                isDisbursement
                                                    ? "Actual disbursed amount"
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
                                                    : "Paid on"
                                            }
                                            value={shortDate(
                                                detail.releaseDate
                                            )}
                                        />
                                        <Detail
                                            label="Reference number"
                                            value={detail.reference ?? "—"}
                                        />
                                    </>
                                )}
                            </div>

                            {isReleased && (
                                <p className="mt-3 text-xs text-muted-foreground">
                                    This request has already been{" "}
                                    {isDisbursement ? "disbursed" : "paid"}.
                                </p>
                            )}
                        </div>
                    )}

                    {/* Reject form */}
                    {mode === "reject" && (
                        <div className="space-y-2 rounded-xl border border-destructive/40 bg-destructive/5 p-4">
                            <Label>Reason for rejection *</Label>
                            <Textarea
                                rows={3}
                                placeholder="Explain why this request is rejected..."
                                value={rejectionReason}
                                onChange={(e) =>
                                    setRejectionReason(e.target.value)
                                }
                                disabled={loading}
                            />
                        </div>
                    )}

                    {/* Release form */}
                    {mode === "release" && (
                        <div className="space-y-3 rounded-xl border bg-muted/30 p-4">
                            <p className="text-sm font-semibold">
                                {isDisbursement
                                    ? "Record disbursement"
                                    : "Record payment"}
                            </p>

                            <div className="grid gap-3 sm:grid-cols-2">
                                <div className="space-y-2">
                                    <Label>Actual amount (₱) *</Label>
                                    <Input
                                        type="number"
                                        min="0.01"
                                        step="0.01"
                                        value={releaseAmount}
                                        onChange={(e) =>
                                            setReleaseAmount(e.target.value)
                                        }
                                        disabled={loading}
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label>
                                        {isDisbursement
                                            ? "Disbursement date"
                                            : "Payment date"}{" "}
                                        *
                                    </Label>
                                    <Input
                                        type="date"
                                        value={releaseDate}
                                        onChange={(e) =>
                                            setReleaseDate(e.target.value)
                                        }
                                        disabled={loading}
                                    />
                                </div>
                            </div>

                            {isDisbursement && (
                                <div className="space-y-2">
                                    <Label>Payment method *</Label>
                                    <Select
                                        value={releaseMethod}
                                        onValueChange={(value) =>
                                            setReleaseMethod(
                                                (value as PaymentMethod) ||
                                                    "cash"
                                            )
                                        }
                                        disabled={loading}
                                    >
                                        <SelectTrigger className="w-full">
                                            <SelectValue>
                                                {paymentMethodLabel(
                                                    releaseMethod
                                                )}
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
                            )}

                            <div className="space-y-2">
                                <Label>Reference number *</Label>
                                <Input
                                    placeholder="e.g. Voucher / cheque / transaction no."
                                    value={reference}
                                    onChange={(e) =>
                                        setReference(e.target.value)
                                    }
                                    disabled={loading}
                                />
                            </div>

                            <div className="space-y-2">
                                <Label>Remarks</Label>
                                <Textarea
                                    rows={2}
                                    value={releaseRemarks}
                                    onChange={(e) =>
                                        setReleaseRemarks(e.target.value)
                                    }
                                    disabled={loading}
                                />
                            </div>
                        </div>
                    )}
                </div>

                <DialogFooter className="sm:justify-end">
                    {mode === "reject" ? (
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
                                onClick={reject}
                                disabled={loading}
                            >
                                {loading && (
                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                )}
                                Confirm Rejection
                            </Button>
                        </>
                    ) : mode === "release" ? (
                        <>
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
                                Confirm{" "}
                                {isDisbursement ? "Disbursement" : "Payment"}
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

                            {isApproved && (
                                <Button onClick={openRelease} disabled={loading}>
                                    <Wallet className="mr-1 h-4 w-4" />
                                    {isDisbursement
                                        ? "Mark as Disbursed"
                                        : "Mark as Paid"}
                                </Button>
                            )}
                        </>
                    )}
                </DialogFooter>

                <DocumentPreviewDialog
                    url={detail.documentUrl}
                    title={detail.documentLabel}
                    open={previewOpen}
                    onOpenChange={setPreviewOpen}
                />
            </DialogContent>
        </Dialog>
    );
}
