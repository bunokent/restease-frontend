import { useState } from "react";
import { AlertCircle, CalendarIcon, Info, Loader2 } from "lucide-react";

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

import {
    createCashAdvanceRequest,
    updateCashAdvanceRequest,
} from "@/services/requisition.service";
import type {
    CashAdvanceRequest,
    PaymentMethod,
} from "@/types/requisition.type";
import { PAYMENT_METHODS } from "./constants";

import { toast } from "sonner";
import type { AxiosError } from "axios";
import { cn } from "@/lib/utils";

interface Props {
    onSuccess?: () => void;
    /**
     * When provided the form edits the existing request instead of creating a
     * new one. Only `pending` and `returned` requests may be edited.
     */
    request?: CashAdvanceRequest;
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

export default function CashAdvanceForm({ onSuccess, request }: Props) {
    const isEdit = !!request;
    const [loading, setLoading] = useState(false);
    const [errors, setErrors] = useState<Record<string, string[]> | null>(null);

    const [form, setForm] = useState({
        advance_amount:
            request?.advance_amount !== undefined
                ? String(request.advance_amount)
                : "",
        required_date: request ? request.required_date.split("T")[0] : today(),
        payment_method: (request?.payment_method ?? "cash") as PaymentMethod,
        remarks: request?.remarks ?? "",
    });

    function updateField(field: keyof typeof form, value: string) {
        setErrors((prev) => {
            if (!prev?.[field]) return prev;
            const next = { ...prev };
            delete next[field];
            return Object.keys(next).length ? next : null;
        });

        setForm((prev) => ({ ...prev, [field]: value }));
    }

    function resetForm() {
        setForm({
            advance_amount: "",
            required_date: today(),
            payment_method: "cash",
            remarks: "",
        });
    }

    async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault();
        setLoading(true);
        setErrors(null);

        const payload = {
            advance_amount: Number(form.advance_amount),
            required_date: form.required_date,
            payment_method: form.payment_method,
            remarks: form.remarks || null,
        };

        try {
            if (request) {
                await updateCashAdvanceRequest(request.id, payload);

                toast.success("Cash advance request updated successfully!");
            } else {
                await createCashAdvanceRequest(payload);

                toast.success("Cash advance request created successfully!");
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

    return (
        <form onSubmit={handleSubmit} className="flex flex-col">
            <div className="space-y-4 px-1 pb-6">
                {/* Info banner */}
                <div className="flex items-start gap-2.5 rounded-xl border border-primary/15 bg-primary/5 p-3">
                    <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                    <p className="text-xs leading-relaxed text-muted-foreground">
                        {isEdit
                            ? "Update the details below, then save. Your request stays with the administrator for review."
                            : "Request cash in advance of an expense. Admin or HR will review and release the funds."}
                    </p>
                </div>

                {/* Error summary */}
                {hasErrors && (
                    <div className="flex items-start gap-2.5 rounded-xl border border-destructive/30 bg-destructive/5 p-3 text-destructive">
                        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                        <p className="text-xs leading-relaxed font-medium">
                            Please fix the highlighted fields before submitting.
                        </p>
                    </div>
                )}

                <div className="grid gap-4 sm:grid-cols-2">
                    <Field
                        label="Amount (₱)"
                        required
                        error={errors?.["advance_amount"]?.[0]}
                    >
                        <Input
                            className="h-11 rounded-xl tabular-nums"
                            type="number"
                            min="0.01"
                            step="0.01"
                            inputMode="decimal"
                            placeholder="0.00"
                            value={form.advance_amount}
                            onChange={(e) =>
                                updateField("advance_amount", e.target.value)
                            }
                            disabled={loading}
                            aria-invalid={!!errors?.["advance_amount"]}
                        />
                    </Field>

                    <Field
                        label="Required date"
                        required
                        error={errors?.["required_date"]?.[0]}
                    >
                        <div className="relative">
                            <CalendarIcon className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                            <Input
                                className="h-11 rounded-xl pl-10"
                                type="date"
                                min={today()}
                                value={form.required_date}
                                onChange={(e) =>
                                    updateField("required_date", e.target.value)
                                }
                                disabled={loading}
                                aria-invalid={!!errors?.["required_date"]}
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
                                        method.value === form.payment_method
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
                    "px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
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
    );
}
