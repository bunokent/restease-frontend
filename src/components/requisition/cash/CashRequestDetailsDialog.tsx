import { useState } from "react";
import { CheckCircle2, CircleX, Loader2, Wallet, XCircle } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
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
    cancelCashDisbursementRequest,
    cancelCashReimbursementRequest,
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

import {
    cashStatusStyle,
    dateTime,
    employeeName,
    money,
    PAYMENT_METHODS,
    paymentMethodLabel,
    releaseStatusForKind,
    shortDate,
} from "./constants";

type Props =
    | {
          kind: "disbursement";
          request: CashDisbursementRequest;
          currentUserId?: string;
          canReview: boolean;
          onChanged: () => void;
          onOpenChange: (open: boolean) => void;
      }
    | {
          kind: "reimbursement";
          request: CashReimbursementRequest;
          currentUserId?: string;
          canReview: boolean;
          onChanged: () => void;
          onOpenChange: (open: boolean) => void;
      };

const today = () => new Date().toISOString().split("T")[0];

function Row({ label, value }: { label: string; value: React.ReactNode }) {
    return (
        <div className="flex flex-col gap-0.5 py-1.5">
            <span className="text-xs text-muted-foreground">{label}</span>
            <span className="text-sm font-medium break-words">{value}</span>
        </div>
    );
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

export default function CashRequestDetailsDialog(props: Props) {
    const { currentUserId, canReview, onChanged, onOpenChange } = props;

    const [loading, setLoading] = useState(false);
    const [mode, setMode] = useState<null | "reject" | "release">(null);

    const [rejectionReason, setRejectionReason] = useState("");

    const [releaseAmount, setReleaseAmount] = useState("");
    const [releaseDate, setReleaseDate] = useState(today());
    const [releaseMethod, setReleaseMethod] =
        useState<PaymentMethod>("cash");
    const [reference, setReference] = useState("");
    const [releaseRemarks, setReleaseRemarks] = useState("");

    const kind = props.kind;
    const request = props.request;

    const isDisbursement = kind === "disbursement";

    const detail = isDisbursement
        ? {
              number: request.request_number,
              title: request.purpose,
              category: request.expense_category,
              amount: request.requested_amount,
              dateLabel: "Required disbursement date",
              dateValue: request.required_disbursement_date,
              paymentMethod: request.payment_method,
              documentUrl: request.supporting_document_url,
              documentLabel: "Supporting document",
              description: null as string | null,
              justification: null as string | null,
              expenseDate: null as string | null,
              releaseAmount: request.actual_disbursed_amount,
              releaseDate: request.disbursed_at,
              releaseMethod: request.actual_payment_method,
              reference: request.reference_number,
          }
        : {
              number: request.reimbursement_number,
              title: request.expense_description,
              category: request.expense_category,
              amount: request.reimbursement_amount,
              dateLabel: "Expense date",
              dateValue: request.expense_date,
              paymentMethod: request.payment_method,
              documentUrl: request.receipt_url,
              documentLabel: "Receipt / proof of payment",
              description: request.expense_description,
              justification: request.business_justification,
              expenseDate: request.expense_date,
              releaseAmount: request.actual_reimbursed_amount,
              releaseDate: request.paid_at,
              releaseMethod: null as PaymentMethod | null,
              reference: request.payment_reference_number,
          };

    const status = cashStatusStyle(request.status);
    const isOwner =
        !!currentUserId && request.employee?.user_id === currentUserId;
    const isPending = request.status === "pending";
    const isApproved = request.status === "approved";
    const releaseStatus = releaseStatusForKind(kind);

    function openRelease() {
        setReleaseAmount(String(detail.amount ?? ""));
        setReleaseDate(today());
        setReleaseMethod(detail.paymentMethod);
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

    const cancel = () =>
        runAction(
            () =>
                isDisbursement
                    ? cancelCashDisbursementRequest(request.id)
                    : cancelCashReimbursementRequest(request.id),
            "Request cancelled successfully."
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
            isDisbursement ? "Request marked as disbursed." : "Request marked as paid."
        );
    };

    return (
        <Dialog open onOpenChange={onOpenChange}>
            <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
                <DialogHeader>
                    <DialogTitle className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-sm">{detail.number}</span>
                        <Badge variant="outline" className={status.className}>
                            {status.label}
                        </Badge>
                    </DialogTitle>
                </DialogHeader>

                <div className="space-y-1">
                    <h3 className="text-base font-semibold">
                        {isDisbursement ? "Cash Disbursement" : "Cash Reimbursement"}
                    </h3>
                    <p className="text-sm text-muted-foreground">
                        {detail.title}
                    </p>
                </div>

                <div className="divide-y rounded-md border px-3">
                    <Row label="Requested by" value={employeeName(request.employee)} />
                    <Row label="Expense category" value={detail.category} />
                    <Row
                        label={isDisbursement ? "Requested amount" : "Reimbursement amount"}
                        value={money(detail.amount)}
                    />
                    <Row label={detail.dateLabel} value={shortDate(detail.dateValue)} />
                    <Row
                        label="Preferred payment method"
                        value={paymentMethodLabel(detail.paymentMethod)}
                    />

                    {detail.description && (
                        <Row label="Expense description" value={detail.description} />
                    )}
                    {detail.justification && (
                        <Row
                            label="Business justification"
                            value={detail.justification}
                        />
                    )}
                    {detail.documentUrl && (
                        <Row
                            label={detail.documentLabel}
                            value={
                                <a
                                    href={detail.documentUrl}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="text-primary underline underline-offset-2"
                                >
                                    View attachment
                                </a>
                            }
                        />
                    )}
                    {request.remarks && (
                        <Row label="Remarks" value={request.remarks} />
                    )}
                    <Row label="Submitted" value={dateTime(request.created_at)} />

                    {request.reviewed_at && (
                        <Row
                            label="Reviewed by"
                            value={`${employeeName(
                                request.reviewed_by
                            )} · ${dateTime(request.reviewed_at)}`}
                        />
                    )}
                    {request.rejection_reason && (
                        <Row
                            label="Rejection reason"
                            value={request.rejection_reason}
                        />
                    )}
                    {detail.releaseAmount !== null && (
                        <>
                            <Row
                                label={
                                    isDisbursement
                                        ? "Actual disbursed amount"
                                        : "Actual reimbursed amount"
                                }
                                value={money(detail.releaseAmount)}
                            />
                            {detail.releaseMethod && (
                                <Row
                                    label="Actual payment method"
                                    value={paymentMethodLabel(detail.releaseMethod)}
                                />
                            )}
                            <Row
                                label={
                                    isDisbursement ? "Disbursed on" : "Paid on"
                                }
                                value={shortDate(detail.releaseDate)}
                            />
                            <Row
                                label="Reference number"
                                value={detail.reference ?? "—"}
                            />
                        </>
                    )}
                </div>

                {/* Reject form */}
                {mode === "reject" && (
                    <div className="space-y-2 rounded-md border border-destructive/40 bg-destructive/5 p-3">
                        <Label>Reason for rejection *</Label>
                        <Textarea
                            rows={3}
                            placeholder="Explain why this request is rejected..."
                            value={rejectionReason}
                            onChange={(e) => setRejectionReason(e.target.value)}
                            disabled={loading}
                        />
                        <div className="flex justify-end gap-2">
                            <Button
                                variant="ghost"
                                size="sm"
                                onClick={closeMode}
                                disabled={loading}
                            >
                                Cancel
                            </Button>
                            <Button
                                variant="destructive"
                                size="sm"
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

                {/* Release form */}
                {mode === "release" && (
                    <div className="space-y-3 rounded-md border bg-muted/30 p-3">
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
                        )}

                        <div className="space-y-2">
                            <Label>Reference number *</Label>
                            <Input
                                placeholder="e.g. Voucher / cheque / transaction no."
                                value={reference}
                                onChange={(e) => setReference(e.target.value)}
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

                        <div className="flex justify-end gap-2">
                            <Button
                                variant="ghost"
                                size="sm"
                                onClick={closeMode}
                                disabled={loading}
                            >
                                Cancel
                            </Button>
                            <Button
                                size="sm"
                                onClick={release}
                                disabled={loading}
                            >
                                {loading && (
                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                )}
                                Confirm{" "}
                                {isDisbursement ? "Disbursement" : "Payment"}
                            </Button>
                        </div>
                    </div>
                )}

                {/* Actions */}
                {mode === null && (
                    <div className="flex flex-wrap justify-end gap-2">
                        {isPending && isOwner && (
                            <Button
                                variant="outline"
                                onClick={cancel}
                                disabled={loading}
                            >
                                <XCircle className="mr-1 h-4 w-4" />
                                Cancel Request
                            </Button>
                        )}

                        {isPending && canReview && (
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

                        {isApproved && canReview && (
                            <Button onClick={openRelease} disabled={loading}>
                                <Wallet className="mr-1 h-4 w-4" />
                                {isDisbursement
                                    ? "Mark as Disbursed"
                                    : "Mark as Paid"}
                            </Button>
                        )}

                        {!isPending &&
                            !(isApproved && canReview) &&
                            !(isPending && isOwner) && (
                                <Button
                                    variant="outline"
                                    onClick={() => onOpenChange(false)}
                                >
                                    Close
                                </Button>
                            )}
                    </div>
                )}

                {request.status === releaseStatus && (
                    <p className="text-center text-xs text-muted-foreground">
                        This request has already been{" "}
                        {isDisbursement ? "disbursed" : "paid"}.
                    </p>
                )}
            </DialogContent>
        </Dialog>
    );
}
