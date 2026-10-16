import { useState } from "react";
import { AlertCircle, CalendarIcon, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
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

import { createCashDisbursementRequest } from "@/services/requisition.service";
import type { PaymentMethod } from "@/types/requisition.type";
import { EXPENSE_CATEGORIES, PAYMENT_METHODS } from "./constants";

import { toast } from "sonner";
import type { AxiosError } from "axios";

interface Props {
    onSuccess?: () => void;
}

function FieldError({ message }: { message?: string }) {
    if (!message) return null;
    return (
        <p className="text-sm font-medium text-destructive" role="alert">
            {message}
        </p>
    );
}

const getDefaultDate = () => {
    const date = new Date();
    date.setDate(date.getDate() + 3);
    return date.toISOString().split("T")[0];
};

export default function CashDisbursementForm({ onSuccess }: Props) {
    const [loading, setLoading] = useState(false);
    const [errors, setErrors] = useState<Record<string, string[]> | null>(null);

    const [form, setForm] = useState({
        purpose: "",
        expense_category: "",
        requested_amount: "",
        required_disbursement_date: getDefaultDate(),
        payment_method: "cash" as PaymentMethod,
        remarks: "",
    });
    const [supportingDocument, setSupportingDocument] = useState<File | null>(
        null
    );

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
            purpose: "",
            expense_category: "",
            requested_amount: "",
            required_disbursement_date: getDefaultDate(),
            payment_method: "cash",
            remarks: "",
        });
        setSupportingDocument(null);
    }

    async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault();
        setLoading(true);
        setErrors(null);

        try {
            await createCashDisbursementRequest({
                purpose: form.purpose,
                expense_category: form.expense_category,
                requested_amount: Number(form.requested_amount),
                required_disbursement_date: form.required_disbursement_date,
                payment_method: form.payment_method,
                supporting_document: supportingDocument,
                remarks: form.remarks || null,
            });

            toast.success("Cash disbursement request created successfully!");
            resetForm();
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

    return (
        <form onSubmit={handleSubmit} className="space-y-4">
            {errors && Object.keys(errors).length > 0 && (
                <div className="flex items-start gap-2 rounded-md border border-destructive/50 bg-destructive/10 p-3 text-sm text-destructive">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>Please fix the errors below before submitting.</span>
                </div>
            )}

            <Card>
                <CardContent className="space-y-5 pt-6">
                    {/* Purpose */}
                    <div className="space-y-2">
                        <Label>Purpose *</Label>
                        <Input
                            placeholder="e.g. Purchase of embalming supplies"
                            value={form.purpose}
                            onChange={(e) =>
                                updateField("purpose", e.target.value)
                            }
                            disabled={loading}
                            aria-invalid={!!errors?.["purpose"]}
                        />
                        <FieldError message={errors?.["purpose"]?.[0]} />
                    </div>

                    {/* Expense category */}
                    <div className="space-y-2">
                        <Label>Expense Category *</Label>
                        <Select
                            value={form.expense_category}
                            onValueChange={(value) =>
                                updateField("expense_category", value || "")
                            }
                            disabled={loading}
                        >
                            <SelectTrigger
                                className="w-full"
                                aria-invalid={!!errors?.["expense_category"]}
                            >
                                <SelectValue>
                                    {form.expense_category ||
                                        "Select a category"}
                                </SelectValue>
                            </SelectTrigger>
                            <SelectContent>
                                {EXPENSE_CATEGORIES.map((category) => (
                                    <SelectItem key={category} value={category}>
                                        {category}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        <FieldError
                            message={errors?.["expense_category"]?.[0]}
                        />
                    </div>

                    {/* Amount + date */}
                    <div className="grid gap-4 sm:grid-cols-2">
                        <div className="space-y-2">
                            <Label>Requested Amount (₱) *</Label>
                            <Input
                                type="number"
                                min="0.01"
                                step="0.01"
                                placeholder="0.00"
                                value={form.requested_amount}
                                onChange={(e) =>
                                    updateField(
                                        "requested_amount",
                                        e.target.value
                                    )
                                }
                                disabled={loading}
                                aria-invalid={!!errors?.["requested_amount"]}
                            />
                            <FieldError
                                message={errors?.["requested_amount"]?.[0]}
                            />
                        </div>

                        <div className="space-y-2">
                            <Label>Required Disbursement Date *</Label>
                            <div className="relative">
                                <CalendarIcon className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                                <Input
                                    type="date"
                                    min={new Date().toISOString().split("T")[0]}
                                    className="pl-10"
                                    value={form.required_disbursement_date}
                                    onChange={(e) =>
                                        updateField(
                                            "required_disbursement_date",
                                            e.target.value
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
                            <FieldError
                                message={
                                    errors?.["required_disbursement_date"]?.[0]
                                }
                            />
                        </div>
                    </div>

                    {/* Payment method */}
                    <div className="space-y-2">
                        <Label>Preferred Payment Method *</Label>
                        <Select
                            value={form.payment_method}
                            onValueChange={(value) =>
                                updateField(
                                    "payment_method",
                                    value || "cash"
                                )
                            }
                            disabled={loading}
                        >
                            <SelectTrigger
                                className="w-full"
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
                        <FieldError
                            message={errors?.["payment_method"]?.[0]}
                        />
                    </div>

                    {/* Supporting document */}
                    <div className="space-y-2">
                        <Label>Supporting Document</Label>
                        <Input
                            type="file"
                            accept=".pdf,.jpg,.jpeg,.png"
                            onChange={(e) =>
                                setSupportingDocument(
                                    e.target.files?.[0] ?? null
                                )
                            }
                            disabled={loading}
                            aria-invalid={!!errors?.["supporting_document"]}
                        />
                        <p className="text-xs text-muted-foreground">
                            Optional. PDF, JPG, JPEG, or PNG up to 5MB.
                        </p>
                        <FieldError
                            message={errors?.["supporting_document"]?.[0]}
                        />
                    </div>

                    {/* Remarks */}
                    <div className="space-y-2">
                        <Label>Remarks</Label>
                        <Textarea
                            rows={3}
                            placeholder="Optional additional notes..."
                            value={form.remarks}
                            onChange={(e) =>
                                updateField("remarks", e.target.value)
                            }
                            disabled={loading}
                            aria-invalid={!!errors?.["remarks"]}
                        />
                        <FieldError message={errors?.["remarks"]?.[0]} />
                    </div>
                </CardContent>
            </Card>

            <Button type="submit" className="w-full" disabled={loading}>
                {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Submit Disbursement Request
            </Button>
        </form>
    );
}
