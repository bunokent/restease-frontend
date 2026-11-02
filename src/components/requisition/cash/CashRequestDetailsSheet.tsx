import { useState } from "react";
import {
    Banknote,
    CalendarDays,
    Download,
    FileText,
    Hash,
    ImageIcon,
    Loader2,
    Pencil,
    ReceiptText,
    RotateCcw,
    Wallet,
    X,
    XCircle,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import {
    Sheet,
    SheetContent,
    SheetDescription,
    SheetFooter,
    SheetHeader,
    SheetTitle,
} from "@/components/ui/sheet";

import {
    cancelCashAdvanceRequest,
    cancelCashDisbursementRequest,
    cancelCashReimbursementRequest,
    downloadCashAdvanceForm,
    downloadCashDisbursementForm,
    downloadCashReimbursementForm,
    resubmitCashAdvanceRequest,
    resubmitCashDisbursementRequest,
    resubmitCashReimbursementRequest,
} from "@/services/requisition.service";
import type {
    CashAdvanceRequest,
    CashDisbursementRequest,
    CashReimbursementRequest,
    PaymentMethod,
} from "@/types/requisition.type";

import { toast } from "sonner";
import type { AxiosError } from "axios";

import CashAdvanceForm from "./CashAdvanceForm";
import CashDisbursementForm from "./CashDisbursementForm";
import CashReimbursementForm from "./CashReimbursementForm";
import CashRequestHistory from "./CashRequestHistory";
import {
    cashStatusStyle,
    dateTime,
    employeeName,
    money,
    paymentMethodLabel,
    shortDate,
} from "./constants";
import { cn } from "@/lib/utils";

type Props =
    | {
          kind: "disbursement";
          request: CashDisbursementRequest;
          currentUserId?: string;
          onChanged: () => void;
          onOpenChange: (open: boolean) => void;
      }
    | {
          kind: "reimbursement";
          request: CashReimbursementRequest;
          currentUserId?: string;
          onChanged: () => void;
          onOpenChange: (open: boolean) => void;
      }
    | {
          kind: "advance";
          request: CashAdvanceRequest;
          currentUserId?: string;
          onChanged: () => void;
          onOpenChange: (open: boolean) => void;
      };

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

/** Cheap client-side check — no network round-trip. */
function isImageUrl(url: string): boolean {
    const clean = url.split("?")[0].split("#")[0].toLowerCase();
    return /\.(png|jpe?g|gif|webp|avif|bmp|svg)$/.test(clean);
}

function Row({
    label,
    value,
    icon,
}: {
    label: string;
    value: React.ReactNode;
    icon?: React.ReactNode;
}) {
    return (
        <div className="flex items-start justify-between gap-4 py-3">
            <span className="shrink-0 pt-px text-xs font-medium text-muted-foreground">
                {label}
            </span>
            <span className="flex min-w-0 items-center gap-1.5 text-right text-sm font-medium text-foreground">
                {icon}
                <span className="break-words">{value}</span>
            </span>
        </div>
    );
}

/**
 * Full-screen image lightbox rendered on top of the sheet.
 * Tap anywhere or the X to close. Also closes on Escape.
 */
function ImageLightbox({
    src,
    alt,
    onClose,
}: {
    src: string;
    alt: string;
    onClose: () => void;
}) {
    return (
        <div
            role="dialog"
            aria-modal="true"
            aria-label={alt}
            className="fixed inset-0 z-[100] flex flex-col bg-black/90 backdrop-blur-sm"
            onClick={onClose}
            onKeyDown={(e) => e.key === "Escape" && onClose()}
            tabIndex={-1}
        >
            {/* Close button */}
            <button
                type="button"
                onClick={onClose}
                aria-label="Close image preview"
                className={cn(
                    "absolute right-4 z-10 flex h-10 w-10 items-center justify-center rounded-full",
                    "bg-white/10 text-white backdrop-blur transition-colors",
                    "hover:bg-white/20 active:bg-white/30",
                    "top-[max(1rem,env(safe-area-inset-top))]",
                )}
            >
                <X className="h-5 w-5" />
            </button>

            {/* Image — stop propagation so tapping it doesn't close */}
            <div className="flex min-h-0 flex-1 items-center justify-center p-4">
                <img
                    src={src}
                    alt={alt}
                    onClick={(e) => e.stopPropagation()}
                    className="max-h-full max-w-full rounded-lg object-contain shadow-2xl"
                />
            </div>

            {/* Caption */}
            <div
                className={cn(
                    "px-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-2 text-center",
                )}
            >
                <p className="text-sm font-medium text-white/90">{alt}</p>
                <p className="mt-0.5 text-xs text-white/50">
                    Tap outside to close
                </p>
            </div>
        </div>
    );
}

/**
 * Mobile bottom-sheet that shows an employee the full detail of one of their
 * own cash requests and lets them cancel it while it is still pending.
 * Processing (approve / reject / release) lives on the admin page.
 */
export default function CashRequestDetailsSheet({
    kind,
    request,
    currentUserId,
    onChanged,
    onOpenChange,
}: Props) {
    const [loading, setLoading] = useState(false);
    const [previewOpen, setPreviewOpen] = useState(false);
    const [editOpen, setEditOpen] = useState(false);

    const isDisbursement = kind === "disbursement";
    const isAdvance = kind === "advance";

    const detail = isDisbursement
        ? {
              number: request.request_number,
              title: request.purpose,
              amount: request.requested_amount,
              dateLabel: "Needed by",
              dateValue: request.required_disbursement_date,
              documentUrl: request.supporting_document_url,
              documentLabel: "Supporting document",
              description: null as string | null,
              justification: null as string | null,
              category: request.expense_category as string | null,
              releaseAmount: request.actual_disbursed_amount,
              releaseDate: request.disbursed_at,
              releaseMethod: request.actual_payment_method as PaymentMethod | null,
              reference: request.reference_number,
              paymentMethod: request.payment_method,
          }
        : isAdvance
          ? {
                number: request.advance_number,
                title: "Cash Advance",
                amount: request.advance_amount,
                dateLabel: "Required by",
                dateValue: request.required_date,
                documentUrl: null as string | null,
                documentLabel: "Supporting document",
                description: null as string | null,
                justification: null as string | null,
                category: null as string | null,
                releaseAmount: request.actual_released_amount,
                releaseDate: request.released_at,
                releaseMethod:
                    request.actual_payment_method as PaymentMethod | null,
                reference: request.reference_number,
                paymentMethod: request.payment_method,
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
                category: request.expense_category as string | null,
                releaseAmount: request.actual_reimbursed_amount,
                releaseDate: request.paid_at,
                releaseMethod:
                    request.actual_payment_method as PaymentMethod | null,
                reference: request.payment_reference_number,
                paymentMethod: request.payment_method,
            };

    const status = cashStatusStyle(request.status, kind);
    const isOwner =
        !!currentUserId && request.employee?.user_id === currentUserId;
    const isPending = request.status === "pending";
    const isReturned = request.status === "returned";
    const canCancel = isOwner && (isPending || isReturned);
    const canEdit = isOwner && (isPending || isReturned);
    const canDownloadForm = !!request.form_generated_at;
    // A disbursement raised from a purchase order shows that order's number.
    const linkedPurchaseOrder = isDisbursement
        ? ((request as CashDisbursementRequest).purchase_order ?? null)
        : null;

    const attachmentIsImage =
        !!detail.documentUrl && isImageUrl(detail.documentUrl);

    async function cancel() {
        setLoading(true);
        try {
            if (isDisbursement) {
                await cancelCashDisbursementRequest(request.id);
            } else if (isAdvance) {
                await cancelCashAdvanceRequest(request.id);
            } else {
                await cancelCashReimbursementRequest(request.id);
            }
            toast.success("Request cancelled successfully.");
            onChanged();
            onOpenChange(false);
        } catch (error) {
            toast.error(extractErrorMessage(error));
        } finally {
            setLoading(false);
        }
    }

    async function resubmit() {
        setLoading(true);
        try {
            if (isDisbursement) {
                await resubmitCashDisbursementRequest(request.id);
            } else if (isAdvance) {
                await resubmitCashAdvanceRequest(request.id);
            } else {
                await resubmitCashReimbursementRequest(request.id);
            }
            toast.success("Request resubmitted successfully.");
            onChanged();
            onOpenChange(false);
        } catch (error) {
            toast.error(extractErrorMessage(error));
        } finally {
            setLoading(false);
        }
    }

    async function downloadForm() {
        setLoading(true);
        try {
            if (isDisbursement) {
                await downloadCashDisbursementForm(
                    request.id,
                    (request as CashDisbursementRequest).request_number
                );
            } else if (isAdvance) {
                await downloadCashAdvanceForm(
                    request.id,
                    (request as CashAdvanceRequest).advance_number
                );
            } else {
                await downloadCashReimbursementForm(
                    request.id,
                    (request as CashReimbursementRequest).reimbursement_number
                );
            }
        } catch (error) {
            toast.error(extractErrorMessage(error));
        } finally {
            setLoading(false);
        }
    }

    return (
        <>
            <Sheet open onOpenChange={onOpenChange}>
                <SheetContent
                    side="bottom"
                    className="flex max-h-[92vh] flex-col gap-0 rounded-t-3xl p-0"
                >
                    {/* Grab handle — mobile affordance */}
                    <div className="flex justify-center pt-3 pb-1">
                        <span
                            className="h-1.5 w-10 rounded-full bg-muted-foreground/20"
                            aria-hidden="true"
                        />
                    </div>

                    <SheetHeader className="border-b px-5 py-3 pr-12">
                        <div className="flex items-center gap-3">
                            <span
                                className={cn(
                                    "flex h-10 w-10 shrink-0 items-center justify-center rounded-full",
                                    "bg-primary/10 text-primary",
                                )}
                            >
                                {isDisbursement ? (
                                    <Wallet className="h-5 w-5" />
                                ) : isAdvance ? (
                                    <Banknote className="h-5 w-5" />
                                ) : (
                                    <ReceiptText className="h-5 w-5" />
                                )}
                            </span>
                            <div className="flex min-w-0 flex-1 flex-col">
                                <SheetTitle className="truncate text-sm font-semibold leading-tight">
                                    {isDisbursement
                                        ? "Cash Disbursement"
                                        : isAdvance
                                          ? "Cash Advance"
                                          : "Cash Reimbursement"}
                                </SheetTitle>
                                <SheetDescription className="truncate font-mono text-[11px] uppercase tracking-wider">
                                    {detail.number}
                                </SheetDescription>
                            </div>
                        </div>
                        <Badge
                            variant="outline"
                            className={cn(
                                "absolute right-12 top-3 h-6 rounded-full border-0 px-2.5 text-[10px] font-semibold uppercase tracking-wide",
                                status.className,
                            )}
                        >
                            {status.label}
                        </Badge>
                    </SheetHeader>

                    <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
                        <div className="px-5 py-4">
                            {/* Amount hero */}
                            <div className="rounded-2xl border border-border/60 bg-muted/40 p-4">
                                <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                                    {isDisbursement
                                        ? "Requested amount"
                                        : isAdvance
                                          ? "Advance amount"
                                          : "Reimbursement amount"}
                                </p>
                                <p className="mt-1.5 text-3xl font-bold leading-none tracking-tight tabular-nums">
                                    {money(detail.amount)}
                                </p>
                                <p className="mt-2 line-clamp-2 text-sm leading-snug text-muted-foreground">
                                    {detail.title}
                                </p>
                            </div>

                            {/* Primary details */}
                            <div className="mt-5">
                                <h3 className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                                    Details
                                </h3>
                                <div className="divide-y divide-border/60">
                                    <Row
                                        label="Requested by"
                                        value={employeeName(request.employee)}
                                    />
                                    {detail.category && (
                                        <Row
                                            label="Category"
                                            value={detail.category}
                                        />
                                    )}
                                    {linkedPurchaseOrder && (
                                        <Row
                                            label="Purchase order"
                                            value={
                                                linkedPurchaseOrder.po_number
                                            }
                                            icon={
                                                <Hash className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                                            }
                                        />
                                    )}
                                    <Row
                                        label={detail.dateLabel}
                                        value={shortDate(detail.dateValue)}
                                        icon={
                                            <CalendarDays className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                                        }
                                    />
                                    <Row
                                        label="Payment method"
                                        value={paymentMethodLabel(
                                            detail.paymentMethod,
                                        )}
                                    />
                                </div>
                            </div>

                            {/* Description / justification */}
                            {(detail.description || detail.justification) && (
                                <div className="mt-5">
                                    <h3 className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                                        Description
                                    </h3>
                                    <div className="divide-y divide-border/60">
                                        {detail.description && (
                                            <Row
                                                label="Description"
                                                value={detail.description}
                                            />
                                        )}
                                        {detail.justification && (
                                            <Row
                                                label="Justification"
                                                value={detail.justification}
                                            />
                                        )}
                                    </div>
                                </div>
                            )}

                            {/* Attachments */}
                            {detail.documentUrl && (
                                <div className="mt-5">
                                    <h3 className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                                        Attachment
                                    </h3>

                                    {attachmentIsImage ? (
                                        /* Image → inline preview, tap to expand */
                                        <button
                                            type="button"
                                            onClick={() =>
                                                setPreviewOpen(true)
                                            }
                                            aria-label={`Preview ${detail.documentLabel}`}
                                            className={cn(
                                                "group relative block w-full overflow-hidden rounded-xl border border-border/60 bg-card",
                                                "transition-all active:scale-[0.99]",
                                                "hover:border-primary/30",
                                            )}
                                        >
                                            <div className="relative aspect-[4/3] w-full bg-muted/40">
                                                <img
                                                    src={detail.documentUrl}
                                                    alt={detail.documentLabel}
                                                    loading="lazy"
                                                    className="h-full w-full object-cover"
                                                />
                                                {/* Tap-to-zoom hint overlay */}
                                                <span
                                                    className={cn(
                                                        "absolute inset-x-0 bottom-0 flex items-center gap-2",
                                                        "bg-gradient-to-t from-black/60 to-transparent px-3 pb-2.5 pt-8",
                                                        "text-xs font-medium text-white",
                                                    )}
                                                >
                                                    <ImageIcon className="h-3.5 w-3.5" />
                                                    Tap to preview
                                                </span>
                                            </div>
                                        </button>
                                    ) : (
                                        /* Non-image → open in new tab (PDF, etc.) */
                                        <a
                                            href={detail.documentUrl}
                                            target="_blank"
                                            rel="noreferrer"
                                            className={cn(
                                                "flex items-center gap-3 rounded-xl border border-border/60 bg-card p-3.5",
                                                "transition-colors active:bg-muted/50",
                                                "hover:border-primary/30 hover:bg-muted/30",
                                            )}
                                        >
                                            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                                                <FileText className="h-4 w-4" />
                                            </span>
                                            <span className="flex min-w-0 flex-1 flex-col">
                                                <span className="truncate text-sm font-medium">
                                                    {detail.documentLabel}
                                                </span>
                                                <span className="text-[11px] text-muted-foreground">
                                                    Tap to open
                                                </span>
                                            </span>
                                        </a>
                                    )}
                                </div>
                            )}

                            {/* Timeline / status */}
                            <div className="mt-5">
                                <h3 className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                                    Timeline
                                </h3>
                                <div className="divide-y divide-border/60">
                                    <Row
                                        label="Submitted"
                                        value={dateTime(request.created_at)}
                                    />
                                    {request.reviewed_at && (
                                        <Row
                                            label="Reviewed"
                                            value={`${employeeName(
                                                request.reviewed_by,
                                            )} · ${dateTime(request.reviewed_at)}`}
                                        />
                                    )}
                                    {request.remarks && (
                                        <Row
                                            label="Remarks"
                                            value={request.remarks}
                                        />
                                    )}
                                    {request.rejection_reason && (
                                        <Row
                                            label="Rejection reason"
                                            value={request.rejection_reason}
                                        />
                                    )}
                                    {request.return_reason && (
                                        <Row
                                            label="Returned for correction"
                                            value={request.return_reason}
                                        />
                                    )}
                                    {request.form_generated_at && (
                                        <Row
                                            label="Form generated"
                                            value={`${dateTime(
                                                request.form_generated_at,
                                            )}${
                                                request.form_generated_by
                                                    ? ` · ${employeeName(
                                                          request.form_generated_by,
                                                      )}`
                                                    : ""
                                            }`}
                                        />
                                    )}
                                    {request.signed_at && (
                                        <Row
                                            label="Form signed"
                                            value={dateTime(request.signed_at)}
                                        />
                                    )}
                                    {request.completed_at && (
                                        <Row
                                            label={
                                                isDisbursement
                                                    ? "Completed (Disbursed)"
                                                    : isAdvance
                                                      ? "Completed (Released)"
                                                      : "Completed (Paid)"
                                            }
                                            value={`${dateTime(
                                                request.completed_at,
                                            )}${
                                                request.completed_by
                                                    ? ` · ${employeeName(
                                                          request.completed_by,
                                                      )}`
                                                    : ""
                                            }`}
                                        />
                                    )}
                                    {detail.releaseAmount !== null && (
                                        <>
                                            <Row
                                                label={
                                                    isDisbursement
                                                        ? "Disbursed"
                                                        : isAdvance
                                                          ? "Released"
                                                          : "Reimbursed"
                                                }
                                                value={money(
                                                    detail.releaseAmount,
                                                )}
                                            />
                                            {detail.releaseMethod && (
                                                <Row
                                                    label="Actual method"
                                                    value={paymentMethodLabel(
                                                        detail.releaseMethod,
                                                    )}
                                                />
                                            )}
                                            <Row
                                                label={
                                                    isDisbursement
                                                        ? "Disbursed on"
                                                        : isAdvance
                                                          ? "Released on"
                                                          : "Paid on"
                                                }
                                                value={shortDate(
                                                    detail.releaseDate,
                                                )}
                                            />
                                            <Row
                                                label="Reference"
                                                value={
                                                    detail.reference ?? "—"
                                                }
                                            />
                                        </>
                                    )}
                                </div>
                            </div>

                            {/* History trail — compact for phones */}
                            <CashRequestHistory
                                updates={request.updates}
                                currentEmployeeId={request.employee?.id}
                                variant="employee"
                            />

                            {/* Bottom breathing room */}
                            <div className="h-4" />
                        </div>
                    </div>

                    <SheetFooter
                        className={cn(
                            "border-t bg-background/95 px-5 py-4 backdrop-blur",
                            "pb-[max(1rem,env(safe-area-inset-bottom))]",
                        )}
                    >
                        <div className="flex w-full flex-col gap-2">
                            {canDownloadForm && (
                                <Button
                                    className="h-12 w-full rounded-xl"
                                    onClick={downloadForm}
                                    disabled={loading}
                                >
                                    {loading ? (
                                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                    ) : (
                                        <Download className="mr-2 h-4 w-4" />
                                    )}
                                    Download{" "}
                                    {isDisbursement
                                        ? "Disbursement"
                                        : isAdvance
                                          ? "Advance"
                                          : "Reimbursement"}{" "}
                                    Form
                                </Button>
                            )}

                            {canEdit && (
                                <Button
                                    variant="outline"
                                    className="h-12 w-full rounded-xl"
                                    onClick={() => setEditOpen(true)}
                                    disabled={loading}
                                >
                                    <Pencil className="mr-2 h-4 w-4" />
                                    Edit Request
                                </Button>
                            )}

                            {isReturned && isOwner && (
                                <Button
                                    variant={canEdit ? "outline" : "default"}
                                    className="h-12 w-full rounded-xl"
                                    onClick={resubmit}
                                    disabled={loading}
                                >
                                    {loading ? (
                                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                    ) : (
                                        <RotateCcw className="mr-2 h-4 w-4" />
                                    )}
                                    Resubmit Request
                                </Button>
                            )}

                            {canCancel ? (
                                <Button
                                    variant="outline"
                                    className="h-12 w-full rounded-xl border-destructive/30 text-destructive hover:bg-destructive/5 hover:text-destructive active:bg-destructive/10"
                                    onClick={cancel}
                                    disabled={loading}
                                >
                                    {loading ? (
                                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                    ) : (
                                        <XCircle className="mr-2 h-4 w-4" />
                                    )}
                                    Cancel Request
                                </Button>
                            ) : (
                                !canDownloadForm && !canEdit && (
                                    <Button
                                        variant="outline"
                                        className="h-12 w-full rounded-xl"
                                        onClick={() => onOpenChange(false)}
                                    >
                                        Close
                                    </Button>
                                )
                            )}
                        </div>
                    </SheetFooter>
                </SheetContent>
            </Sheet>

            {/* Edit dialog — create/edit share the same form component */}
            <Dialog open={editOpen} onOpenChange={setEditOpen}>
                <DialogContent className="max-h-[92vh] overflow-y-auto rounded-t-3xl max-sm:top-auto max-sm:bottom-0 max-sm:left-0 max-sm:w-full max-sm:max-w-full max-sm:translate-x-0 max-sm:translate-y-0 max-sm:rounded-b-none sm:max-w-lg">
                    <DialogHeader>
                        <DialogTitle className="pr-6">
                            Edit{" "}
                            {isDisbursement
                                ? "Cash Disbursement"
                                : isAdvance
                                  ? "Cash Advance"
                                  : "Cash Reimbursement"}{" "}
                            Request
                        </DialogTitle>
                        <DialogDescription className="font-mono text-[11px] uppercase tracking-wider">
                            {detail.number}
                        </DialogDescription>
                    </DialogHeader>

                    {isDisbursement ? (
                        <CashDisbursementForm
                            request={request as CashDisbursementRequest}
                            onSuccess={() => {
                                setEditOpen(false);
                                onChanged();
                            }}
                        />
                    ) : isAdvance ? (
                        <CashAdvanceForm
                            request={request as CashAdvanceRequest}
                            onSuccess={() => {
                                setEditOpen(false);
                                onChanged();
                            }}
                        />
                    ) : (
                        <CashReimbursementForm
                            request={request as CashReimbursementRequest}
                            onSuccess={() => {
                                setEditOpen(false);
                                onChanged();
                            }}
                        />
                    )}
                </DialogContent>
            </Dialog>

            {/* Full-screen image preview — rendered above the sheet */}
            {previewOpen && detail.documentUrl && (
                <ImageLightbox
                    src={detail.documentUrl}
                    alt={detail.documentLabel}
                    onClose={() => setPreviewOpen(false)}
                />
            )}
        </>
    );
}