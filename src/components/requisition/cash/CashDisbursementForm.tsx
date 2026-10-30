import { useState } from "react";
import {
    AlertCircle,
    CalendarIcon,
    FileText,
    Info,
    Loader2,
    Upload,
    X,
    ZoomIn,
} from "lucide-react";

import { Button } from "@/components/ui/button";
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

import { createCashDisbursementRequest, updateCashDisbursementRequest } from "@/services/requisition.service";
import type { CashDisbursementRequest, PaymentMethod } from "@/types/requisition.type";
import { EXPENSE_CATEGORIES, PAYMENT_METHODS, isPredefinedExpenseCategory } from "./constants";

import { toast } from "sonner";
import type { AxiosError } from "axios";
import { cn } from "@/lib/utils";

interface Props {
    onSuccess?: () => void;
    /**
     * When provided the form edits the existing request instead of creating a
     * new one. Only `pending` and `returned` requests may be edited.
     */
    request?: CashDisbursementRequest;
    /**
     * Payroll-period flow: the purpose and expense category are set by the
     * period and stay read-only.
     */
    lockPurpose?: boolean;
    lockExpenseCategory?: boolean;
    /** Payroll-period flow: no supporting document is collected. */
    hideSupportingDocument?: boolean;
    /**
     * Render the fields without the built-in submit footer, so the parent can
     * place the button at the very bottom of its own dialog. Pair with
     * `formId` so the external button can submit the form, and
     * `onLoadingChange` to mirror the submit state.
     */
    hideFooter?: boolean;
    formId?: string;
    onLoadingChange?: (loading: boolean) => void;
}

/** Resolve the stored supporting document's file name from its URL. */
function documentNameFromUrl(url: string | null): string {
    if (!url) return "supporting-document";

    try {
        const clean = url.split("?")[0].split("#")[0];
        return decodeURIComponent(clean.substring(clean.lastIndexOf("/") + 1));
    } catch {
        return "supporting-document";
    }
}

function Field({
    label,
    required,
    error,
    hint,
    children,
}: {
    label: string;
    required?: boolean;
    error?: string;
    hint?: string;
    children: React.ReactNode;
}) {
    return (
        <div className="space-y-2">
            <Label className="text-sm font-medium">
                {label}
                {required && <span className="text-destructive"> *</span>}
            </Label>
            {children}
            {hint && !error && (
                <p className="text-xs leading-relaxed text-muted-foreground">
                    {hint}
                </p>
            )}
            {error && (
                <p
                    className="flex items-start gap-1.5 text-xs font-medium text-destructive"
                    role="alert"
                >
                    <AlertCircle className="mt-px h-3.5 w-3.5 shrink-0" />
                    {error}
                </p>
            )}
        </div>
    );
}

const getDefaultDate = () => {
    const date = new Date();
    date.setDate(date.getDate() + 3);
    return date.toISOString().split("T")[0];
};

const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

const isImageFile = (file: File) =>
    file.type.startsWith("image/") ||
    /\.(png|jpe?g|gif|webp|avif|bmp|svg)$/i.test(file.name);

/** Cheap extension check for an already-stored document URL. */
const isImageUrl = (url: string) => {
    const clean = url.split("?")[0].split("#")[0].toLowerCase();
    return /\.(png|jpe?g|gif|webp|avif|bmp|svg)$/.test(clean);
};

/** Full-screen image preview overlay. Tap anywhere or the X to close. */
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
            <button
                type="button"
                onClick={onClose}
                aria-label="Close preview"
                className={cn(
                    "absolute right-4 z-10 flex h-10 w-10 items-center justify-center rounded-full",
                    "bg-white/10 text-white backdrop-blur transition-colors",
                    "hover:bg-white/20 active:bg-white/30",
                    "top-[max(1rem,env(safe-area-inset-top))]",
                )}
            >
                <X className="h-5 w-5" />
            </button>

            <div className="flex min-h-0 flex-1 items-center justify-center p-4">
                <img
                    src={src}
                    alt={alt}
                    onClick={(e) => e.stopPropagation()}
                    className="max-h-full max-w-full rounded-lg object-contain shadow-2xl"
                />
            </div>

            <div className="px-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-2 text-center">
                <p className="text-sm font-medium text-white/90">{alt}</p>
                <p className="mt-0.5 text-xs text-white/50">
                    Tap outside to close
                </p>
            </div>
        </div>
    );
}

export default function CashDisbursementForm({
    onSuccess,
    request,
    lockPurpose = false,
    lockExpenseCategory = false,
    hideSupportingDocument = false,
    hideFooter = false,
    formId,
    onLoadingChange,
}: Props) {
    const isEdit = !!request;
    const [loading, setLoading] = useState(false);
    const [errors, setErrors] = useState<Record<string, string[]> | null>(null);
    const [previewOpen, setPreviewOpen] = useState(false);

    const [form, setForm] = useState({
        purpose: request?.purpose ?? "",
        expense_category: request
            ? isPredefinedExpenseCategory(request.expense_category)
                ? request.expense_category
                : "Others"
            : "",
        custom_expense_category: request
            ? isPredefinedExpenseCategory(request.expense_category)
                ? ""
                : request.expense_category ?? ""
            : "",
        requested_amount:
            request?.requested_amount !== undefined
                ? String(request.requested_amount)
                : "",
        required_disbursement_date: request
            ? request.required_disbursement_date.split("T")[0]
            : getDefaultDate(),
        payment_method: (request?.payment_method ?? "cash") as PaymentMethod,
        remarks: request?.remarks ?? "",
    });
    const [supportingDocument, setSupportingDocument] = useState<File | null>(
        null,
    );
    const [existingDocumentUrl, setExistingDocumentUrl] = useState<string | null>(
        request?.supporting_document_url ?? null,
    );
    const [removeDocument, setRemoveDocument] = useState(false);
    const [previewUrl, setPreviewUrl] = useState<string | null>(null);

    function updateField(field: keyof typeof form, value: string) {
        setErrors((prev) => {
            if (!prev?.[field]) return prev;
            const next = { ...prev };
            delete next[field];
            return Object.keys(next).length ? next : null;
        });

        setForm((prev) => ({ ...prev, [field]: value }));
    }

    /**
     * Handles selecting a new file and clears the previous preview URL.
     * Revoking old object URLs avoids memory leaks across re-selections.
     */
    function handleFileChange(file: File | null) {
        if (previewUrl) {
            URL.revokeObjectURL(previewUrl);
            setPreviewUrl(null);
        }
        setPreviewOpen(false);

        setSupportingDocument(file);
        setRemoveDocument(false);

        if (file) {
            // A fresh upload supersedes whatever was stored before.
            setExistingDocumentUrl(null);
        }

        if (file && isImageFile(file)) {
            setPreviewUrl(URL.createObjectURL(file));
        }
    }

    /** Owner: drop the previously uploaded supporting document (on save). */
    function removeExistingDocument() {
        setPreviewUrl(null);
        setExistingDocumentUrl(null);
        setRemoveDocument(true);
    }

    /** Owner: detach the currently attached file (uploaded or stored). */
    function detachDocument() {
        if (supportingDocument) {
            handleFileChange(null);
            return;
        }

        removeExistingDocument();
    }

    function resetForm() {
        setForm({
            purpose: "",
            expense_category: "",
            custom_expense_category: "",
            requested_amount: "",
            required_disbursement_date: getDefaultDate(),
            payment_method: "cash",
            remarks: "",
        });
        handleFileChange(null);
    }

    async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault();
        setLoading(true);
        onLoadingChange?.(true);
        setErrors(null);

        const resolvedCategory = lockExpenseCategory
            ? (request?.expense_category ?? form.expense_category)
            : form.expense_category === "Others"
              ? form.custom_expense_category.trim()
              : form.expense_category;

        const payload = {
            purpose: lockPurpose
                ? (request?.purpose ?? form.purpose)
                : form.purpose,
            expense_category: resolvedCategory,
            requested_amount: Number(form.requested_amount),
            required_disbursement_date: form.required_disbursement_date,
            payment_method: form.payment_method,
            remarks: form.remarks || null,
        };

        try {
            if (request) {
                await updateCashDisbursementRequest(request.id, {
                    ...payload,
                    supporting_document: supportingDocument,
                    remove_supporting_document: removeDocument,
                });

                toast.success("Cash disbursement request updated successfully!");
            } else {
                await createCashDisbursementRequest({
                    ...payload,
                    supporting_document: supportingDocument,
                });

                toast.success("Cash disbursement request created successfully!");
                resetForm();
            }

            onSuccess?.();
        } catch (error) {
            const axiosError = error as AxiosError;

            if (axiosError.status === 422) {
                const responseData = axiosError.response?.data as {
                    errors?: Record<string, string[]>;
                    message?: string;
                };

                const fieldErrors = responseData?.errors;
                const hasFieldErrors =
                    !!fieldErrors && Object.keys(fieldErrors).length > 0;

                if (hasFieldErrors) {
                    setErrors(fieldErrors);
                } else {
                    toast.error(responseData?.message || "Validation failed");
                }
            } else {
                const errorMessage =
                    (axiosError.response?.data as { message?: string })
                        ?.message || "An error occurred";
                toast.error(errorMessage);
            }
        } finally {
            setLoading(false);
            onLoadingChange?.(false);
        }
    }

    const hasErrors = !!errors && Object.keys(errors).length > 0;
    const showPreview =
        !!supportingDocument && isImageFile(supportingDocument) && !!previewUrl;
    const storedName = existingDocumentUrl
        ? documentNameFromUrl(existingDocumentUrl)
        : null;
    const storedIsImage =
        !!existingDocumentUrl && isImageUrl(storedName ?? "");
    const hasAttachment = !!supportingDocument || !!existingDocumentUrl;

    return (
        <>
            <form
                id={formId}
                onSubmit={handleSubmit}
                className="flex flex-col"
            >
                <div className="space-y-4 px-1 pb-6">
                    {/* Info banner */}
                    <div className="flex items-start gap-2.5 rounded-xl border border-primary/15 bg-primary/5 p-3">
                        <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                        <p className="text-xs leading-relaxed text-muted-foreground">
                            {isEdit
                                ? "Update the details below, then save. Your request stays with the administrator for review."
                                : "Your request will be sent to an administrator for approval and fund release."}
                        </p>
                    </div>

                    {/* Error summary */}
                    {hasErrors && (
                        <div className="flex items-start gap-2.5 rounded-xl border border-destructive/30 bg-destructive/5 p-3 text-destructive">
                            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                            <p className="text-xs leading-relaxed font-medium">
                                Please fix the highlighted fields before
                                submitting.
                            </p>
                        </div>
                    )}

                    <Field
                        label="Purpose"
                        required
                        error={errors?.["purpose"]?.[0]}
                        hint={
                            lockPurpose
                                ? "Set by the payroll period and cannot be edited."
                                : undefined
                        }
                    >
                        {lockPurpose ? (
                            <div className="flex min-h-11 items-center rounded-xl border border-dashed bg-muted/40 px-3.5 py-2 text-sm text-muted-foreground">
                                {request?.purpose ?? form.purpose}
                            </div>
                        ) : (
                            <Input
                                className="h-11 rounded-xl"
                                placeholder="e.g. Purchase of embalming supplies"
                                value={form.purpose}
                                onChange={(e) =>
                                    updateField("purpose", e.target.value)
                                }
                                disabled={loading}
                                aria-invalid={!!errors?.["purpose"]}
                            />
                        )}
                    </Field>

                    <Field
                        label="Expense category"
                        required
                        error={errors?.["expense_category"]?.[0]}
                        hint={
                            lockExpenseCategory
                                ? "Set by the payroll period and cannot be edited."
                                : undefined
                        }
                    >
                        {lockExpenseCategory ? (
                            <div className="flex min-h-11 items-center rounded-xl border border-dashed bg-muted/40 px-3.5 py-2 text-sm text-muted-foreground">
                                {request?.expense_category ??
                                    form.expense_category}
                            </div>
                        ) : (
                            <>
                                <Select
                                    value={form.expense_category}
                                    onValueChange={(value) =>
                                        updateField(
                                            "expense_category",
                                            value || ""
                                        )
                                    }
                                    disabled={loading}
                                >
                                    <SelectTrigger
                                        className="h-11 w-full rounded-xl"
                                        aria-invalid={
                                            !!errors?.["expense_category"]
                                        }
                                    >
                                        <SelectValue>
                                            {form.expense_category ||
                                                "Select a category"}
                                        </SelectValue>
                                    </SelectTrigger>
                                    <SelectContent className="max-h-60 overflow-y-auto">
                                        {EXPENSE_CATEGORIES.map((category) => (
                                            <SelectItem
                                                key={category}
                                                value={category}
                                            >
                                                {category}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                                {form.expense_category === "Others" && (
                                    <Input
                                        id="custom-expense-category"
                                        placeholder="Specify category"
                                        value={form.custom_expense_category}
                                        onChange={(e) =>
                                            updateField(
                                                "custom_expense_category",
                                                e.target.value
                                            )
                                        }
                                        disabled={loading}
                                        className="h-11 rounded-xl"
                                        aria-invalid={
                                            !!errors?.["expense_category"]
                                        }
                                    />
                                )}
                                {form.expense_category !== "Others" && (
                                    <p className="text-xs text-muted-foreground">
                                        Need a category not listed? Choose{" "}
                                        <span className="font-medium">
                                            Others
                                        </span>{" "}
                                        and type it in.
                                    </p>
                                )}
                            </>
                        )}
                    </Field>

                    <div className="grid gap-4 sm:grid-cols-2">
                        <Field
                            label="Amount (₱)"
                            required
                            error={errors?.["requested_amount"]?.[0]}
                        >
                            <Input
                                className="h-11 rounded-xl tabular-nums"
                                type="number"
                                min="0.01"
                                step="0.01"
                                inputMode="decimal"
                                placeholder="0.00"
                                value={form.requested_amount}
                                onChange={(e) =>
                                    updateField(
                                        "requested_amount",
                                        e.target.value,
                                    )
                                }
                                disabled={loading}
                                aria-invalid={
                                    !!errors?.["requested_amount"]
                                }
                            />
                        </Field>

                        <Field
                            label="Required date"
                            required
                            error={
                                errors?.["required_disbursement_date"]?.[0]
                            }
                        >
                            <div className="relative">
                                <CalendarIcon className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                                <Input
                                    className="h-11 rounded-xl pl-10"
                                    type="date"
                                    min={
                                        new Date().toISOString().split("T")[0]
                                    }
                                    value={form.required_disbursement_date}
                                    onChange={(e) =>
                                        updateField(
                                            "required_disbursement_date",
                                            e.target.value,
                                        )
                                    }
                                    disabled={loading}
                                    aria-invalid={
                                        !!errors?.[
                                            "required_disbursement_date"
                                        ]
                                    }
                                />
                            </div>
                        </Field>
                    </div>

                    <Field
                        label="Preferred payment method"
                        required
                        error={errors?.["payment_method"]?.[0]}
                    >
                        <Select
                            value={form.payment_method}
                            onValueChange={(value) =>
                                updateField("payment_method", value || "cash")
                            }
                            disabled={loading}
                        >
                            <SelectTrigger
                                className="h-11 w-full rounded-xl"
                                aria-invalid={!!errors?.["payment_method"]}
                            >
                                <SelectValue>
                                    {PAYMENT_METHODS.find(
                                        (method) =>
                                            method.value ===
                                            form.payment_method,
                                    )?.label || "Select payment method"}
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
                    </Field>

                    {/* Supporting document — custom upload UI with image preview */}
                    {!hideSupportingDocument && (
                    <Field
                        label="Supporting document"
                        error={errors?.["supporting_document"]?.[0]}
                        hint="Optional. PDF, JPG, JPEG, or PNG up to 5MB."
                    >
                        {hasAttachment ? (
                            <div className="space-y-2">
                                {/* A newly picked image gets a local preview… */}
                                {showPreview && (
                                    <button
                                        type="button"
                                        onClick={() => setPreviewOpen(true)}
                                        aria-label={`Preview ${supportingDocument?.name}`}
                                        className={cn(
                                            "group relative block w-full overflow-hidden rounded-xl border border-border/70 bg-card",
                                            "transition-all active:scale-[0.99]",
                                            "hover:border-primary/40",
                                        )}
                                    >
                                        <div className="relative aspect-[4/3] w-full bg-muted/40">
                                            <img
                                                src={previewUrl ?? undefined}
                                                alt={
                                                    supportingDocument?.name
                                                }
                                                className="h-full w-full object-cover"
                                            />
                                            <span
                                                className={cn(
                                                    "absolute inset-x-0 bottom-0 flex items-center justify-center gap-1.5",
                                                    "bg-gradient-to-t from-black/60 to-transparent",
                                                    "px-3 pb-2.5 pt-8",
                                                    "text-xs font-medium text-white",
                                                )}
                                            >
                                                <ZoomIn className="h-3.5 w-3.5" />
                                                Tap to preview
                                            </span>
                                        </div>
                                    </button>
                                )}

                                {/* …while a stored image opens in a new tab. */}
                                {!supportingDocument &&
                                    storedIsImage &&
                                    existingDocumentUrl && (
                                        <a
                                            href={existingDocumentUrl}
                                            target="_blank"
                                            rel="noreferrer"
                                            className={cn(
                                                "group relative block w-full overflow-hidden rounded-xl border border-border/70 bg-card",
                                                "transition-all active:scale-[0.99]",
                                                "hover:border-primary/40",
                                            )}
                                        >
                                            <div className="relative aspect-[4/3] w-full bg-muted/40">
                                                <img
                                                    src={existingDocumentUrl}
                                                    alt={storedName ?? ""}
                                                    className="h-full w-full object-cover"
                                                />
                                                <span
                                                    className={cn(
                                                        "absolute inset-x-0 bottom-0 flex items-center justify-center gap-1.5",
                                                        "bg-gradient-to-t from-black/60 to-transparent",
                                                        "px-3 pb-2.5 pt-8",
                                                        "text-xs font-medium text-white",
                                                    )}
                                                >
                                                    <ZoomIn className="h-3.5 w-3.5" />
                                                    Stored · tap to open
                                                </span>
                                            </div>
                                        </a>
                                    )}

                                <div className="flex items-center gap-3 rounded-xl border border-border/70 bg-card p-3">
                                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                                        <FileText className="h-4 w-4" />
                                    </span>
                                    <div className="flex min-w-0 flex-1 flex-col">
                                        <span className="truncate text-sm font-medium">
                                            {supportingDocument?.name ??
                                                storedName}
                                        </span>
                                        <span className="text-[11px] text-muted-foreground">
                                            {supportingDocument
                                                ? formatFileSize(
                                                      supportingDocument.size,
                                                  )
                                                : "Stored file · replace or remove"}
                                        </span>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={detachDocument}
                                        disabled={loading}
                                        aria-label="Remove file"
                                        className={cn(
                                            "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg",
                                            "text-muted-foreground transition-colors",
                                            "hover:bg-destructive/10 hover:text-destructive",
                                            "active:bg-destructive/15",
                                            "disabled:pointer-events-none disabled:opacity-50",
                                        )}
                                    >
                                        <X className="h-4 w-4" />
                                    </button>
                                </div>
                            </div>
                        ) : (
                            <label
                                className={cn(
                                    "flex cursor-pointer items-center gap-3 rounded-xl border border-dashed border-border/80 bg-muted/30 p-3.5",
                                    "transition-colors",
                                    "hover:border-primary/40 hover:bg-muted/50",
                                    "active:bg-muted/60",
                                    loading &&
                                        "pointer-events-none opacity-50",
                                    errors?.["supporting_document"] &&
                                        "border-destructive/50",
                                )}
                            >
                                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-background text-muted-foreground">
                                    <Upload className="h-4 w-4" />
                                </span>
                                <div className="flex min-w-0 flex-1 flex-col">
                                    <span className="text-sm font-medium">
                                        Upload a file
                                    </span>
                                    <span className="text-[11px] text-muted-foreground">
                                        PDF, JPG, JPEG, PNG · up to 5MB
                                    </span>
                                </div>
                                <input
                                    type="file"
                                    accept=".pdf,.jpg,.jpeg,.png"
                                    className="sr-only"
                                    onChange={(e) =>
                                        handleFileChange(
                                            e.target.files?.[0] ?? null,
                                        )
                                    }
                                    disabled={loading}
                                />
                            </label>
                        )}
                    </Field>
                    )}

                    <Field label="Remarks" error={errors?.["remarks"]?.[0]}>
                        <Textarea
                            className="min-h-20 rounded-xl"
                            rows={3}
                            placeholder="Optional additional notes..."
                            value={form.remarks}
                            onChange={(e) =>
                                updateField("remarks", e.target.value)
                            }
                            disabled={loading}
                            aria-invalid={!!errors?.["remarks"]}
                        />
                    </Field>
                </div>

                {/* Sticky footer */}
                {!hideFooter && (
                    <div
                        className={cn(
                            "sticky bottom-0 -mx-4 border-t bg-popover/95 backdrop-blur",
                            "px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]",
                        )}
                    >
                        <Button
                            type="submit"
                            className="h-12 w-full rounded-xl text-sm font-semibold"
                            disabled={loading}
                        >
                            {loading ? (
                                <>
                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                    {isEdit ? "Saving..." : "Submitting..."}
                                </>
                            ) : isEdit ? (
                                "Save Changes"
                            ) : (
                                "Submit Request"
                            )}
                        </Button>
                    </div>
                )}
            </form>

            {/* Full-screen image preview */}
            {previewOpen && previewUrl && supportingDocument && (
                <ImageLightbox
                    src={previewUrl}
                    alt={supportingDocument.name}
                    onClose={() => setPreviewOpen(false)}
                />
            )}
        </>
    );
}