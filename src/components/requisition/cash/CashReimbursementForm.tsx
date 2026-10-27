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

import { createCashReimbursementRequest, updateCashReimbursementRequest } from "@/services/requisition.service";
import type { CashReimbursementRequest, PaymentMethod } from "@/types/requisition.type";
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
    request?: CashReimbursementRequest;
}

/** Resolve the stored receipt's file name from its URL. */
function receiptNameFromUrl(url: string | null): string {
    if (!url) return "receipt";

    try {
        const clean = url.split("?")[0].split("#")[0];
        return decodeURIComponent(clean.substring(clean.lastIndexOf("/") + 1));
    } catch {
        return "receipt";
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

const today = () => new Date().toISOString().split("T")[0];

const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

const isImageFile = (file: File) =>
    file.type.startsWith("image/") ||
    /\.(png|jpe?g|gif|webp|avif|bmp|svg)$/i.test(file.name);

/** Cheap extension check for an already-stored receipt URL. */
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

export default function CashReimbursementForm({ onSuccess, request }: Props) {
    const isEdit = !!request;
    const [loading, setLoading] = useState(false);
    const [errors, setErrors] = useState<Record<string, string[]> | null>(null);
    const [previewOpen, setPreviewOpen] = useState(false);

    const [form, setForm] = useState({
        expense_date: request ? request.expense_date.split("T")[0] : today(),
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
        expense_description: request?.expense_description ?? "",
        business_justification: request?.business_justification ?? "",
        reimbursement_amount:
            request?.reimbursement_amount !== undefined
                ? String(request.reimbursement_amount)
                : "",
        payment_method: (request?.payment_method ?? "cash") as PaymentMethod,
        remarks: request?.remarks ?? "",
    });
    const [receipt, setReceipt] = useState<File | null>(null);
    const [existingReceiptUrl, setExistingReceiptUrl] = useState<string | null>(
        request?.receipt_url ?? null,
    );
    const [removeReceipt, setRemoveReceipt] = useState(false);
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

        setReceipt(file);
        setRemoveReceipt(false);

        if (file) {
            // A fresh upload supersedes whatever was stored before.
            setExistingReceiptUrl(null);
        }

        if (file && isImageFile(file)) {
            setPreviewUrl(URL.createObjectURL(file));
        }
    }

    /** Owner: drop the previously uploaded receipt (on save). */
    function removeExistingReceipt() {
        setPreviewUrl(null);
        setExistingReceiptUrl(null);
        setRemoveReceipt(true);
    }

    /** Owner: detach the currently attached receipt (uploaded or stored). */
    function detachReceipt() {
        if (receipt) {
            handleFileChange(null);
            return;
        }

        removeExistingReceipt();
    }

    function resetForm() {
        setForm({
            expense_date: today(),
            expense_category: "",
            custom_expense_category: "",
            expense_description: "",
            business_justification: "",
            reimbursement_amount: "",
            payment_method: "cash",
            remarks: "",
        });
        handleFileChange(null);
    }

    async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault();
        setLoading(true);
        setErrors(null);

        const resolvedCategory =
            form.expense_category === "Others"
                ? form.custom_expense_category.trim()
                : form.expense_category;

        const payload = {
            expense_date: form.expense_date,
            expense_category: resolvedCategory,
            expense_description: form.expense_description,
            business_justification: form.business_justification,
            reimbursement_amount: Number(form.reimbursement_amount),
            payment_method: form.payment_method,
            remarks: form.remarks || null,
        };

        try {
            if (request) {
                await updateCashReimbursementRequest(request.id, {
                    ...payload,
                    receipt,
                    remove_receipt: removeReceipt,
                });

                toast.success("Cash reimbursement request updated successfully!");
            } else {
                await createCashReimbursementRequest({
                    ...payload,
                    receipt,
                });

                toast.success("Cash reimbursement request created successfully!");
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
        }
    }

    const hasErrors = !!errors && Object.keys(errors).length > 0;
    const showPreview = !!receipt && isImageFile(receipt) && !!previewUrl;
    const storedName = existingReceiptUrl
        ? receiptNameFromUrl(existingReceiptUrl)
        : null;
    const storedIsImage = !!existingReceiptUrl && isImageUrl(storedName ?? "");
    const hasAttachment = !!receipt || !!existingReceiptUrl;

    return (
        <>
            <form onSubmit={handleSubmit} className="flex flex-col">
                <div className="space-y-4 px-1 pb-6">
                    {/* Info banner */}
                    <div className="flex items-start gap-2.5 rounded-xl border border-primary/15 bg-primary/5 p-3">
                        <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                        <p className="text-xs leading-relaxed text-muted-foreground">
                            {isEdit
                                ? "Update the details below, then save. Your request stays with the administrator for review."
                                : "Submit your out-of-pocket expense for reimbursement. An administrator will review and pay it."}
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

                    <div className="grid gap-4 sm:grid-cols-2">
                        <Field
                            label="Expense date"
                            required
                            error={errors?.["expense_date"]?.[0]}
                        >
                            <div className="relative">
                                <CalendarIcon className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                                <Input
                                    className="h-11 rounded-xl pl-10"
                                    type="date"
                                    max={today()}
                                    value={form.expense_date}
                                    onChange={(e) =>
                                        updateField(
                                            "expense_date",
                                            e.target.value,
                                        )
                                    }
                                    disabled={loading}
                                    aria-invalid={
                                        !!errors?.["expense_date"]
                                    }
                                />
                            </div>
                        </Field>

                        <Field
                            label="Expense category"
                            required
                            error={errors?.["expense_category"]?.[0]}
                        >
                            <Select
                                value={form.expense_category}
                                onValueChange={(value) =>
                                    updateField(
                                        "expense_category",
                                        value || "",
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
                                <SelectContent
                                    className="max-h-60 overflow-y-auto"
                                >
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
                                    <span className="font-medium">Others</span>
                                    and type it in.
                                </p>
                            )}
                        </Field>
                    </div>

                    <Field
                        label="Expense description"
                        required
                        error={errors?.["expense_description"]?.[0]}
                    >
                        <Textarea
                            className="min-h-20 rounded-xl"
                            rows={3}
                            placeholder="Describe what was purchased or paid for..."
                            value={form.expense_description}
                            onChange={(e) =>
                                updateField(
                                    "expense_description",
                                    e.target.value,
                                )
                            }
                            disabled={loading}
                            aria-invalid={!!errors?.["expense_description"]}
                        />
                    </Field>

                    <Field
                        label="Business justification"
                        required
                        error={errors?.["business_justification"]?.[0]}
                    >
                        <Textarea
                            className="min-h-20 rounded-xl"
                            rows={3}
                            placeholder="Explain how this expense benefited the business..."
                            value={form.business_justification}
                            onChange={(e) =>
                                updateField(
                                    "business_justification",
                                    e.target.value,
                                )
                            }
                            disabled={loading}
                            aria-invalid={
                                !!errors?.["business_justification"]
                            }
                        />
                    </Field>

                    <div className="grid gap-4 sm:grid-cols-2">
                        <Field
                            label="Amount (₱)"
                            required
                            error={errors?.["reimbursement_amount"]?.[0]}
                        >
                            <Input
                                className="h-11 rounded-xl tabular-nums"
                                type="number"
                                min="0.01"
                                step="0.01"
                                inputMode="decimal"
                                placeholder="0.00"
                                value={form.reimbursement_amount}
                                onChange={(e) =>
                                    updateField(
                                        "reimbursement_amount",
                                        e.target.value,
                                    )
                                }
                                disabled={loading}
                                aria-invalid={
                                    !!errors?.["reimbursement_amount"]
                                }
                            />
                        </Field>

                        <Field
                            label="Preferred payment method"
                            required
                            error={errors?.["payment_method"]?.[0]}
                        >
                            <Select
                                value={form.payment_method}
                                onValueChange={(value) =>
                                    updateField(
                                        "payment_method",
                                        value || "cash",
                                    )
                                }
                                disabled={loading}
                            >
                                <SelectTrigger
                                    className="h-11 w-full rounded-xl"
                                    aria-invalid={
                                        !!errors?.["payment_method"]
                                    }
                                >
                                    <SelectValue>
                                        {PAYMENT_METHODS.find(
                                            (method) =>
                                                method.value ===
                                                form.payment_method,
                                        )?.label ||
                                            "Select payment method"}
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
                    </div>

                    {/* Receipt — custom upload UI with image preview */}
                    <Field
                        label="Receipt / proof of payment"
                        error={errors?.["receipt"]?.[0]}
                        hint="Optional. PDF, JPG, JPEG, or PNG up to 5MB."
                    >
                        {hasAttachment ? (
                            <div className="space-y-2">
                                {showPreview && (
                                    <button
                                        type="button"
                                        onClick={() => setPreviewOpen(true)}
                                        aria-label={`Preview ${receipt?.name}`}
                                        className={cn(
                                            "group relative block w-full overflow-hidden rounded-xl border border-border/70 bg-card",
                                            "transition-all active:scale-[0.99]",
                                            "hover:border-primary/40",
                                        )}
                                    >
                                        <div className="relative aspect-[4/3] w-full bg-muted/40">
                                            <img
                                                src={previewUrl ?? undefined}
                                                alt={receipt?.name}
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

                                {/* Stored image receipts open in a new tab. */}
                                {!receipt &&
                                    storedIsImage &&
                                    existingReceiptUrl && (
                                        <a
                                            href={existingReceiptUrl}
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
                                                    src={existingReceiptUrl}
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
                                            {receipt?.name ?? storedName}
                                        </span>
                                        <span className="text-[11px] text-muted-foreground">
                                            {receipt
                                                ? formatFileSize(receipt.size)
                                                : "Stored file · replace or remove"}
                                        </span>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={detachReceipt}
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
                                    errors?.["receipt"] &&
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
            </form>

            {/* Full-screen image preview */}
            {previewOpen && previewUrl && receipt && (
                <ImageLightbox
                    src={previewUrl}
                    alt={receipt.name}
                    onClose={() => setPreviewOpen(false)}
                />
            )}
        </>
    );
}